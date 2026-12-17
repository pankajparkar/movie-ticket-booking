import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AgentToolCallEntry,
  AppViewMode,
  BookingStep,
  ConcessionItem,
  ConfirmedBooking,
  MovieFilters,
  PaymentConfirmationOutcome,
  SeatCell,
  SelectSeatsRequest,
  SelectSeatsResult,
  SelectedConcessionLine,
  SessionUser,
  ShowSeatsPayload,
  ShowSummary,
} from '../models/cinema.models';
import {
  AUDITORIUM_ROWS,
  FALLBACK_CONCESSIONS,
  FALLBACK_SESSION_USER,
  SEED_SHOWS,
  buildFallbackSeats,
  buildFallbackShows,
} from './fallback-cinema.data';

const PRIME_ROW_ORDER = ['C', 'D', 'B', 'E', 'A', 'F'];

export const DEFAULT_MOVIE_FILTERS: MovieFilters = {
  query: '',
  language: 'All',
  format: 'All',
  genre: 'All',
  timeSlot: 'All',
};

export const LANGUAGE_OPTIONS = ['All', 'Tamil', 'English', 'Malayalam', 'Hindi'] as const;
export const FORMAT_OPTIONS = ['All', 'IMAX', 'Dolby Atmos', '4K Laser', '3D'] as const;
export const GENRE_OPTIONS = [
  'All',
  'Action',
  'Sci-Fi',
  'Thriller',
  'Animation',
  'Drama',
  'Comedy',
] as const;
export const TIME_SLOT_OPTIONS = [
  { id: 'All', label: 'All Tonight' },
  { id: 'evening', label: 'Evening (6–8 PM)' },
  { id: 'prime', label: 'Prime (8–10 PM)' },
  { id: 'late', label: 'Late (10 PM+)' },
] as const;

function inferTimeSlot(time24?: string, explicitSlot?: string): 'evening' | 'prime' | 'late' {
  if (explicitSlot === 'evening' || explicitSlot === 'prime' || explicitSlot === 'late') {
    return explicitSlot;
  }
  const hour = Number((time24 ?? '21:00').split(':')[0]);
  if (hour < 20) return 'evening';
  if (hour < 22) return 'prime';
  return 'late';
}

function matchesTokenizedField(rawField: string | undefined, targetLower: string): boolean {
  if (!rawField) return false;
  const fieldLower = rawField.trim().toLowerCase();
  if (fieldLower === targetLower) return true;
  const tokens = fieldLower.split(/[·,/|]/).map((part) => part.trim());
  return tokens.includes(targetLower);
}

function sortSeatIds(ids: string[]): string[] {
  return [...ids].sort((a, b) => {
    const rowDiff = a.charCodeAt(0) - b.charCodeAt(0);
    if (rowDiff !== 0) return rowDiff;
    return Number(a.slice(1)) - Number(b.slice(1));
  });
}

function sectionForColumn(col: number): number {
  if (col <= 2) return 0;
  if (col <= 7) return 1;
  return 2;
}

@Injectable({ providedIn: 'root' })
export class BookingStore {
  private readonly http = inject(HttpClient, { optional: true });

  private fallbackOccupied = this.createSeedOccupiedMap();
  private fallbackBookingSeq = 8410;
  private toolCallSeq = 0;
  private pendingPaymentResolver: ((outcome: PaymentConfirmationOutcome) => void) | null = null;

  readonly loading = signal<boolean>(false);
  readonly usingMockServer = signal<boolean>(false);
  readonly user = signal<SessionUser>(FALLBACK_SESSION_USER);
  readonly shows = signal<ShowSummary[]>(buildFallbackShows(this.fallbackOccupied));

  // Page 1 ('movies' catalog with filters) -> Page 2 ('booking' with 2 steps: 'seats' -> 'payment')
  readonly viewMode = signal<AppViewMode>('movies');
  readonly bookingStep = signal<BookingStep>('seats');
  readonly filters = signal<MovieFilters>({ ...DEFAULT_MOVIE_FILTERS });
  readonly maxPriceFilter = signal<number | null>(null);

  readonly activeShowId = signal<string>('interstellar-2100');
  readonly rows = signal<string[]>(AUDITORIUM_ROWS);
  readonly seats = signal<SeatCell[]>(
    buildFallbackSeats(this.fallbackOccupied.get('interstellar-2100') ?? new Set())
  );
  readonly selectedSeatIds = signal<string[]>([]);
  readonly concessions = signal<ConcessionItem[]>(FALLBACK_CONCESSIONS);
  readonly concessionQuantities = signal<Record<string, number>>({});

