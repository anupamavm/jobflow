function getJobTitle(): string {
	const selectors = [
		"h1",
		'[data-testid="job-title"]',
		'[class*="job-title"]',
		'[class*="jobTitle"]',
	];

	for (const selector of selectors) {
		const element = document.querySelector(selector);

		if (element?.textContent?.trim()) {
			return element.textContent.trim();
		}
	}

	return document.title;
}

function getCompany(): string {
	const selectors = [
		'[data-testid="company-name"]',
		'[class*="company-name"]',
		'[class*="companyName"]',
	];

	for (const selector of selectors) {
		const element = document.querySelector(selector);

		if (element?.textContent?.trim()) {
			return element.textContent.trim();
		}
	}

	return "";
}

function getLocation(): string {
	const selectors = [
		'[data-testid="job-location"]',
		'[class*="job-location"]',
		'[class*="jobLocation"]',
	];

	for (const selector of selectors) {
		const element = document.querySelector(selector);

		if (element?.textContent?.trim()) {
			return element.textContent.trim();
		}
	}

	return "";
}

const jobData = {
	title: getJobTitle(),
	company: getCompany(),
	location: getLocation(),
	url: window.location.href,
};

console.log("JobFlow detected job:", jobData);
