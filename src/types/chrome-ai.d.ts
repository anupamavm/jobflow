type LanguageModelAvailability =
	| "available"
	| "downloadable"
	| "downloading"
	| "unavailable";

interface LanguageModelCreateOptions {
	initialPrompts?: { role: "system" | "user" | "assistant"; content: string }[];
	expectedInputs?: { type: "text"; languages?: string[] }[];
	expectedOutputs?: { type: "text"; languages?: string[] }[];
}

interface LanguageModelPromptOptions {
	responseConstraint?: object;
	signal?: AbortSignal;
}

interface LanguageModelSession {
	prompt(input: string, options?: LanguageModelPromptOptions): Promise<string>;
	destroy(): void;
}

interface LanguageModelStatic {
	availability(
		options?: LanguageModelCreateOptions,
	): Promise<LanguageModelAvailability>;

	create(options?: LanguageModelCreateOptions): Promise<LanguageModelSession>;
}

declare const LanguageModel: LanguageModelStatic;