  readonly paymentModalOpen = signal<boolean>(false);
  readonly paymentSubmitting = signal<boolean>(false);
  readonly lastBooking = signal<ConfirmedBooking | null>(null);
  readonly statusMessage = signal<{ kind: 'info' | 'error' | 'success'; text: string } | null>(
    null
  );
  readonly recentToolCalls = signal<AgentToolCallEntry[]>([]);

  readonly activeShow = computed<ShowSummary | null>(
    () => this.shows().find((s) => s.id === this.activeShowId()) ?? this.shows()[0] ?? null
  );

  readonly hasActiveFilters = computed(() => {
    const f = this.filters();
    return (
      f.query.trim().length > 0 ||
      f.language !== 'All' ||
      f.format !== 'All' ||
      f.genre !== 'All' ||
      f.timeSlot !== 'All' ||
      this.maxPriceFilter() !== null
    );
  });

  readonly filteredShows = computed<ShowSummary[]>(() => {
    const f = this.filters();
    const maxPrice = this.maxPriceFilter();
    return this.filterShowsList({
      query: f.query,
      language: f.language,
      format: f.format,
      genre: f.genre,
      timeSlot: f.timeSlot,
      maxPrice: maxPrice ?? undefined,
    });
  });

  readonly seatsByRow = computed(() => {
    const map = new Map<string, SeatCell[]>();
    for (const row of this.rows()) {
      map.set(row, []);
    }
    for (const seat of this.seats()) {
      const group = map.get(seat.row);
      if (group) {
        group.push(seat);
      }
    }
    return this.rows().map((row) => ({
      row,
      seats: map.get(row) ?? [],
    }));
  });

  readonly selectedSeatSet = computed(() => new Set(this.selectedSeatIds()));

  readonly selectedConcessions = computed<SelectedConcessionLine[]>(() => {
    const quantities = this.concessionQuantities();
    const lines: SelectedConcessionLine[] = [];
    for (const item of this.concessions()) {
      const qty = quantities[item.id] ?? 0;
      if (qty > 0) {
        lines.push({
          item,
          quantity: qty,
          lineTotal: item.price * qty,
        });
      }
    }
    return lines;
  });

  readonly ticketsSubtotal = computed(
    () => this.selectedSeatIds().length * (this.activeShow()?.price ?? 0)
  );

  readonly concessionsSubtotal = computed(() =>
    this.selectedConcessions().reduce((sum, line) => sum + line.lineTotal, 0)
  );

  readonly grandTotal = computed(() => this.ticketsSubtotal() + this.concessionsSubtotal());

  private createSeedOccupiedMap(): Map<string, Set<string>> {
    const map = new Map<string, Set<string>>();
    for (const show of SEED_SHOWS) {
      map.set(show.id, new Set(show.initialOccupied));
    }
    return map;
  }

  async initialize(): Promise<void> {
    if (!this.http) {
      this.usingMockServer.set(false);
      return;
    }

    this.loading.set(true);
    try {
      const [sessionRes, showsRes, concessionsRes] = await Promise.all([
        firstValueFrom(this.http.get<{ authenticated: boolean; user: SessionUser }>('/api/session')),
        firstValueFrom(this.http.get<{ shows: ShowSummary[] }>('/api/shows')),
        firstValueFrom(this.http.get<{ concessions: ConcessionItem[] }>('/api/concessions')),
      ]);

      this.usingMockServer.set(true);
      this.user.set(sessionRes.user);
      const mergedShows = this.normalizeAndMergeShows(showsRes.shows);
      this.shows.set(mergedShows);
      this.concessions.set(
        concessionsRes.concessions.map((item, idx) => ({
          ...FALLBACK_CONCESSIONS[idx],
          ...item,
          imageUrl: item.imageUrl || FALLBACK_CONCESSIONS[idx]?.imageUrl || '/posters/snack-popcorn.jpg',
        }))
      );

      const initialShowId = mergedShows[0]?.id ?? 'interstellar-2100';
      await this.loadSeatsForShow(initialShowId);
    } catch {
      this.usingMockServer.set(false);
      this.seedLocalFallbackState();
    } finally {
      this.loading.set(false);
    }
  }

