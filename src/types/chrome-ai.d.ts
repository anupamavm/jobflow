interface LanguageModelSession {
	prompt(input: string): Promise<string>;
	destroy(): void;
}

interface LanguageModelStatic {
	availability(): Promise<
		"available" | "downloadable" | "downloading" | "unavailable"
	>;

	create(options?: {
		systemPrompt?: string;
		expectedOutputLanguage?: string;
	}): Promise<LanguageModelSession>;
}

declare const LanguageModel: LanguageModelStatic;
