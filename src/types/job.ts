export type JobStatus =
	| "SAVED"
	| "APPLIED"
	| "APPLICATION_RECEIVED"
	| "SCREENING"
	| "INTERVIEW"
	| "TECHNICAL_INTERVIEW"
	| "OFFER"
	| "REJECTED"
	| "WITHDRAWN";

export interface Job {
	id: string;

	title: string;
	company: string;

	location?: string;
	salary?: string;

	url: string;
	source?: string;

	description?: string;

	status: JobStatus;

	statusHistory: JobStatusHistory[];

	dateSaved: string;
	dateApplied?: string;

	notes?: string;

	createdAt: string;
	updatedAt: string;
}

export type StatusChangeSource = "USER" | "EMAIL" | "ATS" | "SYSTEM";

export interface JobStatusHistory {
	status: JobStatus;
	source: StatusChangeSource;
	timestamp: string;
}
