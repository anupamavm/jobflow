import { detectJobFromJsonLd } from "./detectors/jsonLdDetector";
import { detectJobFromDom } from "./detectors/domDetector";

const jsonLdResult = detectJobFromJsonLd();

if (jsonLdResult) {
	console.log("JobFlow JSON-LD detection:", jsonLdResult);
	chrome.runtime.sendMessage({ type: "JOB_DETECTED", result: jsonLdResult });
} else {
	console.log("JobFlow: No JSON-LD JobPosting found.");
	chrome.runtime.sendMessage({
		type: "JOB_NOT_FOUND_JSON_LD",
		url: window.location.href,
	});
	const domResult = detectJobFromDom();

	if (domResult) {
		console.log("JobFlow DOM detection:", domResult);
		chrome.runtime.sendMessage({ type: "JOB_DETECTED", result: domResult });
	} else {
		console.log("JobFlow: No job detected.");
		chrome.runtime.sendMessage({
			type: "JOB_NOT_FOUND_DOM",
			url: window.location.href,
		});
	}
}
