# Madurai Cinema — Angular 22 + WebMCP Talk Demo

Demo application for **"Making Websites AI-Ready with WebMCP"** (25-minute talk by **Pankaj Parkar**).
Built with **Angular 22** (zoneless signals, standalone `OnPush` components, and `@angular/core` experimental WebMCP DI integration) plus a zero-dependency Node mock backend.

**100% offline-ready:** Self-hosted `.woff2` variable fonts and local official `/posters/*` theatrical posters — zero Google Fonts or external network calls at runtime.

## Quick Start

```bash
npm install
npm start
```

- **Angular app:** `http://localhost:4200` (proxying `/api` to `:3001`)
- **Mock backend:** `http://127.0.0.1:3001` (auto-reloads via `node --watch`)

## Two-Page + Four-Step Booking Flow

1. **Page 1 — Movies Catalog & Filters:** 10 movies (Tamil, English, Malayalam, Hindi) with Category, Language, Format, Showtime, and Search filters.
2. **Page 2 — Movie Booking (4 Steps):**
   - **1. Show Timing** — Live upcoming showtimes computed from current local clock time (marking started shows closed and highlighting the next upcoming screening).
   - **2. Seat Selection** — Auditorium seat map (`A1`–`F10`) with Prime center rows `C–D`.
   - **3. Add Cinema Snacks** — Dedicated cinema counter combos step (with one-click skip).
   - **4. Payment** — Order review and explicit human payment confirmation for signed-in member **Pankaj Parkar** (`MDR-*` e-ticket pass).

## WebMCP Tools (`src/app/webmcp/`)

Registered via Angular 22's `provideExperimentalWebMcpTools` (wrapping `document.modelContext.registerTool()` with automatic `AbortSignal` cleanup):

| Tool | Purpose | Beat 5 Annotations |
| --- | --- | --- |
| `search_shows` | Searches & filters all 10 movies by query, `genre` (category), `language`, `format`, `timeSlot`, or `maxPrice` (syncing Page 1 UI filter pills live), and returns live current-time `upcomingTimings`, seat counts, and audience reviews. | `readOnlyHint: true`, `untrustedContentHint: true` |
| `book_seats` | Thin wrapper around `BookingStore.selectSeats()` with manual input validation inside `execute`. Selects the requested/next show timing, opens Step 2 (Seat Selection), and holds contiguous seats (Beat 3) or seats adjacent to unsaved manual picks (Beat 4). | — |
| `confirm_payment` | Transitions to Step 4 (Payment) and awaits explicit user confirmation before calling `POST /api/bookings`. | `consequentialHint: true` |

## Testing & Evals (Beat 6)

```bash
# Deterministic WebMCP tool unit tests + 4-step DOM UI tests (Vitest)
npm test

# Agent tool-selection eval suite (offline baseline mode by default)
npm run eval

# Optional: live evaluation against a local Ollama / OpenAI-compatible endpoint
EVAL_LLM_URL=http://127.0.0.1:11434/v1/chat/completions EVAL_LLM_MODEL=qwen2.5:7b npm run eval
```

See [`DEMO_BEATS.md`](./DEMO_BEATS.md) for the stage runbook and Chrome *Model Context Tool Inspector* fallback JSON payloads.
