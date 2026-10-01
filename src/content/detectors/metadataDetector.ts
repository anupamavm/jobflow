import type { JobDetectionResult } from "../../types/jobDetection";

function cleanText(value: string | null | undefined): string {
	return value?.replace(/\s+/g, " ").trim() ?? "";
}

function getMetaContent(selector: string): string | undefined {
	const element = document.querySelector(selector);
	const content = element?.getAttribute("content");

	return cleanText(content) || undefined;
}

function getTitle(): string | undefined {
	const selectors = ['meta[property="og:title"]', 'meta[name="twitter:title"]'];

	for (const selector of selectors) {
		const value = getMetaContent(selector);

		if (value) {
			return value;
		}
	}

	return undefined;
}

function getCompany(): string | undefined {
	const selectors = [
		'meta[property="og:site_name"]',
		'meta[name="author"]',
		'meta[property="article:author"]',
	];

	for (const selector of selectors) {
		const value = getMetaContent(selector);

		if (value) {
			return value;
		}
	}

	return undefined;
}

export function detectJobFromMetadata(): JobDetectionResult | null {
	const title = getTitle();
	const company = getCompany();

	if (!title && !company) {
		return null;
	}

	return {
		isJobPosting: true,
		confidence: 0.5,

		title,
		company,

		url: window.location.href,

		source: "METADATA",
	};
}
