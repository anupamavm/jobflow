import type { JobDetectionResult } from "../../types/jobDetection";

function cleanText(value: string | null | undefined): string {
	return value?.replace(/\s+/g, " ").trim() ?? "";
}

function getTitle(): string | undefined {
	const selectors = [
		"h1",
		'[data-testid*="job-title"]',
		'[class*="job-title"]',
		'[class*="jobTitle"]',
	];

	for (const selector of selectors) {
		const element = document.querySelector(selector);
		const text = cleanText(element?.textContent);

		if (text) {
			return text;
		}
	}

	return undefined;
}

function looksLikeCompany(text: string): boolean {
	const normalized = text.toLowerCase();

	const invalidSignals = [
		"apply",
		"job description",
		"requirements",
		"responsibilities",
		"experience",
		"qualification",
		"authorization",
		"work in",
	];

	return (
		text.length >= 2 &&
		text.length <= 100 &&
		!invalidSignals.some((signal) => normalized.includes(signal))
	);
}

function getCompany(): string | undefined {
	const selectors = [
		'[data-testid*="company"]',
		'[class*="company-name"]',
		'[class*="companyName"]',
		'[class*="employer"]',
	];

	for (const selector of selectors) {
		const elements = document.querySelectorAll(selector);

		for (const element of elements) {
			const text = cleanText(element.textContent);

			if (looksLikeCompany(text)) {
				return text;
			}
		}
	}

	return undefined;
}

function looksLikeLocation(text: string): boolean {
	const normalized = text.toLowerCase();

	const invalidSignals = [
		"authorization",
		"work in",
		"selected job",
		"apply",
		"experience",
		"qualification",
		"responsibilities",
		"requirements",
		"yes",
		"no",
	];

	return (
		text.length >= 2 &&
		text.length <= 100 &&
		!invalidSignals.some((signal) => normalized.includes(signal))
	);
}

function getLocation(): string | undefined {
	const selectors = [
		'[data-testid*="location"]',
		'[class*="job-location"]',
		'[class*="jobLocation"]',
		'[class*="location"]',
	];

	for (const selector of selectors) {
		const elements = document.querySelectorAll(selector);

		for (const element of elements) {
			const text = cleanText(element.textContent);

			if (looksLikeLocation(text)) {
				return text;
			}
		}
	}

	return undefined;
}

function pageLooksLikeJobPosting(): boolean {
	const pageText = cleanText(document.body.innerText).toLowerCase();

	const jobSignals = [
		"apply now",
		"apply for this job",
		"job description",
		"requirements",
		"qualifications",
		"responsibilities",
		"experience",
	];

	const matchedSignals = jobSignals.filter((signal) =>
		pageText.includes(signal),
	);

	return matchedSignals.length >= 2;
}

export function detectJobFromDom(): JobDetectionResult | null {
	const title = getTitle();
	const company = getCompany();
	const location = getLocation();

	if (!title) {
		return null;
	}

	const looksLikeJob = pageLooksLikeJobPosting();

	if (!looksLikeJob) {
		return null;
	}

	return {
		isJobPosting: true,
		confidence: company && location ? 0.8 : 0.65,

		title,
		company,
		location,
		url: window.location.href,

		source: "DOM",
	};
}