  private normalizeAndMergeShows(apiShows: ShowSummary[]): ShowSummary[] {
    const canonical = buildFallbackShows(this.fallbackOccupied);
    const apiById = new Map(apiShows.map((s) => [s.id, s]));

    return canonical.map((seedShow) => {
      const fromApi = apiById.get(seedShow.id);
      if (!fromApi) {
        return seedShow;
      }
      return {
        ...seedShow,
        ...fromApi,
        // Always prefer canonical clean filter category/language/poster/timeSlot if running against an older un-restarted mock API
        genre: seedShow.genre,
        language: seedShow.language,
        posterUrl: seedShow.posterUrl,
        timeSlot: inferTimeSlot(fromApi.time24 ?? seedShow.time24, fromApi.timeSlot ?? seedShow.timeSlot),
      };
    });
  }

  seedLocalFallbackState(): void {
    this.usingMockServer.set(false);
    this.fallbackOccupied = this.createSeedOccupiedMap();
    this.user.set(FALLBACK_SESSION_USER);
    this.shows.set(buildFallbackShows(this.fallbackOccupied));
    this.concessions.set(FALLBACK_CONCESSIONS);
    this.viewMode.set('movies');
    this.bookingStep.set('seats');
    this.filters.set({ ...DEFAULT_MOVIE_FILTERS });
    this.maxPriceFilter.set(null);
    this.activeShowId.set('interstellar-2100');
    this.seats.set(
      buildFallbackSeats(this.fallbackOccupied.get('interstellar-2100') ?? new Set())
    );
    this.selectedSeatIds.set([]);
    this.concessionQuantities.set({});
    this.lastBooking.set(null);
    this.paymentModalOpen.set(false);
    this.statusMessage.set(null);
  }

  updateFilter<K extends keyof MovieFilters>(key: K, value: MovieFilters[K]): void {
    this.filters.update((prev) => ({ ...prev, [key]: value }));
  }

  setMaxPriceFilter(maxPrice: number | null): void {
    this.maxPriceFilter.set(maxPrice);
  }

  resetFilters(): void {
    this.filters.set({ ...DEFAULT_MOVIE_FILTERS });
    this.maxPriceFilter.set(null);
  }

  filterShowsList(criteria: {
    query?: string;
    language?: string;
    format?: string;
    genre?: string;
    timeSlot?: string;
    maxPrice?: number;
  }): ShowSummary[] {
    const needle = criteria.query?.trim().toLowerCase() ?? '';
    const normNeedle = needle.replace(/\s+/g, '');
    const lang = criteria.language?.trim().toLowerCase() ?? '';
    const fmt = criteria.format?.trim().toLowerCase() ?? '';
    const gen = criteria.genre?.trim().toLowerCase() ?? '';
    const slot = criteria.timeSlot?.trim().toLowerCase() ?? '';
    const maxPrice = criteria.maxPrice;

    return this.shows().filter((show) => {
      if (needle) {
        const compactTime = show.time.toLowerCase().replace(/\s+/g, '');
        const hourOnly = show.time.split(':')[0]?.toLowerCase() ?? '';
        const period = show.time.toLowerCase().includes('pm') ? 'pm' : 'am';
        const matchesQuery =
          show.title.toLowerCase().includes(needle) ||
          show.subtitle.toLowerCase().includes(needle) ||
          show.time.toLowerCase().includes(needle) ||
          show.time24.includes(needle) ||
          compactTime.includes(normNeedle) ||
          `${hourOnly}${period}` === normNeedle ||
          `${hourOnly}:00${period}` === normNeedle ||
          show.format.toLowerCase().includes(needle) ||
          show.language.toLowerCase().includes(needle) ||
          show.genre.toLowerCase().includes(needle) ||
          show.id.toLowerCase().includes(needle);
        if (!matchesQuery) return false;
      }

      if (lang && lang !== 'all' && !matchesTokenizedField(show.language, lang)) {
        return false;
      }
      if (fmt && fmt !== 'all' && (show.format ?? '').trim().toLowerCase() !== fmt) {
        return false;
      }
      if (gen && gen !== 'all' && !matchesTokenizedField(show.genre, gen)) {
        return false;
      }
      const effectiveSlot = inferTimeSlot(show.time24, show.timeSlot);
      if (slot && slot !== 'all' && effectiveSlot !== slot) {
        return false;
      }
      if (typeof maxPrice === 'number' && maxPrice > 0 && show.price > maxPrice) {
        return false;
      }

      return true;
    });
  }

