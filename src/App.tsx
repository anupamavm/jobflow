import { useEffect, useState } from "react";
import type { Job, JobStatus } from "./types/job";
import type { JobDetectionResult } from "./types/jobDetection";
import { detectedJobKey, type DetectedJobRecord } from "./types/messages";
import {
	deleteJob,
	getJobs,
	normalizeJobUrl,
	saveJob,
	updateJob,
} from "./services/jobStorage";

const STATUS_OPTIONS: { value: JobStatus; label: string }[] = [
	{ value: "SAVED", label: "Saved" },
	{ value: "APPLIED", label: "Applied" },
	{ value: "APPLICATION_RECEIVED", label: "Application Received" },
	{ value: "SCREENING", label: "Screening" },
	{ value: "INTERVIEW", label: "Interview" },
	{ value: "TECHNICAL_INTERVIEW", label: "Technical Interview" },
	{ value: "OFFER", label: "Offer" },
	{ value: "REJECTED", label: "Rejected" },
	{ value: "WITHDRAWN", label: "Withdrawn" },
];

const SOURCE_LABELS: Record<JobDetectionResult["source"], string> = {
	JSON_LD: "structured data",
	METADATA: "page metadata",
	DOM: "page content",
	SITE_ADAPTER: "site adapter",
	EDGE_AI: "on-device AI",
	CLOUD_AI: "cloud AI",
};

interface JobDraft {
	title: string;
	company: string;
	url: string;
	location?: string;
	salary?: string;
	description?: string;
	source?: string;
}

function createJob(draft: JobDraft): Job {
	const now = new Date().toISOString();

	return {
		id: crypto.randomUUID(),
		...draft,
		status: "SAVED",
		statusHistory: [{ status: "SAVED", source: "USER", timestamp: now }],
		dateSaved: now,
		createdAt: now,
		updatedAt: now,
	};
}

interface ActiveTab {
	url?: string;
	detected?: DetectedJobRecord;
}

async function loadActiveTab(): Promise<ActiveTab> {
	const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

	if (tab?.id === undefined) {
		return {};
	}

	const key = detectedJobKey(tab.id);
	const stored = await chrome.storage.session.get(key);

	return {
		url: tab.url,
		detected: stored[key] as DetectedJobRecord | undefined,
	};
}

function StatusSelect({
	value,
	className,
	onChange,
}: {
	value: JobStatus;
	className: string;
	onChange: (status: JobStatus) => void;
}) {
	return (
		<select
			className={className}
			value={value}
			onChange={(event) => onChange(event.target.value as JobStatus)}>
			{STATUS_OPTIONS.map((option) => (
				<option
					key={option.value}
					value={option.value}>
					{option.label}
				</option>
			))}
		</select>
	);
}

