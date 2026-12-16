import type { JobDetectionResult } from "../../types/jobDetection";

export type DetectionDecision = "ACCEPT" | "EDGE_AI" | "REJECT";

const ACCEPT_THRESHOLD = 0.8;
const EDGE_AI_THRESHOLD = 0.4;
// Used when on-device AI cannot settle an uncertain result. Metadata alone
// (0.5) stays below this, so ordinary pages with an og:title are not accepted.
const RULE_FALLBACK_THRESHOLD = 0.6;

export function acceptWithoutAI(result: JobDetectionResult): boolean {
	return (
		result.isJobPosting &&
		result.confidence >= RULE_FALLBACK_THRESHOLD &&
		Boolean(result.title)
	);
}

export function decideDetection(result: JobDetectionResult): DetectionDecision {
	if (!result.isJobPosting) {
		return "REJECT";
	}

	if (result.confidence >= ACCEPT_THRESHOLD) {
		return "ACCEPT";
	}

	if (result.confidence >= EDGE_AI_THRESHOLD) {
		return "EDGE_AI";
	}

	return "REJECT";
}
