import { TestBed } from '@angular/core/testing';
import { App } from '../../app';
import { BookingStore } from '../../services/booking.store';

describe('Two-step movie booking DOM flow (First visitor UI tests)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('opens a movie from the catalog to Step 1 (Seat Selection), picks seats, and advances to Step 2 (Payment)', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(BookingStore);
    store.seedLocalFallbackState();
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;

    // Step 0: Click Interstellar on Page 1 catalog
    const movieCardBtn = host.querySelector<HTMLButtonElement>(
      'article[data-movie-id="interstellar-2100"] .card-click-area'
    );
    expect(movieCardBtn).toBeTruthy();
    movieCardBtn?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.viewMode()).toBe('booking');
    expect(store.bookingStep()).toBe('seats');
    expect(host.querySelector('.movie-heading')?.textContent).toContain('Interstellar');

    // Step 1: Pick seats C4 and C5 on the auditorium map; C1 is taken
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
    expect(openSeatC4?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.grand-total')?.textContent).toContain('₹700');

    // Step 2: Advance to Payment step
    const continueBtn = host.querySelector<HTMLButtonElement>('.continue-btn');
    continueBtn?.click();
    fixture.detectChanges();

    expect(store.bookingStep()).toBe('payment');
    expect(host.querySelector('app-payment-step')).toBeTruthy();
  });
});
