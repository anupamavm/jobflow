export interface PageContent {
	url: string;
	title: string;
	text: string;
}

function cleanText(value: string): string {
	return value.replace(/\s+/g, " ").trim();
}

function getVisibleText(): string {
	const bodyText = document.body?.innerText ?? "";

	return cleanText(bodyText);
}

export function extractPageContent(): PageContent {
	return {
		url: window.location.href,
		title: document.title,
		text: getVisibleText(),
	};
}
