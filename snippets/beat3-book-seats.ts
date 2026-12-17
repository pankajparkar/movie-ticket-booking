/**
 * Beat 3 Live-Coding Reference Snippets
 *
 * Option A — Angular 22 DI-integrated WebMCP tool (used in src/app/webmcp/book-seats.tool.ts):
 * Ties registration + AbortSignal teardown automatically to Angular's EnvironmentInjector.
 */
import { WebMcpToolDescriptor, inject } from '@angular/core';
import { BookingStore } from '../src/app/services/booking.store';

export const liveBookSeatsTool: WebMcpToolDescriptor = {
  name: 'book_seats',
  description:
    'Hold contiguous seats together on the seat map, or add seats next to the current selection.',
  inputSchema: {
    type: 'object',
    properties: {
      showId: { type: 'string', description: 'Show ID or showtime like "9:00 PM"' },
      count: { type: 'number', description: 'Seats to hold together (1–8)' },
      adjacentToCurrent: {
        type: 'boolean',
        description: 'True to add seats next to seats already picked by hand',
      },
    },
  },
  execute: async (raw: Record<string, unknown>) => {
    const store = inject(BookingStore);
    const adjacentToCurrent = raw['adjacentToCurrent'] === true;
    const count = raw['count'] ?? (adjacentToCurrent ? 1 : undefined);

    if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 8) {
      return { ok: false, error: 'count must be an integer between 1 and 8.' };
    }

    return store.selectSeats({
      showId: typeof raw['showId'] === 'string' ? raw['showId'] : undefined,
      count,
      adjacentToCurrent,
    });
  },
};

/**
 * Option B — Equivalent raw browser Imperative API (matching slide deck callout):
 *
 * const controller = new AbortController();
 * await document.modelContext?.registerTool(
 *   {
 *     name: 'book_seats',
 *     description: 'Hold contiguous seats together on the seat map.',
 *     inputSchema: { ... },
 *     execute: async (input) => { ... },
 *   },
 *   { signal: controller.signal }
 * );
 */
