import type { JobDetectionResult } from "../types/jobDetection";

import { detectJobFromJsonLd } from "./detectors/jsonLdDetector";
import { detectJobFromMetadata } from "./detectors/metadataDetector";
import { detectJobFromDom } from "./detectors/domDetector";
import { decideDetection } from "./detectors/detectionDecision";
import { mergeDetectionResults } from "./detectors/mergeDetectionResults";
import { EdgeAIExtractor } from "./extractors/edgeAIExtractor";
import { BrowserAIProvider } from "./extractors/browserAIProvider";
import { extractPageContent } from "./extractors/pageContent";

const edgeAIExtractor = new EdgeAIExtractor(new BrowserAIProvider());

function sendJobDetected(result: JobDetectionResult): void {
	chrome.runtime.sendMessage({
		type: "JOB_DETECTED",
		result,
	});
}

function sendNotFound(
	type: "JOB_NOT_FOUND_JSON_LD" | "JOB_NOT_FOUND_DOM",
): void {
	chrome.runtime.sendMessage({
		type,
		url: window.location.href,
	});
}

async function detectJob(): Promise<void> {
	const results: JobDetectionResult[] = [];

	const jsonLdResult: JobDetectionResult | null = detectJobFromJsonLd();

	if (jsonLdResult) {
		console.log("JobFlow JSON-LD detection:", jsonLdResult);
		results.push(jsonLdResult);
	} else {
		console.log("JobFlow: No JSON-LD JobPosting found.");
		sendNotFound("JOB_NOT_FOUND_JSON_LD");
	}

	const metadataResult: JobDetectionResult | null = detectJobFromMetadata();

	if (metadataResult) {
		console.log("JobFlow metadata detection:", metadataResult);
		results.push(metadataResult);
	}

	const domResult: JobDetectionResult | null = detectJobFromDom();

	if (domResult) {
		console.log("JobFlow DOM detection:", domResult);
		results.push(domResult);
	} else {
		console.log("JobFlow: No job detected in DOM.");
		sendNotFound("JOB_NOT_FOUND_DOM");
	}

	if (results.length === 0) {
		return;
	}

	const mergedResult: JobDetectionResult = mergeDetectionResults(results);

	console.log("JobFlow merged detection:", mergedResult);

	const decision = decideDetection(mergedResult);

	console.log("JobFlow detection decision:", decision);

	if (decision === "ACCEPT") {
		sendJobDetected(mergedResult);
		return;
	}

	if (decision === "EDGE_AI") {
		console.log(
			"JobFlow: Rule-based detection is uncertain. Checking Edge AI.",
		);

		const edgeAIAvailable = await edgeAIExtractor.canRun();

		if (!edgeAIAvailable) {
			console.log("JobFlow: Edge AI is not available.");
			return;
		}

		console.log("JobFlow: Edge AI is available.");

		const pageContent = extractPageContent();

		console.log("JobFlow: Sending page content to Edge AI.", {
			url: pageContent.url,
			title: pageContent.title,
			textLength: pageContent.text.length,
		});

		const aiResult = await edgeAIExtractor.extract(pageContent);

		console.log("JobFlow Edge AI detection:", aiResult);

		const finalResult = mergeDetectionResults([...results, aiResult]);

		console.log("JobFlow final detection after Edge AI:", finalResult);

		const finalDecision = decideDetection(finalResult);

		console.log("JobFlow final detection decision:", finalDecision);

		if (finalDecision === "ACCEPT") {
			sendJobDetected(finalResult);
		}

		return;
	}

	console.log("JobFlow: Detection rejected.");
}

detectJob();
