# KKB: Kanya-kanyang Bayad - Credit Card Version

A local-only tool for splitting shared credit card statements among a group of people. Upload a screenshot of a
statement of account (SOA), extract the line items (via Claude vision or local OCR), assign a % split per person
per transaction, and generate a per-person `.docx` or PDF summary (with the relevant lines boxed on the original
screenshot).

This is a personal tool, not a deployed product — `npm run dev` is the only supported way to run it.

## Running

```bash
npm install
npm run dev
```

Opens on `http://localhost:5173` by default. `npm run build` type-checks (TypeScript strict mode) and produces a
production bundle in `dist/`, but that bundle is not deployed anywhere — it's just a correctness check.

## History

This app was converted from a single-file vanilla HTML/CSS/JS tool. The original is preserved at
`legacy/bill-splitter.html` for reference — the conversion is a behavior-preserving port for the People/Cards/
Summary panels, plus two functional changes: document generation now produces real `.docx` files (via the `docx`
package) instead of the old `.doc`/MHTML trick with a PDF export option added (via `jspdf`); and transaction
extraction gained an AI (Claude vision) path alongside the original local Tesseract OCR, since Tesseract's read
accuracy on real statements was poor.

## Architecture

- **State**: `src/state/BillSplitterContext.tsx` — a single React Context + `useBillSplitter()` hook holds all
  bill data (`people`, `cards`, `statementTitle`) and every mutator (`addPerson`, `extractCard`, `setSplit`, etc.).
  `src/state/SettingsContext.tsx` is a separate, smaller context (`useSettings()`) for user preferences (API key,
  model, extraction method) — kept independent of `BillSplitterContext` on purpose, so bill data logic doesn't need
  to know where the key comes from. Neither uses a state library (no Redux/Zustand); this mirrors the pattern used
  across the codebase's sibling MUI projects (context + custom hook).
- **Types**: `src/state/types.ts` — `Person`, `CardData`, `Transaction`, `ImageAsset`, etc.
- **Components**: `src/components/{people,cards,summary,generate,steps,common,settings}` — one folder per panel of
  the 5-step flow, plus `settings/SettingsDialog.tsx`. `CardBlock.tsx` and `TransactionTable.tsx` are the most
  complex — they own extraction (AI or OCR), manual row editing, and per-person split selects for one card.
- **Theme**: `src/theme/index.ts` — MUI `createTheme()` mapping the original CSS custom properties (ink/paper/
  teal/amber/red palette) onto MUI's palette + component overrides.
- **Utils**:
  - `utils/aiExtract.ts` — calls the Anthropic Messages API directly from the browser (see "AI extraction & BYOK"
    below) with a forced tool-use call so the response is guaranteed-shape JSON (`transactions: [{date,
    description, amount, bbox}]`) rather than parsed free text.
  - `utils/ocr.ts` — Tesseract.js worker management and SOA line-parsing regex (pinned to `tesseract.js@^5.1.1`
    to match the original's CDN version; newer majors changed the `createWorker`/`recognize` API shape). Kept as
    an offline fallback extraction method — no API key needed, but noticeably less accurate.
  - `utils/annotateImage.ts` — draws colored boxes on a screenshot (canvas) to highlight one person's line items;
    shared by both the docx and PDF builders, and by both extraction methods (both produce the same `bbox` shape).
  - `utils/docxBuilder.ts` — builds a real OOXML `.docx` per person using the `docx` npm package.
  - `utils/pdfBuilder.ts` — builds a PDF per person using `jspdf` + `jspdf-autotable`.

## AI extraction & BYOK (bring your own key)

Extraction (`extractCard` in `BillSplitterContext.tsx`) takes `{ method: 'ai' | 'ocr', apiKey, model }` per call —
the AI branch (`utils/aiExtract.ts`) POSTs directly from the browser to `https://api.anthropic.com/v1/messages`
with the `anthropic-dangerous-direct-browser-access: true` header, which is what lets a purely static/local app
call Anthropic without a backend proxy (the same mechanism Claude Artifacts use).

The API key, model id, and preferred extraction method live in `SettingsContext`, persisted only to the browser's
`localStorage` (namespaced keys like `billSplitter.anthropicApiKey`) — **never** written to a file, never bundled
at build time, and never sent anywhere except directly from that browser to Anthropic. This is what makes the
project safe to share: anyone who clones and runs it enters their own key in Settings (gear icon, top right); there
is no shared/default key anywhere in the source. When AI extraction is used, the statement screenshot is sent to
Anthropic to be read — the Settings dialog says this explicitly. Local OCR mode sends nothing anywhere.

Bounding boxes: Tesseract's `bbox` is pixel-exact (real OCR line detection). Claude's `bbox` is a best-effort
model estimate returned via the same tool schema — usually close enough for the highlight-the-person's-items
feature, but don't assume pixel precision from the AI path the way you could from OCR.

## Notes

- Document generation ("Generate documents") builds both a `.docx` and a PDF per person with a nonzero share, all
  in-browser, and offers both as downloads — no server involved.
- `bbox` coordinates on a `Transaction` are stored as percentages of the source image's dimensions (not raw
  pixels), so they stay valid regardless of how the image is later displayed or annotated.
