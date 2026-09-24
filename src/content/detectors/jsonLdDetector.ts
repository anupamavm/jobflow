import type { JobDetectionResult } from "../../types/jobDetection";

interface JobPostingData {
	"@type"?: string | string[];
	title?: string;
	hiringOrganization?: {
		name?: string;
	};
	jobLocation?:
		| {
				address?: {
					addressLocality?: string;
					addressRegion?: string;
					addressCountry?: string;
				};
		  }
		| Array<{
				address?: {
					addressLocality?: string;
					addressRegion?: string;
					addressCountry?: string;
				};
		  }>;
	description?: string;
	baseSalary?: {
		value?: {
			minValue?: number;
			maxValue?: number;
			value?: number;
		};
		currency?: string;
	};
}

function isJobPosting(data: JobPostingData): boolean {
	if (Array.isArray(data["@type"])) {
		return data["@type"].includes("JobPosting");
	}

	return data["@type"] === "JobPosting";
}

function extractLocation(data: JobPostingData): string | undefined {
	if (!data.jobLocation) {
		return undefined;
	}

	const locations = Array.isArray(data.jobLocation)
		? data.jobLocation
		: [data.jobLocation];

	const location = locations[0]?.address;

	if (!location) {
		return undefined;
	}

	return [
		location.addressLocality,
		location.addressRegion,
		location.addressCountry,
	]
		.filter(Boolean)
		.join(", ");
}

function extractSalary(data: JobPostingData): string | undefined {
	const salary = data.baseSalary;

	if (!salary?.value) {
		return undefined;
	}

	const { minValue, maxValue, value } = salary.value;

	if (minValue !== undefined && maxValue !== undefined) {
		return `${minValue} - ${maxValue} ${salary.currency ?? ""}`.trim();
	}

	if (value !== undefined) {
		return `${value} ${salary.currency ?? ""}`.trim();
	}

	return undefined;
}

export function detectJobFromJsonLd(): JobDetectionResult | null {
	const scripts = document.querySelectorAll(
		'script[type="application/ld+json"]',
	);

	for (const script of scripts) {
		try {
			const parsed = JSON.parse(script.textContent ?? "");

			const items = Array.isArray(parsed)
				? parsed
				: (parsed["@graph"] ?? [parsed]);

			for (const item of items) {
				if (!isJobPosting(item)) {
					continue;
				}

				return {
					isJobPosting: true,
					confidence: 0.98,

					title: item.title,
					company: item.hiringOrganization?.name,
					location: extractLocation(item),
					salary: extractSalary(item),
					description: item.description,
					url: window.location.href,

					source: "JSON_LD",
				};
			}
		} catch {
			// Ignore invalid JSON-LD blocks.
		}
	}

	return null;
}
