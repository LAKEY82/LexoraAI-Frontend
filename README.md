<div align="center">

<img src="src/app/icon.svg" alt="Lexita logo" width="88" />

# Lexita

**Know what every contract asks of you, before it costs you.**

The web app for Lexita, an AI contract-analysis platform that finds risks,
conflicting clauses, obligations and deadlines, each backed by a quote from the contract.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Features](#features) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Project structure](#project-structure) · [Backend](https://github.com/LAKEY82/LexoraAI-Backend)

</div>

![Lexita dashboard with risk, obligation and deadline figures](docs/screenshots/dashboard.png)

## Overview

Upload a PDF or DOCX contract, say which party you represent, and Lexita produces
a structured report. Findings from all your contracts then come together in one
dashboard, a risk list, an obligation tracker and a deadline view.

This repository is the frontend. The API, AI analysis and storage live in
[LexoraAI-Backend](https://github.com/LAKEY82/LexoraAI-Backend).

## Features

**Contract analysis**

- **Upload and extract:** drag and drop PDF or DOCX files up to 15 MB.
- **Live progress:** follow each analysis stage by stage.
- **Full report:** summary, parties, key terms, risks, conflicts, obligations and evidence.
- **Scored risks:** each risk shows its likelihood, impact and an explanation of why it matters.
- **Conflicting clauses:** contradictory statements are shown side by side.
- **Checked quotes:** each source quote shows whether it was found in the contract.

**Staying on top of contracts**

- **Dashboard:** what is overdue, what is high risk and what is still running.
- **Risks and obligations:** grouped by contract, with filters.
- **Deadlines:** grouped by time window, with status updates in place.
- **New-item badges:** red counters until you have seen new findings.

**Accounts**

- **Sign-in:** email and password, or Google.
- **Devices:** see every signed-in browser and sign out one, the others or all of them.
- **Settings:** change your password and save default details for new analyses.

## Screenshots

> All screenshots use sample data.

### Analysis report

![Analysis report overview with summary, parties and key terms](docs/screenshots/report.png)

### Conflicting clauses

![Two contradictory payment terms shown side by side](docs/screenshots/conflicts.png)

### Risks

![Risks grouped by contract with scores and source quotes](docs/screenshots/risks.png)

### More pages

| Contracts | Reports |
|:---:|:---:|
| ![Contract upload and list](docs/screenshots/contracts.png) | ![Analysis reports with status and risk level](docs/screenshots/reports.png) |
| **Obligations** | **Deadlines** |
| ![Obligations grouped by contract](docs/screenshots/obligations.png) | ![Deadlines in the next 30 days](docs/screenshots/deadlines.png) |
| **Sign in** | **Devices** |
| ![Sign-in page with Google and email options](docs/screenshots/login.png) | ![Signed-in devices](docs/screenshots/devices.png) |

<details>
<summary><b>Mobile view</b></summary>
<br />
<img src="docs/screenshots/mobile.png" alt="Dashboard on a phone" width="300" />
</details>

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Cache Components) |
| UI | React 19, Tailwind CSS 4, components written for this project |
| Language | TypeScript in strict mode |
| Code quality | ESLint with the Next.js rules |
| API | FastAPI, in [LexoraAI-Backend](https://github.com/LAKEY82/LexoraAI-Backend) |

## Getting started

### Requirements

- Node.js 20.9 or newer
- The [Lexita backend](https://github.com/LAKEY82/LexoraAI-Backend) running on `http://localhost:8000`

### Install and run

```bash
git clone https://github.com/LAKEY82/LexoraAI-Frontend.git
cd LexoraAI-Frontend
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account.

### Configuration

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Address of the backend, including `/api/v1` | `http://localhost:8000/api/v1` |

The value is built into the browser code, so never put a secret in a
`NEXT_PUBLIC_` variable, and rebuild the app after changing it.

Two settings belong in the **backend's** `.env`:

- **Other addresses:** the API accepts browser requests only from the origins in
  `CORS_ORIGINS`. Add yours if the app doesn't run on port 3000.
- **Google sign-in:** set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Without
  them, the Google button explains that it isn't set up, and email sign-in still works.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Check types |

## Project structure

```text
src/
├── app/
│   ├── (app)/              Pages that need a signed-in user
│   │   ├── dashboard/      Headline figures, charts and recent reports
│   │   ├── contracts/      Upload, text extraction and starting an analysis
│   │   ├── reports/        Every analysis across all contracts
│   │   ├── analyses/       Live progress and the full report
│   │   ├── risks/          Risks across all contracts
│   │   ├── obligations/    Obligations across all contracts
│   │   ├── deadlines/      Upcoming and overdue deadlines
│   │   └── profile/ settings/ devices/
│   ├── auth/google/        Where the backend returns the browser after Google
│   └── login/ register/
├── components/             Shared interface components
└── lib/
    ├── api.ts              Every API call and automatic token renewal
    ├── auth.tsx            Sign-in state (useAuth)
    ├── google.ts           Starting and finishing Google sign-in
    └── types.ts            Types matching the backend schemas
```

## How it talks to the backend

```mermaid
flowchart LR
    B[Browser<br/>Lexita frontend] -->|JSON and file uploads| A[FastAPI backend]
    A --> D[(MongoDB)]
    A --> S[(Supabase Storage)]
    A --> M[AI providers]
```

- **All requests** go through `src/lib/api.ts`, so errors and authentication are handled in one place.
- **Sessions** use a short-lived access token and a refresh token that changes each time it is used.
- **Google sign-in** is handled by the backend, which returns a one-time code. Tokens never appear in a URL.
- **Types** in `src/lib/types.ts` mirror the backend schemas. Update them when the API changes.

## Disclaimer

Lexita helps you review contracts. It does not provide legal advice, and AI
results can be wrong or incomplete. Check important findings with a qualified lawyer.
