export interface EdgeAICapability {
	available: boolean;
	reason?: string;
}

export async function checkEdgeAICapability(): Promise<EdgeAICapability> {
	return {
		available: false,
		reason: "No Edge AI provider configured.",
	};
}
