chrome.runtime.onMessage.addListener((message, sender) => {
	const pageUrl = sender.tab?.url ?? "unknown page";

	if (message.type === "JOB_DETECTED") {
		console.log("JobFlow detected a job posting:", {
			pageUrl,
			result: message.result,
		});
	}

	if (message.type === "JOB_DETECTION_NEEDS_AI") {
		console.log("JobFlow detection needs Edge AI:", {
			pageUrl,
			result: message.result,
		});
	}

	if (message.type === "JOB_NOT_FOUND_JSON_LD") {
		console.log("JobFlow found no JSON-LD JobPosting:", pageUrl);
	}

	if (message.type === "JOB_NOT_FOUND_DOM") {
		console.log("JobFlow found no job posting in DOM:", pageUrl);
	}
});
