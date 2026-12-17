import { WebMcpToolDescriptor, inject } from '@angular/core';
import { BookingStore } from '../services/booking.store';

export const SEARCH_SHOWS_SCHEMA = {
  type: 'object',
  properties: {
    query: {
      type: 'string',
      description:
        'Optional movie title, format (e.g. "IMAX"), or showtime (e.g. "9 pm", "21:00"). Omit to list all tonight screenings.',
    },
    includeReviews: {
      type: 'boolean',
      description: 'Include audience reviews for each screening (defaults to true).',
    },
  },
} as const;

export const searchShowsTool: WebMcpToolDescriptor<typeof SEARCH_SHOWS_SCHEMA> = {
  name: 'search_shows',
  title: 'Search Tonight Screenings',
  description:
    'Search tonight’s movie screenings, open seat counts, active seat selection in this browser tab, and audience reviews.',
  inputSchema: SEARCH_SHOWS_SCHEMA,
  annotations: {
    readOnlyHint: true,
    untrustedContentHint: true,
  },
  execute: (rawInput) => {
    const store = inject(BookingStore);
    const input = rawInput && typeof rawInput === 'object' ? rawInput : {};

    if (input.query !== undefined && typeof input.query !== 'string') {
      return {
        ok: false,
        error: 'Invalid "query": expected a string.',
      };
    }
    if (input.includeReviews !== undefined && typeof input.includeReviews !== 'boolean') {
      return {
        ok: false,
        error: 'Invalid "includeReviews": expected a boolean.',
      };
    }

    const needle = input.query?.trim().toLowerCase() ?? '';
    const includeReviews = input.includeReviews ?? true;

    const matchingShows = store
      .shows()
      .filter((show) => {
        if (!needle) return true;
        return (
          show.title.toLowerCase().includes(needle) ||
          show.time.toLowerCase().includes(needle) ||
          show.time24.includes(needle) ||
          show.format.toLowerCase().includes(needle) ||
          show.id.toLowerCase().includes(needle)
        );
      })
      .map((show) => ({
        id: show.id,
        title: show.title,
        time: show.time,
        time24: show.time24,
        auditorium: show.auditorium,
        format: show.format,
        pricePerSeat: show.price,
        availableSeats: show.availableSeats,
        reviews: includeReviews ? show.reviews : undefined,
      }));

    store.recordToolCall(
      'search_shows',
      needle
        ? `Matched ${matchingShows.length} show(s) for "${input.query?.trim()}"`
        : `Listed ${matchingShows.length} tonight screenings`
    );

    return {
      ok: true,
      signedInUser: store.user().name,
      activeShowId: store.activeShowId(),
      currentlySelectedSeatsInTab: store.selectedSeatIds(),
      availableConcessions: store.concessions().map((c) => ({
        id: c.id,
        name: c.name,
        price: c.price,
      })),
      shows: matchingShows,
    };
  },
};
