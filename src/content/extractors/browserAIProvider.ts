import type { JobDetectionResult } from "../../types/jobDetection";
import type { EdgeAIProvider } from "./edgeAIProvider";
import type { PageContent } from "./pageContent";

interface AIJobResult {
	isJobPosting: boolean;
	confidence: number;
	title?: string | null;
	company?: string | null;
	location?: string | null;
	salary?: string | null;
	description?: string | null;
}

export class BrowserAIProvider implements EdgeAIProvider {
	async isAvailable(): Promise<boolean> {
		if (!("LanguageModel" in globalThis)) {
			return false;
		}

		const availability = await LanguageModel.availability();

		return availability === "available";
	}

	async extract(pageContent: PageContent): Promise<JobDetectionResult> {
		const session = await LanguageModel.create({
			expectedOutputLanguage: `en`,
			systemPrompt: `
You are a job posting extraction engine.

Analyze the provided webpage content.

Determine whether the page represents a real job posting.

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
- Ignore application questions and form fields.
- Ignore navigation and unrelated page content.
`,
		});

		try {
			const prompt = `
URL:
${pageContent.url}

PAGE TITLE:
${pageContent.title}

VISIBLE PAGE CONTENT:
${pageContent.text}
`;

			const response = await session.prompt(prompt);

			console.log("JobFlow Edge AI raw response:", response);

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
		const cleanedResponse = response
			.trim()
			.replace(/^```json\s*/i, "")
			.replace(/^```\s*/i, "")
			.replace(/\s*```$/i, "")
			.trim();

		const parsed: unknown = JSON.parse(cleanedResponse);

		if (typeof parsed !== "object" || parsed === null) {
			throw new Error("Edge AI returned an invalid response.");
		}

		const result = parsed as Partial<AIJobResult>;

		if (
			typeof result.isJobPosting !== "boolean" ||
			typeof result.confidence !== "number"
		) {
			throw new Error("Edge AI response is missing required fields.");
		}

		return {
			isJobPosting: result.isJobPosting,
			confidence: Math.max(0, Math.min(1, result.confidence)),
			title: result.title ?? null,
			company: result.company ?? null,
			location: result.location ?? null,
			salary: result.salary ?? null,
			description: result.description ?? null,
		};
	}
}
