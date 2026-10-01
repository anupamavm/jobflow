import type { JobDetectionResult } from "../../types/jobDetection";
import type { PageContent } from "./pageContent";

export interface JobExtractionEngine {
	canRun(): Promise<boolean>;

	extract(pageContent: PageContent): Promise<JobDetectionResult>;
}