  applyFiltersToUi(criteria: {
    query?: string;
    language?: string;
    format?: string;
    genre?: string;
    timeSlot?: string;
    maxPrice?: number;
  }): void {
    const matchOption = (options: readonly string[], raw?: string): string => {
      if (!raw || !raw.trim()) return 'All';
      const lower = raw.trim().toLowerCase();
      return options.find((opt) => opt.toLowerCase() === lower) ?? 'All';
    };

    const slotLower = criteria.timeSlot?.trim().toLowerCase();
    const matchedSlot =
      TIME_SLOT_OPTIONS.find((opt) => opt.id.toLowerCase() === slotLower)?.id ?? 'All';

    this.filters.set({
      query: criteria.query?.trim() ?? '',
      language: matchOption(LANGUAGE_OPTIONS, criteria.language),
      format: matchOption(FORMAT_OPTIONS, criteria.format),
      genre: matchOption(GENRE_OPTIONS, criteria.genre),
      timeSlot: matchedSlot,
    });
    this.maxPriceFilter.set(
      typeof criteria.maxPrice === 'number' && criteria.maxPrice > 0 ? criteria.maxPrice : null
    );
  }

  /**
   * Opens a selected movie into Page 2 -> Step 1 (Seat Selection).
   */
  async openMovie(showId: string): Promise<boolean> {
    const ok = await this.selectShow(showId);
    if (!ok) return false;
    this.viewMode.set('booking');
    this.bookingStep.set('seats');
    return true;
  }

  backToMovies(): void {
    this.cancelPaymentModal();
    this.viewMode.set('movies');
    this.bookingStep.set('seats');
    this.statusMessage.set(null);
  }

  goToSeatsStep(): void {
    this.cancelPaymentModal();
    this.viewMode.set('booking');
    this.bookingStep.set('seats');
  }

  goToPaymentStep(): void {
    if (this.selectedSeatIds().length === 0) {
      this.statusMessage.set({
        kind: 'error',
        text: 'Pick at least one seat on the map before moving to payment.',
      });
      return;
    }
    this.statusMessage.set(null);
    this.viewMode.set('booking');
    this.bookingStep.set('payment');
  }

  async selectShow(showId: string): Promise<boolean> {
    const resolved = this.resolveShow(showId);
    if (!resolved) {
      return false;
    }
    if (resolved.id !== this.activeShowId()) {
      this.selectedSeatIds.set([]);
      this.concessionQuantities.set({});
      this.lastBooking.set(null);
      this.statusMessage.set(null);
    }
    await this.loadSeatsForShow(resolved.id);
    return true;
  }

  private async loadSeatsForShow(showId: string): Promise<void> {
    this.activeShowId.set(showId);
    if (this.http && this.usingMockServer()) {
      try {
        const payload = await firstValueFrom(
          this.http.get<ShowSeatsPayload>(`/api/shows/${encodeURIComponent(showId)}/seats`)
        );
        this.rows.set(payload.rows);
        this.seats.set(payload.seats);
        this.shows.update((list) =>
          list.map((s) =>
            s.id === payload.show.id
              ? {
                  ...s,
                  availableSeats: payload.show.availableSeats,
                  totalSeats: payload.show.totalSeats,
                }
              : s
          )
        );
        return;
      } catch {
        // Fall back to in-memory seat map for newly added shows if mock server wasn't restarted yet
      }
    }

    const occupied = this.fallbackOccupied.get(showId) ?? new Set();
    this.seats.set(buildFallbackSeats(occupied));
  }

  resolveShow(queryOrId?: string): ShowSummary | null {
    const list = this.shows();
    if (!queryOrId || !queryOrId.trim()) {
      return this.activeShow();
    }
    const needle = queryOrId.trim().toLowerCase();
    const normalizedNeedle = needle.replace(/\s+/g, '');

    const exact = list.find((s) => s.id.toLowerCase() === needle);
    if (exact) return exact;

    return (
      list.find((s) => {
        const compactTime = s.time.toLowerCase().replace(/\s+/g, '');
        const hourOnly = s.time.split(':')[0]?.toLowerCase() ?? '';
        const period = s.time.toLowerCase().includes('pm') ? 'pm' : 'am';
        return (
          s.title.toLowerCase().includes(needle) ||
          s.time.toLowerCase().includes(needle) ||
          s.time24.includes(needle) ||
          compactTime.includes(normalizedNeedle) ||
          `${hourOnly}${period}` === normalizedNeedle ||
          `${hourOnly}:00${period}` === normalizedNeedle
        );
      }) ?? null
    );
  }

