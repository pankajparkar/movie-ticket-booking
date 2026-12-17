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
      description: 'Filter movies by audio language.',
    },
    format: {
      type: 'string',
      enum: ['All', 'IMAX', 'Dolby Atmos', '4K Laser', '3D'],
      description: 'Filter movies by projection/sound format.',
    },
    genre: {
      type: 'string',
      enum: ['All', 'Action', 'Sci-Fi', 'Thriller', 'Animation', 'Drama', 'Comedy'],
      description: 'Filter movies by category/genre.',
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
        'Optional show ID or title to open directly (opens Step 1: Show Timing, or Step 2: Seat Selection when showTime is also provided).',
    },
    showTime: {
      type: 'string',
      description:
        'Optional upcoming show timing to select when opening a movie (e.g. "next", "9:00 PM").',
    },
    includeReviews: {
      type: 'boolean',
      description: 'Include audience reviews for each matching screening (defaults to true).',
    },
  },
} as const;

export const searchShowsTool: WebMcpToolDescriptor<typeof SEARCH_SHOWS_SCHEMA> = {
  name: 'search_shows',
  title: 'Search & Filter Movies and Live Show Timings',
  description:
    'Search and filter the 10-movie lineup by title, category/genre, language, format, or price, returning live upcoming show timings based on current clock time, open seat counts, and audience reviews.',
  inputSchema: SEARCH_SHOWS_SCHEMA,
  annotations: {
    readOnlyHint: true,
    untrustedContentHint: true,
  },
  execute: async (rawInput) => {
    const store = inject(BookingStore);
    const input = rawInput && typeof rawInput === 'object' ? rawInput : {};

    const stringFields = [
      'query',
      'language',
      'format',
      'genre',
      'timeSlot',
      'openShowId',
      'showTime',
    ] as const;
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
      const opened = await store.openMovie(input.openShowId, input.showTime);
      if (!opened) {
        return {
          ok: false,
          error: `Could not find a movie matching "${input.openShowId}".`,
        };
      }
    }

    const includeReviews = input.includeReviews ?? true;
    const matchingShows = store.filterShowsList(criteria).map((show) => {
      const timings = store
        .getTimingsForShow(show)
        .filter((t) => t.status !== 'past')
        .map((t) => ({
          id: t.id,
          time: t.time,
          time24: t.time24,
          status: t.status,
          badge: t.relativeBadge,
          price: t.price,
          availableSeats: t.availableSeats,
        }));

      return {
        id: show.id,
        title: show.title,
        language: show.language,
        genre: show.genre,
        primeTime: show.time,
        upcomingTimings: timings,
        auditorium: show.auditorium,
        format: show.format,
        pricePerSeat: show.price,
        availableSeats: show.availableSeats,
        reviews: includeReviews ? show.reviews : undefined,
      };
    });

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
        ? `Opened ${store.activeShow()?.title} (${store.bookingStep()})`
        : summaryParts.length > 0
          ? `Filtered (${summaryParts.join(' · ')}) → ${matchingShows.length} movie(s)`
          : `Listed all ${matchingShows.length} movies + upcoming timings`
    );

    return {
      ok: true,
      currentLocalTime: store.currentClockLabel(),
      signedInUser: store.user().name,
      currentView: store.viewMode(),
      currentStep: store.viewMode() === 'booking' ? store.bookingStep() : null,
      activeShowId: store.activeShowId(),
      selectedShowTime: store.effectiveShowTime(),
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
