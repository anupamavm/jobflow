import type { Job } from "../types/job";

const JOBS_KEY = "jobs";

export async function getJobs(): Promise<Job[]> {
	const result = await chrome.storage.local.get(JOBS_KEY);

	return (result[JOBS_KEY] as Job[] | undefined) ?? [];
}

export async function saveJob(job: Job): Promise<void> {
	const jobs = await getJobs();

	await chrome.storage.local.set({
		[JOBS_KEY]: [...jobs, job],
	});
}

export async function deleteJob(jobId: string): Promise<void> {
	const jobs = await getJobs();

	await chrome.storage.local.set({
		[JOBS_KEY]: jobs.filter((job) => job.id !== jobId),
	});
}

export async function updateJob(
	jobId: string,
	updates: Partial<Job>,
): Promise<void> {
	const jobs = await getJobs();

	const updatedJobs = jobs.map((job) =>
		job.id === jobId
			? {
					...job,
					...updates,
					updatedAt: new Date().toISOString(),
				}
			: job,
	);

	await chrome.storage.local.set({
		[JOBS_KEY]: updatedJobs,
	});
}
