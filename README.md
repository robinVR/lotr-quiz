# Lord of the Rings Quiz

A Vue 3 quiz app built with Vite, Bootstrap 5, and Sass. The question bank is kept separately from reusable Vue components, and the production build is a static site that can be hosted on GitHub Pages or another static host.

## Requirements

- Node.js 18 or newer

## Development

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
npm run preview
```

The production files are written to `dist/`. Vite is configured to use relative asset paths for hosting from a GitHub Pages project subpath.

The GitHub Actions workflow builds and tests the project on pushes and pull requests targeting `main`, then deploys successful pushes to GitHub Pages. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

## Features

- 400 distinct multiple-choice questions across ten themes
- Bootstrap Sass theme customized with Sass variables
- Bootstrap Sass components and utilities for layout, cards, buttons, alerts, progress, tables, and badges
- Instant right/wrong feedback with explanations
- Overall percentage and theme-by-theme scores, with a 70% pass mark
- Missed-question review and retakes for themes below the pass mark
- Save progress in the browser manually or when closing the tab, and resume later
- Sign in with Google to sync quiz progress across devices using Firebase
- Responsive layout and keyboard-accessible answer buttons

Signed-out progress stays in the current browser. When signed in, progress is saved to the Google account and backed up in browser storage scoped to that account.

## Firebase setup

1. Create a Firebase project and register a web app in **Project settings → General**.
2. Enable **Google** in **Authentication → Sign-in method**, then add your local and deployed site domains under **Authentication → Settings → Authorized domains**.
3. Create a Cloud Firestore database and publish the rules in [`firestore.rules`](./firestore.rules) in the Firestore **Rules** tab.
4. Copy [`.env.example`](./.env.example) to `.env.local`, fill in the web app's API key, auth domain, project ID, and app ID, then restart the development server or rebuild the site.

The Firebase web configuration is public client configuration; Firestore access is restricted by the published rules to the authenticated user's own progress document. Cloud sync requires an internet connection; local backups are retained. Existing signed-out progress is not uploaded automatically. After signing in, choose **Save this device’s progress to your account** to copy it into an account that has no cloud save yet.

For GitHub Pages, add the four `VITE_FIREBASE_*` values as repository **Actions variables** under **Settings → Secrets and variables → Actions → Variables**. The Pages build uses these variables; without them, Google sign-in stays disabled.
Test.
