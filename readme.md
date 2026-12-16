# JobFlow

A Chrome extension (Manifest V3) that detects job postings as you browse and tracks your applications.

## Features

- **Automatic job detection** on any page, using a layered pipeline:
  1. JSON-LD `JobPosting` structured data
  2. Page metadata (Open Graph, meta tags)
  3. DOM heuristics
  4. Chrome's on-device AI (Prompt API), only when the rules are uncertain
- A **"JOB" badge** on the toolbar icon when the current tab is a job posting
- **One-click save** of the detected job from the popup, or edit it before saving
- **Application tracking**: statuses, status history and applied date
- Duplicate protection: the same posting URL is only saved once
- Re-detection on single-page job boards that change URL without reloading

## How detection works

Each detector returns a result with a confidence score. Results are merged
(an agreement bonus applies when several sources agree), then:

| Confidence  | Decision                        |
| ----------- | ------------------------------- |
| ≥ 0.8       | Accepted                        |
| 0.4 – 0.8   | Checked with on-device AI       |
| < 0.4       | Rejected                        |

The background worker keeps the latest detection per tab in
`chrome.storage.session`; saved jobs live in `chrome.storage.local`.

## Development

```bash
npm install
npm run dev     # dev build with HMR
npm run build   # production build in dist/
npm run lint
```

Load the extension in Chrome: open `chrome://extensions`, enable
**Developer mode**, click **Load unpacked** and select the `dist` folder.

Debug logging from the content script is enabled in dev builds only.

### On-device AI

The AI step uses Chrome's built-in `LanguageModel` (Gemini Nano). It runs only
when the model is already downloaded; otherwise detection falls back to the
rule-based result.

## Project layout

```
src/
  background.ts             service worker: per-tab detection state + badge
  App.tsx                   popup UI
  content/
    jobDetector.ts          content script entry
    detectors/              JSON-LD, metadata, DOM detectors + merge/decision
    extractors/             page text extraction and on-device AI provider
  services/jobStorage.ts    saved jobs (chrome.storage.local)
  types/                    shared types and message contracts
```
