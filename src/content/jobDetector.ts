import { detectJobFromJsonLd } from "./detectors/jsonLdDetector";

const result = detectJobFromJsonLd();

if (result) {
	console.log("JobFlow JSON-LD detection:", result);
	chrome.runtime.sendMessage({ type: "JOB_DETECTED", result });
} else {
	console.log("JobFlow: No JSON-LD JobPosting found.");
	chrome.runtime.sendMessage({
		type: "JOB_NOT_FOUND",
		url: window.location.href,
	});
}
