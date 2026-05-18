# FinAgent — Agentic Financial Dashboard

> Upload any financial document. Get AI-generated charts and CFO-level insights in seconds.

Built with **Next.js 16**, **Gemini 2.5 Flash**, and **Recharts**. A 3-agent LLM pipeline automatically classifies, analyzes, and visualizes any financial document — no configuration required.

---

## Features

- **Universal document support** — Excel (`.xlsx`), CSV, PDF (with OCR fallback), and Word (`.docx`)
- **3-agent Gemini pipeline**
  - **Classifier** — identifies document type, fiscal period, currency, and entity
  - **Analyst** — streams CFO-level insights and an executive summary
  - **Visualizer** — uses Gemini function calling to pick the right chart types and columns
- **Auto-generated dashboard** — bar, line, and pie charts via Recharts, plus data tables
- **Persistent history** — all analyses saved to SQLite; revisit any past result instantly
- **Partial save on failure** — if one agent fails, everything before it is still saved and shown

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| LLM | Google Gemini 2.5 Flash (`@google/generative-ai`) |
| Charts | Recharts |
| Styling | Tailwind CSS v4 |
| Excel/CSV | SheetJS (`xlsx`) + PapaParse |
| PDF | `pdf-parse` + `tesseract.js` (OCR fallback) |
| DOCX | `mammoth` |
| Database | SQLite via `better-sqlite3` |
| Auth | Static API key via `.env.local` |

---

## Getting Started

### 1. Clone and install

```bash
git clone <your-repo-url>
cd financial-agent
npm install
```

### 2. Set environment variables

Create `.env.local` in the project root:

```env
GEMINI_API_KEY=your-gemini-api-key-here
DASHBOARD_API_KEY=localdev
NEXT_PUBLIC_DASHBOARD_API_KEY=localdev
```

Get a free Gemini API key at [aistudio.google.com](https://aistudio.google.com).

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## How It Works

```
Upload file
    │
    ▼
Read & parse  ──  xlsx / csv / pdf (OCR) / docx
    │
    ▼
Clean data  ──  type inference, column stats, noise removal
    │
    ▼
Agent 1: Classifier  ──  Gemini JSON mode → documentType, fiscalPeriod, currency
    │
    ▼
Agent 2: Analyst  ──  Gemini streaming → markdown insights + executive summary
    │
    ▼
Agent 3: Visualizer  ──  Gemini function calling → chart type + column selection
    │
    ▼
Save to SQLite  ──  full result persisted, redirect to /dashboard?id=...
```

The POST to `/api/analyze` runs the full pipeline synchronously and returns `{ id }` when done. The frontend shows a spinner with rotating stage labels, then navigates directly to the dashboard.

---

## Project Structure

```
app/
├── page.tsx                  # Upload page
├── dashboard/page.tsx        # Analysis dashboard
├── history/page.tsx          # Past analyses list
└── api/
    ├── analyze/route.ts      # Main pipeline orchestration
    └── history/[id]/route.ts # Fetch saved analysis

lib/
├── agents/
│   ├── classifier.ts         # Agent 1 — document classification
│   ├── analyst.ts            # Agent 2 — insight generation (streaming)
│   └── visualizer.ts         # Agent 3 — chart configuration (function calling)
├── db/
│   ├── client.ts             # SQLite singleton with auto-migration
│   └── queries.ts            # save / list / get analyses
├── tools/
│   ├── readers.ts            # File readers (xlsx, csv, pdf, docx)
│   ├── cleaners.ts           # Data cleaning and schema inference
│   └── ocr.ts                # tesseract.js OCR fallback
├── llm.ts                    # Gemini client + exponential backoff retry
├── pipeline.ts               # PipelineError + runStage wrapper
└── types.ts                  # Shared TypeScript interfaces

components/
├── Dashboard.tsx             # Full dashboard layout
├── ChartRenderer.tsx         # Recharts bar / line / pie / table switcher
├── InsightCard.tsx           # Markdown insights renderer
└── SummaryCard.tsx           # Executive summary card
```

---

## API Reference

All API routes require the header `x-api-key: <DASHBOARD_API_KEY>`.

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/analyze` | Upload file, run pipeline, return `{ id }` |
| `GET` | `/api/history` | List all past analyses (metadata only) |
| `GET` | `/api/history/:id` | Fetch full analysis result by ID |

---

## License

MIT
