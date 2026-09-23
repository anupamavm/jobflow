import { useEffect, useState } from "react";
import type { Job } from "./types/job";
import { deleteJob, getJobs, saveJob, updateJob } from "./services/jobStorage";

function App() {
	const [jobs, setJobs] = useState<Job[]>([]);

	const [title, setTitle] = useState("");
	const [company, setCompany] = useState("");
	const [url, setUrl] = useState("");
	const [location, setLocation] = useState("");

	const [isSaving, setIsSaving] = useState(false);

	useEffect(() => {
		async function loadJobs() {
			const storedJobs = await getJobs();
			setJobs(storedJobs);
		}

		loadJobs();
	}, []);

	async function handleSave() {
		if (!title.trim() || !company.trim() || !url.trim()) {
			return;
		}

		setIsSaving(true);

		const now = new Date().toISOString();

		const job: Job = {
			id: crypto.randomUUID(),

			title: title.trim(),
			company: company.trim(),
			url: url.trim(),

			location: location.trim() || undefined,

			status: "SAVED",

			statusHistory: [
				{
					status: "SAVED",
					source: "USER",
					timestamp: now,
				},
			],

			dateSaved: now,

			createdAt: now,
			updatedAt: now,
		};

		await saveJob(job);

		setJobs((currentJobs) => [...currentJobs, job]);

		setTitle("");
		setCompany("");
		setUrl("");
		setLocation("");

		setIsSaving(false);
	}

	async function handleDelete(jobId: string) {
		await deleteJob(jobId);

		setJobs((currentJobs) => currentJobs.filter((job) => job.id !== jobId));
	}

	async function handleStatusChange(jobId: string, status: Job["status"]) {
		const now = new Date().toISOString();

		const currentJob = jobs.find((job) => job.id === jobId);

		if (!currentJob || currentJob.status === status) {
			return;
		}

		const historyEntry = {
			status,
			source: "USER" as const,
			timestamp: now,
		};

		const updatedHistory = [...currentJob.statusHistory, historyEntry];

		await updateJob(jobId, {
			status,
			statusHistory: updatedHistory,
		});

		setJobs((currentJobs) =>
			currentJobs.map((job) =>
				job.id === jobId
					? {
							...job,
							status,
							statusHistory: updatedHistory,
							updatedAt: now,
						}
					: job,
			),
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
								key={job.id}>
								<div>
									<h3>{job.title}</h3>
									<p className="company">{job.company}</p>

									{job.location && <p className="location">{job.location}</p>}
								</div>

								<div className="job-actions">
									<select
										className="status-select"
										value={job.status}
										onChange={(event) =>
											handleStatusChange(
												job.id,
												event.target.value as Job["status"],
											)
										}>
										<option value="SAVED">Saved</option>
										<option value="APPLIED">Applied</option>
										<option value="APPLICATION_RECEIVED">
											Application Received
										</option>
										<option value="SCREENING">Screening</option>
										<option value="INTERVIEW">Interview</option>
										<option value="TECHNICAL_INTERVIEW">
											Technical Interview
										</option>
										<option value="OFFER">Offer</option>
										<option value="REJECTED">Rejected</option>
										<option value="WITHDRAWN">Withdrawn</option>
									</select>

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
