# Gradus

A fast, mobile-first workout tracker backed by your own **Notion** database. Log
lifts in plain text ("bench press 3x8 at 135"), see your recent activity, track
progress, and browse per-exercise history.

Gradus is **bring-your-own-credentials**: anyone can use a single deployment by
entering their own Notion token, database ID, and (optionally) a logging webhook
in the in-app **Settings** screen. Those values are stored only in the visitor's
browser (`localStorage`) and sent with each request — nothing is shared between
users, and no credentials are baked into the build.

## How it works

- **Reading data** — the frontend calls `/api/workouts`, a small Vercel
  serverless function that queries your Notion database. Your Notion token and
  database ID are sent as request headers (`x-notion-token`,
  `x-notion-database-id`). Notion's API blocks direct browser calls, so this
  same-origin function acts as a proxy.
- **Logging workouts** — the Quick Add screen POSTs your text to a webhook you
  configure (an [n8n](https://n8n.io) workflow that uses GPT to parse the text
  into structured rows and writes them to Notion). See
  [`public/gradus-n8n-workflow.json`](public/gradus-n8n-workflow.json) for a
  ready-to-import workflow.

## First-time setup (for anyone using the app)

Open the app — if it isn't configured yet you'll land on the setup screen. You
need two things to read data (token + database ID) and an optional webhook to log
workouts.

### 1. Create a Notion integration & get your token

1. Go to [notion.so/my-integrations](https://www.notion.so/my-integrations) → **New integration**.
2. Name it (e.g. "Gradus"), choose your workspace, type **Internal**, and **Save**.
3. Copy the **Internal Integration Secret** (starts with `ntn_`). This is your token.

### 2. Create the workout database

The easiest way is to **duplicate the ready-made template** — it already has every
property set up correctly:

> [Open the Gradus template](https://watery-sea-130.notion.site/3a7f5a925c3a8011adc4d95c0644a392?v=113f5a925c3a823bb44708c9d925549b)
> → click **Duplicate** (top-right) to copy it into your own workspace.

Prefer to build it yourself? Create a Notion database (table) with these properties — names and types must match:

| Property   | Type                                   |
| ---------- | -------------------------------------- |
| `Name`     | Title (the exercise name)              |
| `Date`     | Date                                   |
| `Weight`   | Number                                 |
| `Reps`     | Number                                 |
| `Unit`     | Select (options: `lb`, `kg`)           |
| `Location` | Text (rich text)                       |
| `Volume`   | Formula: `prop("Weight") * prop("Reps")` *(optional)* |
| `Notes`    | Text *(optional)*                      |

### 3. Find your database ID

Open the database as a full page and copy its URL:

```
https://www.notion.so/<workspace>/<32-character-id>?v=<view-id>
```

The 32-character block before `?v=` is your database ID. You can paste the whole
URL into Settings — Gradus extracts the ID for you.

### 4. Share the database with your integration

**This is the step people miss.** The token can't read your data until you grant it access:

1. Open your database in Notion.
2. Click the **•••** menu (top-right) → **Connections** / **Add connections**.
3. Search for your integration (from step 1) and select it.

### 5. Set up the logging webhook (optional)

Needed only to log workouts from the Quick Add screen.

1. Import [`public/gradus-n8n-workflow.json`](public/gradus-n8n-workflow.json)
   into n8n (**Import from File**).
2. On the **Create Notion Row** node, connect your Notion credential and select your database.
3. On the **Parse Workout (GPT)** node, connect an OpenAI credential.
4. The **Telegram** nodes are optional — delete them if you only log from the website.
   The website uses only the **Webhook Trigger** branch.
5. Activate the workflow and copy the Webhook Trigger's **Production URL** into Settings.

Then enter your token, database ID, and webhook URL in the app's Settings screen.

### 6. Install Gradus as an app (optional)

Gradus is a Progressive Web App, so you can add it to your home screen and launch
it full-screen like a native app.

- **iPhone / iPad (Safari):** open Gradus in Safari → tap **Share** → **Add to Home
  Screen** → **Add**. (Add to Home Screen is Safari-only on iOS.)
- **Android (Chrome):** open Gradus in Chrome → **⋮** menu → **Install app** /
  **Add to Home screen**.
- **Desktop (Chrome / Edge):** click the **install icon** in the address bar, or
  **⋮** menu → **Install Gradus**.

## Local development

```bash
npm install
npm run dev
```

The API routes under `api/` run on Vercel. Use `vercel dev` to run them locally,
or deploy to Vercel and configure credentials in the app UI.

### Optional server-side defaults

For a private, single-user deployment you can set `NOTION_TOKEN` and
`NOTION_DATABASE_ID` as environment variables (see [`.env.example`](.env.example)).
The API falls back to these when a request arrives without per-user headers. Most
users can ignore this and just use the Settings screen.

## Deploy

Deploy to [Vercel](https://vercel.com). No environment variables are required —
users configure their own credentials in-app. Set the optional env vars above
only if you want a built-in default connection.

## Tech stack

React + TypeScript + Vite, Tailwind, TanStack Query, React Router, Notion API,
and Vercel serverless functions.
