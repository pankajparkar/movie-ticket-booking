import { WebMcpToolDescriptor, inject } from '@angular/core';
import { BookingStore } from '../services/booking.store';

export const SEARCH_SHOWS_SCHEMA = {
  type: 'object',
  properties: {
    query: {
      type: 'string',
      description:
        'Optional movie title, keyword, or showtime (e.g. "Interstellar", "Vikram", "9 pm").',
    },
    language: {
      type: 'string',
      enum: ['All', 'Tamil', 'English', 'Malayalam', 'Hindi'],
      description: 'Filter tonight’s movies by audio language.',
    },
    format: {
      type: 'string',
      enum: ['All', 'IMAX', 'Dolby Atmos', '4K Laser', '3D'],
      description: 'Filter tonight’s movies by projection/sound format.',
    },
    genre: {
      type: 'string',
      enum: ['All', 'Action', 'Sci-Fi', 'Thriller', 'Animation', 'Drama', 'Comedy'],
      description: 'Filter tonight’s movies by genre.',
    },
    timeSlot: {
      type: 'string',
      enum: ['All', 'evening', 'prime', 'late'],
      description:
        'Filter by tonight time window: "evening" (6–8 PM), "prime" (8–10 PM), or "late" (10 PM+).',
    },
    maxPrice: {
      type: 'number',
      description: 'Optional maximum ticket price in ₹ (e.g. 250).',
    },
    syncUiFilters: {
      type: 'boolean',
      description:
        'When true (default), updates the visible movie filter bar on the catalog page to match this search.',
    },
    openShowId: {
      type: 'string',
      description:
        'Optional show ID or title to open directly onto the movie’s Seat Selection step.',
    },
    includeReviews: {
      type: 'boolean',
      description: 'Include audience reviews for each matching screening (defaults to true).',
    },
  },
} as const;

export const searchShowsTool: WebMcpToolDescriptor<typeof SEARCH_SHOWS_SCHEMA> = {
  name: 'search_shows',
  title: 'Search & Filter Tonight Movies',
  description:
    'Search and filter tonight’s 10 movie screenings by title, language, format, genre, showtime window, or price, optionally updating the UI filter bar or opening a movie’s seat map, and returning open seat counts plus audience reviews.',
  inputSchema: SEARCH_SHOWS_SCHEMA,
  annotations: {
    readOnlyHint: true,
    untrustedContentHint: true,
  },
  execute: async (rawInput) => {
    const store = inject(BookingStore);
    const input = rawInput && typeof rawInput === 'object' ? rawInput : {};

    const stringFields = ['query', 'language', 'format', 'genre', 'timeSlot', 'openShowId'] as const;
    for (const field of stringFields) {
      if (input[field] !== undefined && typeof input[field] !== 'string') {
        return { ok: false, error: `Invalid "${field}": expected a string.` };
      }
    }
    if (
      input.maxPrice !== undefined &&
      (typeof input.maxPrice !== 'number' || Number.isNaN(input.maxPrice) || input.maxPrice <= 0)
    ) {
      return { ok: false, error: 'Invalid "maxPrice": expected a positive number.' };
    }
    if (input.syncUiFilters !== undefined && typeof input.syncUiFilters !== 'boolean') {
      return { ok: false, error: 'Invalid "syncUiFilters": expected a boolean.' };
    }
    if (input.includeReviews !== undefined && typeof input.includeReviews !== 'boolean') {
      return { ok: false, error: 'Invalid "includeReviews": expected a boolean.' };
    }

    const criteria = {
      query: input.query,
      language: input.language,
      format: input.format,
      genre: input.genre,
      timeSlot: input.timeSlot,
      maxPrice: input.maxPrice,
    };

    const syncUi = input.syncUiFilters ?? true;
    const hasAnyFilter =
      Boolean(input.query?.trim()) ||
      Boolean(input.language) ||
      Boolean(input.format) ||
      Boolean(input.genre) ||
      Boolean(input.timeSlot) ||
      input.maxPrice !== undefined;

    if (syncUi && hasAnyFilter && !input.openShowId) {
      store.applyFiltersToUi(criteria);
      if (store.viewMode() !== 'movies') {
        store.viewMode.set('movies');
      }
    } else if (syncUi && !hasAnyFilter && !input.openShowId && store.hasActiveFilters()) {
      store.resetFilters();
    }

    if (input.openShowId) {
      const opened = await store.openMovie(input.openShowId);
      if (!opened) {
        return {
          ok: false,
          error: `Could not find a movie matching "${input.openShowId}".`,
        };
      }
    }

    const includeReviews = input.includeReviews ?? true;
    const matchingShows = store.filterShowsList(criteria).map((show) => ({
      id: show.id,
      title: show.title,
      language: show.language,
      genre: show.genre,
      time: show.time,
      time24: show.time24,
      timeSlot: show.timeSlot,
      auditorium: show.auditorium,
      format: show.format,
      pricePerSeat: show.price,
      availableSeats: show.availableSeats,
      reviews: includeReviews ? show.reviews : undefined,
    }));

    const summaryParts = [
      input.language && input.language !== 'All' ? input.language : '',
      input.format && input.format !== 'All' ? input.format : '',
      input.genre && input.genre !== 'All' ? input.genre : '',
      input.timeSlot && input.timeSlot !== 'All' ? input.timeSlot : '',
      input.query?.trim() ? `"${input.query.trim()}"` : '',
      input.maxPrice ? `≤₹${input.maxPrice}` : '',
    ].filter(Boolean);

    store.recordToolCall(
      'search_shows',
      input.openShowId
        ? `Opened ${store.activeShow()?.title} seat map`
        : summaryParts.length > 0
          ? `Filtered (${summaryParts.join(' · ')}) → ${matchingShows.length} movie(s)`
          : `Listed all ${matchingShows.length} tonight movies`
    );

    return {
      ok: true,
      signedInUser: store.user().name,
      currentView: store.viewMode(),
      currentStep: store.viewMode() === 'booking' ? store.bookingStep() : null,
      activeShowId: store.activeShowId(),
      currentlySelectedSeatsInTab: store.selectedSeatIds(),
      activeFilters: store.filters(),
      availableConcessions: store.concessions().map((c) => ({
        id: c.id,
        name: c.name,
        price: c.price,
      })),
      shows: matchingShows,
    };
  },
};
