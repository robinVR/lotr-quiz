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
- Responsive layout and keyboard-accessible answer buttons

Saved progress is kept in the current browser’s local storage; it is not synchronized to a server.
Test.
