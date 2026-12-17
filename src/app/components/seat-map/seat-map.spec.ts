import { TestBed } from '@angular/core/testing';
import { App } from '../../app';
import { BookingStore } from '../../services/booking.store';

describe('SeatMap DOM interactions (First visitor UI tests)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('allows a human visitor to click open seats on the map and blocks taken seats', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(BookingStore);
    store.seedLocalFallbackState();
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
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
  });
});
