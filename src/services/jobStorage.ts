import type { Job } from "../types/job";

const JOBS_KEY = "jobs";

/** Compares job URLs while ignoring fragments, tracking params and trailing slashes. */
export function normalizeJobUrl(url: string): string {
	try {
		const parsed = new URL(url);

		parsed.hash = "";

		for (const key of [...parsed.searchParams.keys()]) {
			if (key.startsWith("utm_")) {
				parsed.searchParams.delete(key);
			}
		}

		return parsed.toString().replace(/\/$/, "");
	} catch {
		return url.trim();
	}
}

export async function getJobs(): Promise<Job[]> {
	const result = await chrome.storage.local.get(JOBS_KEY);

	return (result[JOBS_KEY] as Job[] | undefined) ?? [];
}

export async function findJobByUrl(url: string): Promise<Job | undefined> {
	const target = normalizeJobUrl(url);
	const jobs = await getJobs();

	return jobs.find((job) => normalizeJobUrl(job.url) === target);
}

/** Saves the job unless one with the same URL exists; returns the stored job. */
export async function saveJob(job: Job): Promise<Job> {
	const jobs = await getJobs();
	const target = normalizeJobUrl(job.url);
	const existing = jobs.find((stored) => normalizeJobUrl(stored.url) === target);

	if (existing) {
		return existing;
	}

	await chrome.storage.local.set({
		[JOBS_KEY]: [...jobs, job],
	});

	return job;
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
