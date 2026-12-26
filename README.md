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
- Sign in with Google to sync progress across devices using Firebase
- Responsive layout and keyboard-accessible answer buttons

Signed-out progress stays in the current browser. Signed-in progress syncs to Firestore and is backed up in browser storage scoped to that account.

Set the Firebase web app values from `.env.example` in an ignored `.env.local` for local development. Enable Google sign-in in Firebase Authentication, authorize your local and deployed domains, create Firestore, and publish the rules in `firestore.rules`. For GitHub Pages, add the four `VITE_FIREBASE_*` values as repository Actions secrets.
Test.
