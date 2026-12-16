import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
	manifest_version: 3,
	name: "JobFlow",
	version: "0.1.0",
	description: "Track and manage your job applications.",
	action: {
		default_title: "JobFlow",
		default_popup: "index.html",
	},
	background: {
		service_worker: "src/background.ts",
		type: "module",
	},
	permissions: ["storage", "activeTab"],
	content_scripts: [
		{
			matches: ["<all_urls>"],
			js: ["src/content/jobDetector.ts"],
			run_at: "document_idle",
		},
	],
});