  toggleSeat(seatId: string): void {
    const seat = this.seats().find((s) => s.id === seatId);
    if (!seat || seat.status !== 'available') {
      return;
    }

    this.lastBooking.set(null);
    this.statusMessage.set(null);

    this.selectedSeatIds.update((current) => {
      if (current.includes(seatId)) {
        return current.filter((id) => id !== seatId);
      }
      if (current.length >= 8) {
        this.statusMessage.set({
          kind: 'error',
          text: 'Maximum 8 seats can be booked in one order.',
        });
        return current;
      }
      return sortSeatIds([...current, seatId]);
    });
  }

  clearSelectedSeats(): void {
    this.selectedSeatIds.set([]);
    this.statusMessage.set(null);
  }

  toggleConcession(concessionId: string): void {
    this.concessionQuantities.update((prev) => {
      const nextQty = (prev[concessionId] ?? 0) > 0 ? 0 : 1;
      return { ...prev, [concessionId]: nextQty };
    });
  }

  setConcessionQuantity(concessionId: string, quantity: number): void {
    const clamped = Math.max(0, Math.min(6, Math.trunc(quantity)));
    this.concessionQuantities.update((prev) => ({
      ...prev,
      [concessionId]: clamped,
    }));
  }

  /**
   * Existing domain logic for seat selection.
   * Opens the selected movie to Step 1 (Seat Selection) and holds seats on the map.
   * Beat 3 wraps this method in a WebMCP `book_seats` tool with zero new seat-finding code.
   * Beat 4 uses `adjacentToCurrent: true` to read unsaved manual picks in the open tab.
   */
  async selectSeats(request: SelectSeatsRequest): Promise<SelectSeatsResult> {
    const targetShow = this.resolveShow(request.showId);
    if (!targetShow) {
      return {
        ok: false,
        error: `No tonight screening matched "${request.showId}".`,
        showId: this.activeShowId(),
        showTitle: this.activeShow()?.title ?? '',
        showTime: this.activeShow()?.time ?? '',
        selectedSeats: this.selectedSeatIds(),
        newlyAddedSeats: [],
        ticketsTotal: this.ticketsSubtotal(),
        user: this.user().name,
      };
    }

    const switchingShows = targetShow.id !== this.activeShowId();
    if (switchingShows) {
      await this.selectShow(targetShow.id);
    }

    const previousSelection = switchingShows ? [] : this.selectedSeatIds();
    const seatLookup = new Map(this.seats().map((s) => [s.id, s]));

    // Mode 1: Explicit seat IDs (e.g. ["C4", "C5", "C6"])
    if (request.seatIds && request.seatIds.length > 0) {
      const normalized = sortSeatIds(
        [...new Set(request.seatIds.map((id) => id.trim().toUpperCase()))]
      );
      if (normalized.length > 8) {
        return this.failSelection(
          targetShow,
          'Cannot select more than 8 seats in a single booking.'
        );
      }

      for (const id of normalized) {
        const cell = seatLookup.get(id);
        if (!cell) {
          return this.failSelection(
            targetShow,
            `Seat ${id} does not exist in ${targetShow.auditorium}.`
          );
        }
        if (cell.status !== 'available') {
          return this.failSelection(targetShow, `Seat ${id} is already taken.`);
        }
      }

      const added = normalized.filter((id) => !previousSelection.includes(id));
      this.applySelectedSeats(normalized, targetShow);
      return this.buildSuccessResult(targetShow, normalized, added);
    }

    const count = request.count ?? 1;
    if (!Number.isInteger(count) || count < 1 || count > 8) {
      return this.failSelection(targetShow, 'Seat count must be a whole number between 1 and 8.');
    }

    // Mode 2: Beat 4 — add seat(s) immediately next to the user's unsaved manual selection in this tab
    if (request.adjacentToCurrent) {
      if (previousSelection.length === 0) {
        return this.failSelection(
          targetShow,
          'No seats are currently selected in this tab. Pick seats first or omit adjacentToCurrent.'
        );
      }
      if (previousSelection.length + count > 8) {
        return this.failSelection(targetShow, 'Total selected seats cannot exceed 8.');
      }

      const adjacentAdded = this.findSeatsAdjacentToSelection(previousSelection, count);
      if (!adjacentAdded) {
        return this.failSelection(
          targetShow,
          `Could not find ${count} open seat(s) directly next to ${previousSelection.join(', ')}.`
        );
      }

      const combined = sortSeatIds([...previousSelection, ...adjacentAdded]);
      this.applySelectedSeats(combined, targetShow);
      return this.buildSuccessResult(targetShow, combined, adjacentAdded);
    }

    // Mode 3: Beat 3 — find `count` contiguous seats together in the best row
    const preferredRow = request.preferredRow?.trim().toUpperCase();
    const contiguous = this.findBestContiguousSeats(count, preferredRow);
    if (!contiguous) {
      return this.failSelection(
        targetShow,
        `No block of ${count} seats together is available for ${targetShow.title} (${targetShow.time}).`
      );
    }

    this.applySelectedSeats(contiguous, targetShow);
    return this.buildSuccessResult(targetShow, contiguous, contiguous);
  }

