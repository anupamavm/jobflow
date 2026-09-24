export type JobDetectionSource =
	| "JSON_LD"
	| "METADATA"
	| "DOM"
	| "SITE_ADAPTER"
	| "EDGE_AI"
	| "CLOUD_AI";

export interface JobDetectionResult {
	isJobPosting: boolean;
	confidence: number;

	title?: string;
	company?: string;
	location?: string;
	salary?: string;
	description?: string;
	url: string;

	source: JobDetectionSource;
}
