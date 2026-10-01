import type { JobDetectionResult } from "../../types/jobDetection";

export function mergeDetectionResults(
	results: JobDetectionResult[],
): JobDetectionResult {
	const validResults = results.filter((result) => result.isJobPosting);

	const SOURCE_PRIORITY: Record<JobDetectionResult["source"], number> = {
		JSON_LD: 5,
		SITE_ADAPTER: 4,
		METADATA: 3,
		DOM: 2,
		EDGE_AI: 1,
		CLOUD_AI: 1,
	};

	function getBestResult<T extends keyof JobDetectionResult>(
		field: T,
	): JobDetectionResult[T] | undefined {
		return [...validResults]
			.filter((result) => result[field] !== undefined)
			.sort(
				(a, b) =>
					(SOURCE_PRIORITY[b.source] ?? 0) - (SOURCE_PRIORITY[a.source] ?? 0),
			)[0]?.[field];
	}

	const highestConfidence = calculateConfidence(validResults);

	const source =
		[...validResults].sort(
			(a, b) =>
				(SOURCE_PRIORITY[b.source] ?? 0) - (SOURCE_PRIORITY[a.source] ?? 0),
		)[0]?.source ?? "DOM";

	function calculateConfidence(results: JobDetectionResult[]): number {
		if (results.length === 0) {
			return 0;
		}

		const maxConfidence = Math.max(
			...results.map((result) => result.confidence),
		);

		const sources = new Set(results.map((result) => result.source));

		const agreementBonus =
			sources.size >= 3 ? 0.15 : sources.size === 2 ? 0.1 : 0;

		return Math.min(maxConfidence + agreementBonus, 0.99);
	}

	return {
		isJobPosting: validResults.length > 0,
		confidence: highestConfidence,

		title: getBestResult("title"),
		company: getBestResult("company"),
		location: getBestResult("location"),
		salary: getBestResult("salary"),
		description: getBestResult("description"),

		url: window.location.href,
		source,
	};
}
