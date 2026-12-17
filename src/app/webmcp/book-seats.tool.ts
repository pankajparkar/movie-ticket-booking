import { WebMcpToolDescriptor, inject } from '@angular/core';
import { BookingStore } from '../services/booking.store';

export const BOOK_SEATS_SCHEMA = {
  type: 'object',
  properties: {
    showId: {
      type: 'string',
      description:
        'Screening ID (e.g. "interstellar-2100") or movie title/showtime (e.g. "Interstellar", "9:00 PM"). Omit to use the movie currently open on screen.',
    },
    showTime: {
      type: 'string',
      description:
        'Optional upcoming show timing based on current time (e.g. "next", "9:00 PM", "6:00 PM"). Defaults to the selected or nearest upcoming timing.',
    },
    count: {
      type: 'number',
      description:
        'Whole number of seats to hold together (1 to 8). When adjacentToCurrent is true, how many extra seats to add next to the seats already picked in this tab (defaults to 1).',
    },
    adjacentToCurrent: {
      type: 'boolean',
      description:
        'Set true when the user already picked seats by hand on the seat map and asks to add more seats next to them.',
    },
    preferredRow: {
      type: 'string',
      description: 'Optional row letter A through F (rows C and D are prime center).',
    },
    seatIds: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Optional explicit seat IDs such as ["C4", "C5", "C6"] instead of automatic contiguous seat finding.',
    },
  },
} as const;

const SEAT_CODE_PATTERN = /^[A-F](10|[1-9])$/i;
const ROW_PATTERN = /^[A-F]$/i;

export const bookSeatsTool: WebMcpToolDescriptor<typeof BOOK_SEATS_SCHEMA> = {
  name: 'book_seats',
  title: 'Book Seats Together',
  description:
    'Select an upcoming show timing and hold contiguous seats together on the cinema seat map in the user’s open tab, or add adjacent seats next to seats already picked by hand.',
  inputSchema: BOOK_SEATS_SCHEMA,
  execute: async (rawInput) => {
    const store = inject(BookingStore);

    // Beat 3: The browser does NOT validate arguments against inputSchema; validate in execute.
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      return {
        ok: false,
        error: 'Invalid input: expected a JSON object matching book_seats inputSchema.',
      };
    }

    if (rawInput.showId !== undefined && typeof rawInput.showId !== 'string') {
      return { ok: false, error: 'Invalid "showId": expected a string.' };
    }

    if (rawInput.showTime !== undefined && typeof rawInput.showTime !== 'string') {
      return { ok: false, error: 'Invalid "showTime": expected a string.' };
    }

    if (
      rawInput.adjacentToCurrent !== undefined &&
      typeof rawInput.adjacentToCurrent !== 'boolean'
    ) {
      return { ok: false, error: 'Invalid "adjacentToCurrent": expected a boolean.' };
    }

    if (rawInput.preferredRow !== undefined) {
      if (
        typeof rawInput.preferredRow !== 'string' ||
        !ROW_PATTERN.test(rawInput.preferredRow.trim())
      ) {
        return { ok: false, error: 'Invalid "preferredRow": expected a row letter A through F.' };
      }
    }

    if (rawInput.seatIds !== undefined) {
      if (
        !Array.isArray(rawInput.seatIds) ||
        rawInput.seatIds.length === 0 ||
        !rawInput.seatIds.every((id) => typeof id === 'string' && SEAT_CODE_PATTERN.test(id.trim()))
      ) {
        return {
          ok: false,
          error: 'Invalid "seatIds": expected a non-empty array of seat codes like ["C4", "C5"].',
        };
      }
    }

    const hasExplicitSeats = Array.isArray(rawInput.seatIds) && rawInput.seatIds.length > 0;
    const isAdjacentAdd = rawInput.adjacentToCurrent === true;

    if (!hasExplicitSeats && rawInput.count === undefined && !isAdjacentAdd) {
      return {
        ok: false,
        error: 'Provide "count" (integer 1–8), "seatIds", or "adjacentToCurrent: true".',
      };
    }

    if (rawInput.count !== undefined) {
      if (
        typeof rawInput.count !== 'number' ||
        !Number.isInteger(rawInput.count) ||
        rawInput.count < 1 ||
        rawInput.count > 8
      ) {
        return {
          ok: false,
          error: 'Invalid "count": expected an integer between 1 and 8.',
        };
      }
    }

    const result = await store.selectSeats({
      showId: rawInput.showId,
      showTime: rawInput.showTime,
      count: rawInput.count ?? (isAdjacentAdd ? 1 : undefined),
      adjacentToCurrent: isAdjacentAdd,
      preferredRow: rawInput.preferredRow,
      seatIds: rawInput.seatIds,
    });

    store.recordToolCall(
      'book_seats',
      result.ok
        ? `Held ${result.selectedSeats.join(', ')} for ${result.showTitle} (${result.showTime})`
        : `Rejected: ${result.error}`
    );

    return result;
  },
};
