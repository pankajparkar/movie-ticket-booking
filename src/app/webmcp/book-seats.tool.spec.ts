import { DOCUMENT } from '@angular/common';
import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SelectSeatsResult } from '../models/cinema.models';
import { BookingStore } from '../services/booking.store';
import { bookSeatsTool } from './book-seats.tool';
import { provideCinemaWebMcpTools } from './cinema-webmcp.providers';
import { confirmPaymentTool } from './confirm-payment.tool';
import { searchShowsTool } from './search-shows.tool';

describe('WebMCP Cinema Tools (Beat 6 deterministic tests)', () => {
  let store: BookingStore;
  const options = { signal: new AbortController().signal };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(BookingStore);
    // Simulate afternoon talk clock (2:00 PM) so evening & 9:00 PM shows are upcoming
    store.seedLocalFallbackState(new Date(2026, 10, 22, 14, 0, 0));
  });

  it('filters the 10-movie catalog via search_shows, returns live current-time timings, and syncs Page 1 UI filter chips', async () => {
    const result = (await TestBed.runInInjectionContext(() =>
      searchShowsTool.execute(
        {
          language: 'Tamil',
          format: 'Dolby Atmos',
        },
        options
      )
    )) as {
      ok: boolean;
      currentLocalTime: string;
      signedInUser: string;
      shows: { id: string; title: string; upcomingTimings: { time: string }[] }[];
    };

    expect(result.ok).toBe(true);
    expect(result.currentLocalTime).toBe('2:00 PM');
    expect(result.signedInUser).toBe('Pankaj Parkar');
    expect(result.shows.map((s) => s.title)).toEqual(['Vikram', 'Jailer']);
    expect(result.shows[0].upcomingTimings.length).toBeGreaterThan(0);
    expect(store.filters().language).toBe('Tamil');
    expect(store.filters().format).toBe('Dolby Atmos');
    expect(store.filteredShows().length).toBe(2);
  });

  it('selects the 9:00 PM timing, opens Step 2 (Seat Selection), and holds three contiguous seats (Beat 3)', async () => {
    expect(store.viewMode()).toBe('movies');

    const result = (await TestBed.runInInjectionContext(() =>
      bookSeatsTool.execute(
        {
          showId: 'interstellar-2100',
          count: 3,
        },
        options
      )
    )) as SelectSeatsResult;

    expect(result.ok).toBe(true);
    expect(result.showId).toBe('interstellar-2100');
    expect(result.showTime).toBe('9:00 PM');
    expect(result.selectedSeats).toEqual(['C4', 'C5', 'C6']);
    expect(result.ticketsTotal).toBe(1050);
    expect(store.viewMode()).toBe('booking');
    expect(store.bookingStep()).toBe('seats');
    expect(store.selectedSeatIds()).toEqual(['C4', 'C5', 'C6']);
  });

  it('validates raw arguments inside execute because the browser does not enforce inputSchema (Beat 3)', async () => {
    const zeroCount = (await TestBed.runInInjectionContext(() =>
      bookSeatsTool.execute({ count: 0 }, options)
    )) as { ok: boolean; error?: string };

    expect(zeroCount.ok).toBe(false);
    expect(zeroCount.error).toContain('between 1 and 8');

    const wrongType = (await TestBed.runInInjectionContext(() =>
      bookSeatsTool.execute({ count: 'three' as unknown as number }, options)
    )) as { ok: boolean; error?: string };

    expect(wrongType.ok).toBe(false);
    expect(store.selectedSeatIds()).toEqual([]);
  });

  it('reads unsaved manual picks in the open tab and adds an adjacent seat under Pankaj Parkar (Beat 4)', async () => {
    await store.openMovie('interstellar-2100', '9:00 PM');
    store.toggleSeat('D4');
    store.toggleSeat('D5');
    expect(store.selectedSeatIds()).toEqual(['D4', 'D5']);

    const result = (await TestBed.runInInjectionContext(() =>
      bookSeatsTool.execute(
        {
          adjacentToCurrent: true,
          count: 1,
        },
        options
      )
    )) as SelectSeatsResult;

    expect(result.ok).toBe(true);
    expect(result.newlyAddedSeats).toEqual(['D6']);
    expect(result.selectedSeats).toEqual(['D4', 'D5', 'D6']);
    expect(result.user).toBe('Pankaj Parkar');
  });

  it('declares Beat 5 security annotations, advances to Step 4 (Payment), and awaits user confirmation', async () => {
    expect(searchShowsTool.annotations).toEqual({
      readOnlyHint: true,
      untrustedContentHint: true,
    });
    expect(confirmPaymentTool.annotations).toEqual({
      consequentialHint: true,
    });

    await store.selectSeats({ showId: 'interstellar-2100', showTime: '9:00 PM', count: 3 });

    const pendingConfirmation = TestBed.runInInjectionContext(() =>
      confirmPaymentTool.execute({}, options)
    );

    // Transitions to Step 4 (Payment) and blocks payment until the user confirms
    expect(store.bookingStep()).toBe('payment');
    expect(store.paymentModalOpen()).toBe(true);
    expect(store.lastBooking()).toBeNull();

    await store.confirmPaymentInModal();
    const outcome = (await pendingConfirmation) as {
      ok: boolean;
      confirmed: boolean;
      booking: { seatIds: string[]; totalAmount: number; bookedBy: string } | null;
    };

    expect(outcome.ok).toBe(true);
    expect(outcome.confirmed).toBe(true);
    expect(outcome.booking?.seatIds).toEqual(['C4', 'C5', 'C6']);
    expect(outcome.booking?.totalAmount).toBe(1050);
    expect(outcome.booking?.bookedBy).toBe('Pankaj Parkar');
  });

  it('registers all 3 tools on document.modelContext and aborts signals when Angular injector destroys', () => {
    const doc = TestBed.inject(DOCUMENT);
    const registrations: { name: string; signal?: AbortSignal }[] = [];

    const mockModelContext = {
      registerTool: async (tool: { name: string }, regOptions?: { signal?: AbortSignal }) => {
        registrations.push({ name: tool.name, signal: regOptions?.signal });
      },
    };

    Object.defineProperty(doc, 'modelContext', {
      value: mockModelContext,
      configurable: true,
    });

    try {
      const parentInjector = TestBed.inject(EnvironmentInjector);
      const childInjector = createEnvironmentInjector([provideCinemaWebMcpTools()], parentInjector);

      expect(registrations.map((r) => r.name)).toEqual([
        'search_shows',
        'book_seats',
        'confirm_payment',
      ]);
      expect(registrations.every((r) => r.signal?.aborted === false)).toBe(true);

      childInjector.destroy();
      expect(registrations.every((r) => r.signal?.aborted === true)).toBe(true);
    } finally {
      Reflect.deleteProperty(doc, 'modelContext');
    }
  });
});
