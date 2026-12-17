import { TestBed } from '@angular/core/testing';
import { App } from '../../app';
import { BookingStore } from '../../services/booking.store';

describe('Four-step movie booking DOM flow (First visitor UI tests)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('walks through 1. Show Timing (based on current time) -> 2. Seat Selection -> 3. Add Cinema Snacks -> 4. Payment', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(BookingStore);
    // Simulate 11:20 AM local clock so morning show is past and 9:00 PM is upcoming
    const simulatedNow = new Date(2026, 10, 22, 11, 20, 0);
    store.seedLocalFallbackState(simulatedNow);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;

    // Page 1: Click Interstellar card
    const movieCardBtn = host.querySelector<HTMLButtonElement>(
      'article[data-movie-id="interstellar-2100"] .card-click-area'
    );
    expect(movieCardBtn).toBeTruthy();
    movieCardBtn?.click();
    // Re-pin clock after openMovie refreshes reference clock
    store.refreshReferenceClock(simulatedNow);
    await fixture.whenStable();
    fixture.detectChanges();

    // Step 1: Show Timing based on current time
    expect(store.viewMode()).toBe('booking');
    expect(store.bookingStep()).toBe('timing');
    expect(host.querySelector('app-timing-step')?.textContent).toContain('11:20 AM');

    const pastTimingBtns = host.querySelectorAll<HTMLButtonElement>('button.timing-card.past');
    expect(pastTimingBtns.length).toBeGreaterThan(0);
    expect(pastTimingBtns[0].disabled).toBe(true);

    const prime9pmBtn = host.querySelector<HTMLButtonElement>(
      'button[data-timing-id="interstellar-2100@21:00"]'
    );
    expect(prime9pmBtn).toBeTruthy();
    prime9pmBtn?.click();
    fixture.detectChanges();

    // Step 2: Seat Selection
    expect(store.bookingStep()).toBe('seats');
    const openSeatC4 = host.querySelector<HTMLButtonElement>('button[data-seat-id="C4"]');
    const openSeatC5 = host.querySelector<HTMLButtonElement>('button[data-seat-id="C5"]');
    const takenSeatC1 = host.querySelector<HTMLButtonElement>('button[data-seat-id="C1"]');

    expect(openSeatC4).toBeTruthy();
    expect(openSeatC5).toBeTruthy();
    expect(takenSeatC1?.disabled).toBe(true);

    openSeatC4?.click();
    openSeatC5?.click();
    takenSeatC1?.click();
    fixture.detectChanges();

    expect(store.selectedSeatIds()).toEqual(['C4', 'C5']);
    expect(openSeatC4?.classList.contains('selected')).toBe(true);
    expect(host.querySelector('.grand-total')?.textContent).toContain('₹700');

    // Step 3: Add Cinema Snacks
    const toSnacksBtn = host.querySelector<HTMLButtonElement>('.continue-btn');
    toSnacksBtn?.click();
    fixture.detectChanges();

    expect(store.bookingStep()).toBe('snacks');
    expect(host.querySelector('app-snacks-step')?.textContent).toContain('Add Cinema Snacks');

    // Step 4: Payment
    const toPaymentBtn = host.querySelector<HTMLButtonElement>('app-snacks-step .btn-continue');
    toPaymentBtn?.click();
    fixture.detectChanges();

    expect(store.bookingStep()).toBe('payment');
    expect(host.querySelector('app-payment-step')?.textContent).toContain('Pankaj Parkar');
  });
});
