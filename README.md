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
- Sign in with Google to sync quiz progress using Firebase
- Responsive layout and keyboard-accessible answer buttons

Signed-out progress stays in the current browser. When signed in, progress is synced to the Google account and backed up in browser storage scoped to that account.

## Firebase setup

Configure the Firebase web app values in `.env.local` for local development. Enable Google under Firebase **Authentication → Sign-in method**, authorize your site domains, create a Cloud Firestore database, and publish the rules from [`firestore.rules`](./firestore.rules).

For GitHub Pages, add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` as repository Actions variables. Existing signed-out progress can be imported from the home screen after signing in.
Test.