  private applySelectedSeats(seatIds: string[], show: ShowSummary): void {
    this.lastBooking.set(null);
    this.viewMode.set('booking');
    this.bookingStep.set('seats');
    this.selectedSeatIds.set(seatIds);
    this.statusMessage.set({
      kind: 'info',
      text: `Held ${seatIds.join(', ')} for ${show.title} · ${show.time}`,
    });
  }

  private buildSuccessResult(
    show: ShowSummary,
    selectedSeats: string[],
    newlyAddedSeats: string[]
  ): SelectSeatsResult {
    return {
      ok: true,
      showId: show.id,
      showTitle: show.title,
      showTime: show.time,
      selectedSeats,
      newlyAddedSeats,
      ticketsTotal: selectedSeats.length * show.price,
      user: this.user().name,
    };
  }

  private failSelection(show: ShowSummary, error: string): SelectSeatsResult {
    this.statusMessage.set({ kind: 'error', text: error });
    return {
      ok: false,
      error,
      showId: show.id,
      showTitle: show.title,
      showTime: show.time,
      selectedSeats: this.selectedSeatIds(),
      newlyAddedSeats: [],
      ticketsTotal: this.ticketsSubtotal(),
      user: this.user().name,
    };
  }

  private findBestContiguousSeats(count: number, preferredRow?: string): string[] | null {
    const rowOrder = preferredRow
      ? [preferredRow, ...PRIME_ROW_ORDER.filter((r) => r !== preferredRow)]
      : PRIME_ROW_ORDER;

    const byRow = new Map<string, SeatCell[]>();
    for (const group of this.seatsByRow()) {
      byRow.set(group.row, group.seats);
    }

    const withoutAisle = this.searchRowBlocks(rowOrder, byRow, count, false);
    if (withoutAisle) return withoutAisle;

    return this.searchRowBlocks(rowOrder, byRow, count, true);
  }

  private searchRowBlocks(
    rowOrder: string[],
    byRow: Map<string, SeatCell[]>,
    count: number,
    allowAisleCrossing: boolean
  ): string[] | null {
    for (const row of rowOrder) {
      const rowSeats = byRow.get(row);
      if (!rowSeats || rowSeats.length < count) continue;

      let bestBlock: SeatCell[] | null = null;
      let bestDistanceFromCenter = Number.POSITIVE_INFINITY;

      for (let start = 0; start <= rowSeats.length - count; start++) {
        const candidate = rowSeats.slice(start, start + count);
        const allOpen = candidate.every((s) => s.status === 'available');
        if (!allOpen) continue;

        const crossesAisle = candidate.slice(0, -1).some((s) => s.aisleAfter);
        if (!allowAisleCrossing && crossesAisle) continue;

        const avgCol = (candidate[0].number + candidate[candidate.length - 1].number) / 2;
        const distance = Math.abs(avgCol - 5.2);
        if (distance < bestDistanceFromCenter) {
          bestDistanceFromCenter = distance;
          bestBlock = candidate;
        }
      }

      if (bestBlock) {
        return bestBlock.map((s) => s.id);
      }
    }
    return null;
  }

