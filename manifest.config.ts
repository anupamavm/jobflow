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
  permissions: ["storage"],
});
