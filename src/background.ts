import {
	detectedJobKey,
	type ContentMessage,
	type DetectedJobRecord,
} from "./types/messages";

async function setDetectedJob(
	tabId: number,
	record: DetectedJobRecord,
): Promise<void> {
	await chrome.storage.session.set({ [detectedJobKey(tabId)]: record });
	await chrome.action.setBadgeText({ tabId, text: "JOB" });
	await chrome.action.setBadgeBackgroundColor({ tabId, color: "#16a34a" });
}

async function clearDetectedJob(tabId: number): Promise<void> {
	await chrome.storage.session.remove(detectedJobKey(tabId));

	try {
		await chrome.action.setBadgeText({ tabId, text: "" });
	} catch {
		// The tab may already be closed.
	}
}

chrome.runtime.onMessage.addListener((message: ContentMessage, sender) => {
	const tabId = sender.tab?.id;

	if (tabId === undefined) {
		return;
	}

	if (message.type === "JOB_DETECTED") {
		void setDetectedJob(tabId, {
			result: message.result,
			detectedAt: new Date().toISOString(),
		});
	}

	if (message.type === "JOB_NOT_DETECTED") {
		void clearDetectedJob(tabId);
	}
});

// A new page load in the tab invalidates whatever was detected before.
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
	if (changeInfo.status === "loading") {
		void clearDetectedJob(tabId);
	}
});

chrome.tabs.onRemoved.addListener((tabId) => {
	void chrome.storage.session.remove(detectedJobKey(tabId));
});
