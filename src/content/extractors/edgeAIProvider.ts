import type { JobDetectionResult } from "../../types/jobDetection";
import type { PageContent } from "./pageContent";

export interface EdgeAIProvider {
	isAvailable(): Promise<boolean>;

	extract(pageContent: PageContent): Promise<JobDetectionResult>;
}
