# Madurai Cinema — Angular 22 + WebMCP Talk Demo

Demo application for **"Making Websites AI-Ready with WebMCP"** (25-minute talk).
Built with **Angular 22** (zoneless signals, standalone `OnPush` components, and `@angular/core` experimental WebMCP DI integration) plus a zero-dependency Node mock backend.

## Quick Start

```bash
npm install
npm start
```

- **Angular app:** `http://localhost:4200` (proxying `/api` to `:3001`)
- **Mock backend:** `http://127.0.0.1:3001`

To run the servers separately:

```bash
npm run start:api   # Mock cinema REST API on :3001
npm run start:web   # Angular dev server on :4200
```

## WebMCP Tools Registered (`src/app/webmcp/`)

Registered via Angular 22's `provideExperimentalWebMcpTools` (which wraps `document.modelContext.registerTool()` with automatic `AbortSignal` teardown on `Injector` destroy):

| Tool | Purpose | Beat 5 Annotations |
| --- | --- | --- |
| `search_shows` | Lists tonight's screenings, open seat counts, current tab selection, and audience reviews (including an indirect prompt-injection review). | `readOnlyHint: true`, `untrustedContentHint: true` |
| `book_seats` | Thin wrapper around `BookingStore.selectSeats()` with manual input validation inside `execute`. Supports contiguous seat booking (Beat 3) and adding seats adjacent to unsaved manual picks (Beat 4). | — |
| `confirm_payment` | Opens the app's own **Confirm ticket payment** modal and awaits explicit user confirmation before calling `POST /api/bookings`. | `consequentialHint: true` |

## Testing & Evals (Beat 6)

```bash
# Deterministic WebMCP tool unit tests + DOM seat-map UI tests (Vitest)
npm test

# Agent tool-selection eval suite (offline baseline mode by default)
npm run eval

# Optional: live evaluation against a local Ollama / OpenAI-compatible endpoint
EVAL_LLM_URL=http://127.0.0.1:11434/v1/chat/completions EVAL_LLM_MODEL=qwen2.5:7b npm run eval
```

## Stage Walkthrough

See [`DEMO_BEATS.md`](./DEMO_BEATS.md) for the beat-by-beat live demo runbook, editor tab setup, and Chrome *Model Context Tool Inspector* fallback JSON payloads.