  private findSeatsAdjacentToSelection(currentIds: string[], count: number): string[] | null {
    const byRow = new Map<string, SeatCell[]>();
    for (const group of this.seatsByRow()) {
      byRow.set(group.row, group.seats);
    }

    const rowsRepresented = new Map<string, number[]>();
    for (const id of currentIds) {
      const row = id[0];
      const col = Number(id.slice(1));
      const list = rowsRepresented.get(row) ?? [];
      list.push(col);
      rowsRepresented.set(row, list);
    }

    const sortedRows = [...rowsRepresented.entries()].sort((a, b) => b[1].length - a[1].length);

    for (const [row, existingCols] of sortedRows) {
      const rowSeats = byRow.get(row);
      if (!rowSeats) continue;

      const seatByCol = new Map(rowSeats.map((s) => [s.number, s]));
      const chosenCols = new Set(existingCols);
      const addedIds: string[] = [];

      while (addedIds.length < count) {
        const colsArray = [...chosenCols].sort((a, b) => a - b);
        const minCol = colsArray[0];
        const maxCol = colsArray[colsArray.length - 1];

        const candidates: { seat: SeatCell; sameSection: boolean; centerDistance: number }[] = [];

        const rightNeighbor = seatByCol.get(maxCol + 1);
        if (
          rightNeighbor &&
          rightNeighbor.status === 'available' &&
          !chosenCols.has(rightNeighbor.number)
        ) {
          candidates.push({
            seat: rightNeighbor,
            sameSection: sectionForColumn(rightNeighbor.number) === sectionForColumn(maxCol),
            centerDistance: Math.abs(rightNeighbor.number - 5.5),
          });
        }

        const leftNeighbor = seatByCol.get(minCol - 1);
        if (
          leftNeighbor &&
          leftNeighbor.status === 'available' &&
          !chosenCols.has(leftNeighbor.number)
        ) {
          candidates.push({
            seat: leftNeighbor,
            sameSection: sectionForColumn(leftNeighbor.number) === sectionForColumn(minCol),
            centerDistance: Math.abs(leftNeighbor.number - 5.5),
          });
        }

        if (candidates.length === 0) {
          break;
        }

        candidates.sort((a, b) => {
          if (a.sameSection !== b.sameSection) return a.sameSection ? -1 : 1;
          return a.centerDistance - b.centerDistance;
        });

        const picked = candidates[0].seat;
        chosenCols.add(picked.number);
        addedIds.push(picked.id);
      }

      if (addedIds.length === count) {
        return sortSeatIds(addedIds);
      }
    }

    return null;
  }

  /**
   * Transitions to Step 2 (Payment) and awaits explicit user confirmation on the payment step/dialog.
   * Beat 5: "You signal, the browser confirms. And your own confirm step at payment stays exactly where it is."
   */
  requestPaymentConfirmation(): Promise<PaymentConfirmationOutcome> {
    const show = this.activeShow();
    const seats = this.selectedSeatIds();

    if (!show || seats.length === 0) {
      return Promise.resolve({
        confirmed: false,
        message: 'Select at least one seat before proceeding to payment.',
      });
    }

    if (this.pendingPaymentResolver) {
      this.pendingPaymentResolver({
        confirmed: false,
        message: 'Superseded by a newer payment confirmation request.',
      });
      this.pendingPaymentResolver = null;
    }

    this.viewMode.set('booking');
    this.bookingStep.set('payment');
    this.paymentModalOpen.set(true);
    return new Promise<PaymentConfirmationOutcome>((resolve) => {
      this.pendingPaymentResolver = resolve;
    });
  }

  openPaymentModalFromUi(): void {
    this.goToPaymentStep();
  }

  cancelPaymentModal(): void {
    this.paymentModalOpen.set(false);
    if (this.pendingPaymentResolver) {
      const resolve = this.pendingPaymentResolver;
      this.pendingPaymentResolver = null;
      resolve({
        confirmed: false,
        message: 'User cancelled at the payment confirmation step.',
      });
    }
  }

