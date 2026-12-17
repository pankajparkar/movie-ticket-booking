# Madurai Cinema — Angular 22 + WebMCP Talk Demo

Demo application for **"Making Websites AI-Ready with WebMCP"** (25-minute talk).
Built with **Angular 22** (zoneless signals, standalone `OnPush` components, and `@angular/core` experimental WebMCP DI integration) plus a zero-dependency Node mock backend.

**100% offline-ready:** Self-hosted `.woff2` variable fonts and local `/posters/*.jpg` photography — zero Google Fonts or external network calls at runtime.

## Quick Start

```bash
npm install
npm start
```

- **Angular app:** `http://localhost:4200` (proxying `/api` to `:3001`)
- **Mock backend:** `http://127.0.0.1:3001`

## Two-Page Flow

1. **Page 1 — Movies Catalog & Filters:** 10 tonight movies (Tamil, English, Malayalam, Hindi) with search, language, format, genre, and showtime filters.
2. **Page 2 — Movie Booking (Two Steps):**
   - **Step 1: Seat Selection** — Auditorium seat map (`A1`–`F10`) with Prime center rows `C–D`.
   - **Step 2: Payment** — Optional cinema snacks, itemized order review, and explicit human payment confirmation (`MDR-*` e-ticket pass).

## WebMCP Tools (`src/app/webmcp/`)

Registered via Angular 22's `provideExperimentalWebMcpTools` (wrapping `document.modelContext.registerTool()` with automatic `AbortSignal` cleanup):

| Tool | Purpose | Beat 5 Annotations |
| --- | --- | --- |
| `search_shows` | Searches & filters all 10 movies by query, `language`, `format`, `genre`, `timeSlot`, or `maxPrice` (syncing Page 1 UI filters live and optionally opening a movie), returning seat counts + audience reviews. | `readOnlyHint: true`, `untrustedContentHint: true` |
| `book_seats` | Thin wrapper around `BookingStore.selectSeats()` with manual input validation inside `execute`. Opens the movie to Step 1 (Seat Selection) and holds contiguous seats (Beat 3) or seats adjacent to unsaved manual picks (Beat 4). | — |
| `confirm_payment` | Transitions to Step 2 (Payment) and awaits explicit user confirmation before calling `POST /api/bookings`. | `consequentialHint: true` |

## Testing & Evals (Beat 6)

```bash
# Deterministic WebMCP tool unit tests + two-step DOM UI tests (Vitest)
npm test

# Agent tool-selection eval suite (offline baseline mode by default)
npm run eval

# Optional: live evaluation against a local Ollama / OpenAI-compatible endpoint
EVAL_LLM_URL=http://127.0.0.1:11434/v1/chat/completions EVAL_LLM_MODEL=qwen2.5:7b npm run eval
```

See [`DEMO_BEATS.md`](./DEMO_BEATS.md) for the stage runbook and Chrome *Model Context Tool Inspector* fallback JSON payloads.
