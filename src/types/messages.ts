import type { JobDetectionResult } from "./jobDetection";

export interface JobDetectedMessage {
	type: "JOB_DETECTED";
	result: JobDetectionResult;
}

export interface JobNotDetectedMessage {
	type: "JOB_NOT_DETECTED";
	url: string;
}

export type ContentMessage = JobDetectedMessage | JobNotDetectedMessage;

export interface DetectedJobRecord {
	result: JobDetectionResult;
	detectedAt: string;
}

export function detectedJobKey(tabId: number): string {
	return `detected:${tabId}`;
}
