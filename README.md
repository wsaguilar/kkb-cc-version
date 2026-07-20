# KKB: Kanya-kanyang Bayad - Credit Card Version

A local-only tool for splitting shared credit card statements among a group of people. Upload a screenshot of a
statement of account, extract the line items, assign a % split per person per transaction, and generate a
per-person `.docx` or PDF summary — with that person's items highlighted on the original screenshot.

## Features

- **People & cards** — add everyone you split bills with, add a card per statement, set a due date.
- **Transaction extraction** — two methods, switchable in Settings:
  - **AI (Claude)** — reads the screenshot directly for much better accuracy. Requires your own free Anthropic
    API key (see below).
  - **Local OCR (Tesseract)** — runs fully offline in your browser, no key needed, but less accurate.
  - Rows can also always be added or edited by hand.
- **Per-transaction splits** — set each person's % share; "Me" automatically gets the remainder.
- **Live summary** — per-card and grand totals per person, updated as you edit.
- **Document generation** — one `.docx` and one PDF per person, each showing their card-by-card breakdown and a
  grand total, with their line items boxed on the original statement screenshot.

## Running

This project is local-only — it's never deployed, just run with `npm run dev`.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Using AI extraction (optional)

Click the gear icon (top right) → **Settings**:

1. Get a free API key at [console.anthropic.com](https://console.anthropic.com).
2. Paste it into **Anthropic API key**.

Your key is stored only in your browser (`localStorage`) and is sent only directly from your browser to Anthropic
— it's never bundled with this app, never committed, and never shared with anyone else who runs this project. If
you share this repo, each person enters their own key. Skip this and select **Local OCR** in Settings if you'd
rather not use an API key.

See [CLAUDE.md](CLAUDE.md) for architecture and implementation notes.