function App() {
	const [jobs, setJobs] = useState<Job[]>([]);
	const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
	const [activeTab, setActiveTab] = useState<ActiveTab>({});

	const [title, setTitle] = useState("");
	const [company, setCompany] = useState("");
	const [url, setUrl] = useState("");
	const [location, setLocation] = useState("");

	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		async function load() {
			try {
				const [storedJobs, tab] = await Promise.all([
					getJobs(),
					loadActiveTab(),
				]);

				setJobs(storedJobs);
				setActiveTab(tab);

				if (tab.url?.startsWith("http")) {
					setUrl(tab.url);
				}
			} catch (loadError) {
				console.error("JobFlow: failed to load popup data", loadError);
				setError("Could not load your jobs.");
			}
		}

		void load();
	}, []);

	const detected = activeTab.detected?.result;
	const savedDetectedJob = detected
		? jobs.find(
				(job) => normalizeJobUrl(job.url) === normalizeJobUrl(detected.url),
			)
		: undefined;

	async function persistJob(draft: JobDraft): Promise<Job | null> {
		setIsSaving(true);
		setError(null);

		try {
			const stored = await saveJob(createJob(draft));

			setJobs((currentJobs) =>
				currentJobs.some((job) => job.id === stored.id)
					? currentJobs
					: [...currentJobs, stored],
			);

			return stored;
		} catch (saveError) {
			console.error("JobFlow: failed to save job", saveError);
			setError("Could not save the job.");
			return null;
		} finally {
			setIsSaving(false);
		}
	}

	async function handleSave() {
		if (!title.trim() || !company.trim() || !url.trim()) {
			return;
		}

		const stored = await persistJob({
			title: title.trim(),
			company: company.trim(),
			url: url.trim(),
			location: location.trim() || undefined,
			source: "MANUAL",
		});

		if (stored) {
			setTitle("");
			setCompany("");
			setLocation("");
		}
	}

	async function handleSaveDetected(result: JobDetectionResult) {
		if (!result.title || !result.company) {
			return;
		}

		await persistJob({
			title: result.title,
			company: result.company,
			url: result.url,
			location: result.location,
			salary: result.salary,
			description: result.description,
			source: result.source,
		});
	}

	function handleEditDetected(result: JobDetectionResult) {
		setTitle(result.title ?? "");
		setCompany(result.company ?? "");
		setUrl(result.url);
		setLocation(result.location ?? "");
	}

	async function handleDelete(jobId: string) {
		await deleteJob(jobId);

		setJobs((currentJobs) => currentJobs.filter((job) => job.id !== jobId));
	}

	async function handleStatusChange(jobId: string, status: JobStatus) {
		const now = new Date().toISOString();

		const currentJob = jobs.find((job) => job.id === jobId);

		if (!currentJob || currentJob.status === status) {
			return;
		}

		const updates: Partial<Job> = {
			status,
			statusHistory: [
				...currentJob.statusHistory,
				{ status, source: "USER", timestamp: now },
			],
		};

		if (status === "APPLIED" && !currentJob.dateApplied) {
			updates.dateApplied = now;
		}

		await updateJob(jobId, updates);

		setJobs((currentJobs) =>
			currentJobs.map((job) =>
				job.id === jobId ? { ...job, ...updates, updatedAt: now } : job,
			),
		);
	}

	if (selectedJobId) {
		const selectedJob = jobs.find((job) => job.id === selectedJobId);

		if (!selectedJob) {
			return null;
		}

		return (
			<main className="app">
				<header className="header">
					<button
						type="button"
						className="back-button"
						onClick={() => setSelectedJobId(null)}>
						← Back
					</button>

					<h1>Job Details</h1>
				</header>

				<section className="job-details">
					<h2>{selectedJob.title}</h2>

					<p className="detail-company">{selectedJob.company}</p>

					{selectedJob.location && (
						<p className="detail-location">{selectedJob.location}</p>
					)}

					{selectedJob.salary && (
						<p className="detail-location">{selectedJob.salary}</p>
					)}

					<div className="detail-section">
						<h3>Status</h3>

						<StatusSelect
							className="detail-status-select"
							value={selectedJob.status}
							onChange={(status) => handleStatusChange(selectedJob.id, status)}
						/>
					</div>

					{selectedJob.description && (
						<div className="detail-section">
							<h3>Description</h3>
							<p className="detail-description">{selectedJob.description}</p>
						</div>
					)}

					<div className="detail-section">
						<h3>Application</h3>

						<p>Saved: {new Date(selectedJob.dateSaved).toLocaleDateString()}</p>

						{selectedJob.dateApplied && (
							<p>
								Applied:{" "}
								{new Date(selectedJob.dateApplied).toLocaleDateString()}
							</p>
						)}
					</div>

					<div className="detail-section">
						<h3>Status History</h3>

						<div className="timeline">
							{(selectedJob.statusHistory ?? []).map((entry, index) => (
								<div
									className="timeline-item"
									key={index}>
									<div className="timeline-dot" />

									<div>
										<strong>{entry.status.replaceAll("_", " ")}</strong>

										<p>{new Date(entry.timestamp).toLocaleString()}</p>

										<small>Source: {entry.source}</small>
									</div>
								</div>
							))}
						</div>
					</div>

					<a
						className="open-job-button"
						href={selectedJob.url}
						target="_blank"
						rel="noreferrer">
						Open Job Posting
					</a>

					<button
						type="button"
						className="detail-delete-button"
						onClick={async () => {
							await handleDelete(selectedJob.id);
							setSelectedJobId(null);
						}}>
						Delete Job
					</button>
				</section>
			</main>
		);
	}

	return (
		<main className="app">
			<header className="header">
				<div>
					<h1>JobFlow</h1>
					<p>Track your job applications</p>
				</div>
			</header>

			{error && <p className="error-banner">{error}</p>}

			{detected && (
				<section className="detected-section">
					<div className="detected-card">
						<p className="detected-label">
							Job detected on this page
							<span>
								{SOURCE_LABELS[detected.source]} ·{" "}
								{Math.round(detected.confidence * 100)}%
							</span>
						</p>

						<h3>{detected.title ?? "Untitled position"}</h3>
						<p className="company">{detected.company ?? "Unknown company"}</p>

						{(detected.location || detected.salary) && (
							<p className="location">
								{[detected.location, detected.salary]
									.filter(Boolean)
									.join(" · ")}
							</p>
						)}

						{savedDetectedJob ? (
							<button
								type="button"
								className="detected-primary"
								onClick={() => setSelectedJobId(savedDetectedJob.id)}>
								Already saved · View
							</button>
						) : (
							<div className="detected-actions">
								<button
									type="button"
									className="detected-primary"
									disabled={isSaving || !detected.title || !detected.company}
									onClick={() => handleSaveDetected(detected)}>
									Save this job
								</button>

								<button
									type="button"
									className="detected-secondary"
									onClick={() => handleEditDetected(detected)}>
									Edit first
								</button>
							</div>
						)}
					</div>
				</section>
			)}

			<section className="form-section">
				<h2>Save a job</h2>

				<div className="form">
					<label>
						Job title
						<input
							type="text"
							placeholder="e.g. Backend Engineer"
							value={title}
							onChange={(event) => setTitle(event.target.value)}
						/>
					</label>

					<label>
						Company
						<input
							type="text"
							placeholder="e.g. Stripe"
							value={company}
							onChange={(event) => setCompany(event.target.value)}
						/>
					</label>

					<label>
						Job URL
						<input
							type="url"
							placeholder="https://..."
							value={url}
							onChange={(event) => setUrl(event.target.value)}
						/>
					</label>

					<label>
						Location
						<input
							type="text"
							placeholder="e.g. Remote"
							value={location}
							onChange={(event) => setLocation(event.target.value)}
						/>
					</label>

					<button
						type="button"
						onClick={handleSave}
						disabled={
							isSaving || !title.trim() || !company.trim() || !url.trim()
						}>
						{isSaving ? "Saving..." : "Save Job"}
					</button>
				</div>
			</section>

			<section className="jobs-section">
				<div className="section-header">
					<h2>Your Jobs</h2>
					<span>{jobs.length}</span>
				</div>

				{jobs.length === 0 ? (
					<p className="no-jobs">No jobs saved yet.</p>
				) : (
					<div className="job-list">
						{jobs.map((job) => (
							<article
								className="job-card"
								key={job.id}
								onClick={() => setSelectedJobId(job.id)}>
								<div>
									<h3>{job.title}</h3>
									<p className="company">{job.company}</p>

									{job.location && <p className="location">{job.location}</p>}
								</div>

								<div
									className="job-actions"
									onClick={(event) => event.stopPropagation()}>
									<StatusSelect
										className="status-select"
										value={job.status}
										onChange={(status) => handleStatusChange(job.id, status)}
									/>

									<button
										type="button"
										className="delete-button"
										onClick={() => handleDelete(job.id)}>
										Delete
									</button>
								</div>
							</article>
						))}
					</div>
				)}
			</section>
		</main>
	);
}

export default App;
