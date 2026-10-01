import type { JobDetectionResult } from "../../types/jobDetection";

export type DetectionDecision = "ACCEPT" | "EDGE_AI" | "REJECT";

const ACCEPT_THRESHOLD = 0.8;
const EDGE_AI_THRESHOLD = 0.4;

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