  async confirmPaymentInModal(): Promise<PaymentConfirmationOutcome> {
    const show = this.activeShow();
    const seatIds = this.selectedSeatIds();
    if (!show || seatIds.length === 0) {
      const outcome: PaymentConfirmationOutcome = {
        confirmed: false,
        message: 'No seats selected to confirm.',
      };
      this.finishPaymentPromise(outcome);
      return outcome;
    }

    this.paymentSubmitting.set(true);
    try {
      const concessionsPayload = this.selectedConcessions().map((line) => ({
        id: line.item.id,
        quantity: line.quantity,
      }));

      let confirmedBooking: ConfirmedBooking;

      if (this.http && this.usingMockServer()) {
        const res = await firstValueFrom(
          this.http.post<{
            booking: ConfirmedBooking;
            seats: SeatCell[];
            show: ShowSummary;
          }>('/api/bookings', {
            showId: show.id,
            seatIds,
            concessions: concessionsPayload,
          })
        );
        confirmedBooking = res.booking;
        this.seats.set(res.seats);
        this.shows.update((list) => list.map((s) => (s.id === res.show.id ? res.show : s)));
      } else {
        confirmedBooking = this.commitLocalFallbackBooking(show, seatIds);
      }

      this.selectedSeatIds.set([]);
      this.concessionQuantities.set({});
      this.lastBooking.set(confirmedBooking);
      this.paymentModalOpen.set(false);
      this.statusMessage.set({
        kind: 'success',
        text: `Booking ${confirmedBooking.bookingRef} confirmed for ${confirmedBooking.seatIds.join(', ')}.`,
      });

      const outcome: PaymentConfirmationOutcome = {
        confirmed: true,
        booking: confirmedBooking,
        message: `Confirmed booking ${confirmedBooking.bookingRef} (${confirmedBooking.seatIds.join(', ')}) for ₹${confirmedBooking.totalAmount}.`,
      };
      this.finishPaymentPromise(outcome);
      return outcome;
    } catch (err) {
      const message =
        err &&
        typeof err === 'object' &&
        'error' in err &&
        (err as { error?: { error?: string } }).error?.error
          ? (err as { error: { error: string } }).error.error
          : 'Could not complete booking. Please check seat availability.';
      this.statusMessage.set({ kind: 'error', text: message });
      const outcome: PaymentConfirmationOutcome = {
        confirmed: false,
        message,
      };
      this.finishPaymentPromise(outcome);
      return outcome;
    } finally {
      this.paymentSubmitting.set(false);
    }
  }

  private finishPaymentPromise(outcome: PaymentConfirmationOutcome): void {
    if (this.pendingPaymentResolver) {
      const resolve = this.pendingPaymentResolver;
      this.pendingPaymentResolver = null;
      resolve(outcome);
    }
  }

  private commitLocalFallbackBooking(show: ShowSummary, seatIds: string[]): ConfirmedBooking {
    const occupied = this.fallbackOccupied.get(show.id) ?? new Set<string>();
    for (const id of seatIds) {
      occupied.add(id);
    }
    this.fallbackOccupied.set(show.id, occupied);
    this.seats.set(buildFallbackSeats(occupied));
    this.shows.set(buildFallbackShows(this.fallbackOccupied));

    this.fallbackBookingSeq += 1;
    const concessions = this.selectedConcessions().map((line) => ({
      id: line.item.id,
      name: line.item.name,
      price: line.item.price,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    }));
    const ticketsTotal = seatIds.length * show.price;
    const concessionsTotal = concessions.reduce((s, c) => s + c.lineTotal, 0);

    return {
      bookingRef: `MDR-${this.fallbackBookingSeq}`,
      showId: show.id,
      showTitle: show.title,
      showTime: show.time,
      auditorium: show.auditorium,
      seatIds,
      concessions,
      ticketsTotal,
      concessionsTotal,
      totalAmount: ticketsTotal + concessionsTotal,
      chargedTo: this.user().paymentMethod.label,
      bookedBy: this.user().name,
      confirmedAt: new Date().toISOString(),
    };
  }

  async resetDemo(): Promise<void> {
    this.cancelPaymentModal();
    if (this.http && this.usingMockServer()) {
      try {
        const res = await firstValueFrom(
          this.http.post<{ ok: boolean; shows: ShowSummary[] }>('/api/reset', {})
        );
        this.shows.set(this.normalizeAndMergeShows(res.shows));
        this.viewMode.set('movies');
        this.bookingStep.set('seats');
        this.resetFilters();
        this.selectedSeatIds.set([]);
        this.concessionQuantities.set({});
        this.lastBooking.set(null);
        this.recentToolCalls.set([]);
        await this.loadSeatsForShow('interstellar-2100');
        this.statusMessage.set({
          kind: 'info',
          text: 'Demo reset to full 10-movie catalog and initial seat maps.',
        });
        return;
      } catch {
        this.usingMockServer.set(false);
      }
    }
    this.seedLocalFallbackState();
    this.recentToolCalls.set([]);
  }

  recordToolCall(toolName: string, summary: string): void {
    this.toolCallSeq += 1;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    this.recentToolCalls.update((list) => [
      { id: this.toolCallSeq, toolName, summary, timestamp },
      ...list.slice(0, 4),
    ]);
  }
}
