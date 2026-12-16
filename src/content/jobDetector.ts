import type { JobDetectionResult } from "../types/jobDetection";
import type { ContentMessage } from "../types/messages";
import { logger } from "../utils/logger";

import { detectJobFromJsonLd } from "./detectors/jsonLdDetector";
import { detectJobFromMetadata } from "./detectors/metadataDetector";
import { detectJobFromDom } from "./detectors/domDetector";
import {
	acceptWithoutAI,
	decideDetection,
} from "./detectors/detectionDecision";
import { mergeDetectionResults } from "./detectors/mergeDetectionResults";
import { EdgeAIExtractor } from "./extractors/edgeAIExtractor";
import { BrowserAIProvider } from "./extractors/browserAIProvider";
import { extractPageContent } from "./extractors/pageContent";

// Wait for client-rendered pages to settle before reading the DOM.
const DETECTION_DELAY_MS = 1500;
const URL_CHECK_INTERVAL_MS = 1000;

const edgeAIExtractor = new EdgeAIExtractor(new BrowserAIProvider());

function sendMessage(message: ContentMessage): void {
	chrome.runtime.sendMessage(message).catch((error: unknown) => {
		// Happens when the extension is reloaded while the page stays open.
		logger.debug("Could not reach background:", error);
	});
}

function runRuleBasedDetectors(): JobDetectionResult[] {
	const detectors = [
		detectJobFromJsonLd,
		detectJobFromMetadata,
		detectJobFromDom,
	];

	const results: JobDetectionResult[] = [];

	for (const detect of detectors) {
		try {
			const result = detect();

			if (result) {
				results.push(result);
			}
		} catch (error) {
			logger.warn(`Detector ${detect.name} failed:`, error);
		}
	}

	return results;
}

// Returns the AI's own result, or null when the AI is unavailable or failed.
async function runEdgeAI(): Promise<JobDetectionResult | null> {
	if (!(await edgeAIExtractor.canRun())) {
		logger.debug("Edge AI is not available.");
		return null;
	}

	try {
		const aiResult = await edgeAIExtractor.extract(extractPageContent());

		logger.debug("Edge AI detection:", aiResult);

		return aiResult;
	} catch (error) {
		logger.warn("Edge AI extraction failed:", error);
		return null;
	}
}

async function detectJob(): Promise<JobDetectionResult | null> {
	const results = runRuleBasedDetectors();

	logger.debug("Rule-based results:", results);

	if (results.length === 0) {
		return null;
	}

	const merged = mergeDetectionResults(results);
	const decision = decideDetection(merged);

	logger.debug("Merged detection:", merged, "decision:", decision);

	if (decision === "ACCEPT") {
		return merged;
	}

	if (decision === "EDGE_AI") {
		const aiResult = await runEdgeAI();

		if (aiResult) {
			if (!aiResult.isJobPosting) {
				return null;
			}

			const finalResult = mergeDetectionResults([...results, aiResult]);

			return decideDetection(finalResult) === "ACCEPT" ? finalResult : null;
		}

		// No AI verdict: fall back to the rule-based result.
		if (acceptWithoutAI(merged)) {
			logger.debug("Accepted without AI:", merged);
			return merged;
		}
	}

	return null;
}

let isDetecting = false;
let pendingRun = false;

async function runDetection(): Promise<void> {
	if (isDetecting) {
		pendingRun = true;
		return;
	}

	isDetecting = true;

	try {
		const url = window.location.href;
		const result = await detectJob();

		// The page navigated while detection was running; the next run covers it.
		if (url !== window.location.href) {
			return;
		}

		if (result) {
			sendMessage({ type: "JOB_DETECTED", result });
		} else {
			sendMessage({ type: "JOB_NOT_DETECTED", url });
		}
	} catch (error) {
		logger.warn("Job detection failed:", error);
	} finally {
		isDetecting = false;

		if (pendingRun) {
			pendingRun = false;
			scheduleDetection();
		}
	}
}

let detectionTimer: number | undefined;

function scheduleDetection(): void {
	window.clearTimeout(detectionTimer);
	detectionTimer = window.setTimeout(() => {
		void runDetection();
	}, DETECTION_DELAY_MS);
}

// Single-page job boards change the URL without reloading the page.
function watchUrlChanges(): void {
	let lastUrl = window.location.href;

	window.setInterval(() => {
		if (window.location.href !== lastUrl) {
			lastUrl = window.location.href;
			scheduleDetection();
		}
	}, URL_CHECK_INTERVAL_MS);
}

scheduleDetection();
watchUrlChanges();
