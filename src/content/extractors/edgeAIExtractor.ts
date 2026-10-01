import type { JobDetectionResult } from "../../types/jobDetection";
import type { JobExtractionEngine } from "./jobExtractionEngine";
import type { PageContent } from "./pageContent";
import type { EdgeAIProvider } from "./edgeAIProvider";

export class EdgeAIExtractor implements JobExtractionEngine {
	private readonly provider: EdgeAIProvider;

	constructor(provider: EdgeAIProvider) {
		this.provider = provider;
	}

	async canRun(): Promise<boolean> {
		return this.provider.isAvailable();
	}

	async extract(pageContent: PageContent): Promise<JobDetectionResult> {
		return this.provider.extract(pageContent);
	}
}
