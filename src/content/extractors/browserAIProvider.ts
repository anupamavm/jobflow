import type { JobDetectionResult } from "../../types/jobDetection";
import type { EdgeAIProvider } from "./edgeAIProvider";
import type { PageContent } from "./pageContent";

interface AIJobResult {
	isJobPosting: boolean;
	confidence: number;
	title: string | null;
	company: string | null;
	location: string | null;
	salary: string | null;
	description: string | null;
}

// On-device models have small context windows; job details sit near the top.
const MAX_PAGE_TEXT_LENGTH = 6000;
const PROMPT_TIMEOUT_MS = 30_000;

const SESSION_OPTIONS: LanguageModelCreateOptions = {
	expectedInputs: [{ type: "text", languages: ["en"] }],
	expectedOutputs: [{ type: "text", languages: ["en"] }],
};

const SYSTEM_PROMPT = `
You are a job posting extraction engine.

Analyze the provided webpage content and decide whether the page is a single,
real job posting (not a list of jobs, a company page or a blog post).

Return ONLY valid JSON with this structure:

{
  "isJobPosting": boolean,
  "confidence": number,
  "title": string | null,
  "company": string | null,
  "location": string | null,
  "salary": string | null,
  "description": string | null
}

Rules:
- confidence must be between 0 and 1.
- Do not invent information.
- Use null when information is unavailable.
- description is a summary of at most 3 sentences.
- Ignore application questions and form fields.
- Ignore navigation and unrelated page content.
`;

const nullableString = { type: ["string", "null"] };

const RESPONSE_SCHEMA = {
	type: "object",
	properties: {
		isJobPosting: { type: "boolean" },
		confidence: { type: "number", minimum: 0, maximum: 1 },
		title: nullableString,
		company: nullableString,
		location: nullableString,
		salary: nullableString,
		description: nullableString,
	},
	required: ["isJobPosting", "confidence"],
	additionalProperties: false,
};

function optionalString(value: unknown): string | null {
	if (typeof value !== "string") {
		return null;
	}

	const trimmed = value.trim();

	return trimmed ? trimmed : null;
}

export class BrowserAIProvider implements EdgeAIProvider {
	async isAvailable(): Promise<boolean> {
		if (!("LanguageModel" in globalThis)) {
			return false;
		}

		try {
			// "downloadable" and "downloading" are not enough: starting a model
			// download needs a user gesture, which a content script never has.
			return (
				(await LanguageModel.availability(SESSION_OPTIONS)) === "available"
			);
		} catch {
			return false;
		}
	}

	async extract(pageContent: PageContent): Promise<JobDetectionResult> {
		const session = await LanguageModel.create({
			...SESSION_OPTIONS,
			initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
		});

		try {
			const prompt = `
URL:
${pageContent.url}

PAGE TITLE:
${pageContent.title}

VISIBLE PAGE CONTENT:
${pageContent.text.slice(0, MAX_PAGE_TEXT_LENGTH)}
`;

			const response = await session.prompt(prompt, {
				responseConstraint: RESPONSE_SCHEMA,
				signal: AbortSignal.timeout(PROMPT_TIMEOUT_MS),
			});

			const parsed = this.parseResponse(response);

			return {
				isJobPosting: parsed.isJobPosting,
				confidence: parsed.confidence,

				title: parsed.title ?? undefined,
				company: parsed.company ?? undefined,
				location: parsed.location ?? undefined,
				salary: parsed.salary ?? undefined,
				description: parsed.description ?? undefined,

				url: pageContent.url,
				source: "EDGE_AI",
			};
		} finally {
			session.destroy();
		}
	}

	private parseResponse(response: string): AIJobResult {
		// Tolerate code fences or stray text around the JSON object.
		const start = response.indexOf("{");
		const end = response.lastIndexOf("}");

		if (start === -1 || end <= start) {
			throw new Error("Edge AI response contains no JSON object.");
		}

		const parsed: unknown = JSON.parse(response.slice(start, end + 1));

		if (typeof parsed !== "object" || parsed === null) {
			throw new Error("Edge AI returned an invalid response.");
		}

		const result = parsed as Record<string, unknown>;

		if (
			typeof result.isJobPosting !== "boolean" ||
			typeof result.confidence !== "number" ||
			Number.isNaN(result.confidence)
		) {
			throw new Error("Edge AI response is missing required fields.");
		}

		return {
			isJobPosting: result.isJobPosting,
			confidence: Math.max(0, Math.min(1, result.confidence)),
			title: optionalString(result.title),
			company: optionalString(result.company),
			location: optionalString(result.location),
			salary: optionalString(result.salary),
			description: optionalString(result.description),
		};
	}
}
