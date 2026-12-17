import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { BookingStore } from './services/booking.store';

describe('App (Page 1: 10-movie catalog and category/language/time filters)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders Madurai Cinema header, 10 official local posters, and filters by category, language, format, and showtime', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(BookingStore);
    store.seedLocalFallbackState();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.brand-name')?.textContent).toContain('Madurai Cinema');
    expect(compiled.querySelector('.user-name')?.textContent).toContain('Pankaj Parkar');

    const posterImages = Array.from(compiled.querySelectorAll<HTMLImageElement>('.poster-thumb'));
    expect(posterImages.length).toBe(10);
    expect(posterImages.every((img) => img.getAttribute('src')?.startsWith('/posters/'))).toBe(
      true
    );

    // 1. Filter by Category (Genre = Sci-Fi) -> Interstellar & Dune: Part Two
    const sciFiBtn = compiled.querySelector<HTMLButtonElement>('button[data-filter-genre="Sci-Fi"]');
    expect(sciFiBtn).toBeTruthy();
    sciFiBtn?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.movie-card').length).toBe(2);

    // 2. Switch Category to Action -> Vikram, Leo, Jailer, Jawan
    const actionBtn = compiled.querySelector<HTMLButtonElement>('button[data-filter-genre="Action"]');
    actionBtn?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.movie-card').length).toBe(4);

    // 3. Combine with Language = Tamil -> Vikram, Leo, Jailer
    const tamilBtn = compiled.querySelector<HTMLButtonElement>('button[data-filter-language="Tamil"]');
    tamilBtn?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.movie-card').length).toBe(3);

    // 4. Combine with Showtime = evening -> Leo (6:45 PM) & Jailer (7:45 PM)
    const eveningBtn = compiled.querySelector<HTMLButtonElement>(
      'button[data-filter-timeslot="evening"]'
    );
    eveningBtn?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.movie-card').length).toBe(2);

    // 5. Reset all filters -> back to all 10 movies
    const resetBtn = compiled.querySelector<HTMLButtonElement>('.clear-filters-btn');
    resetBtn?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.movie-card').length).toBe(10);
  });

  it('handles compound genre labels and missing timeSlot fields from un-restarted mock API processes', () => {
    const store = TestBed.inject(BookingStore);
    store.shows.update((list) =>
      list.map((s) =>
        s.id === 'interstellar-2100'
          ? ({ ...s, genre: 'Sci-Fi · Adventure', timeSlot: undefined } as unknown as typeof s)
          : s
      )
    );

    const sciFi = store.filterShowsList({ genre: 'Sci-Fi' });
    expect(sciFi.map((s) => s.id)).toContain('interstellar-2100');

    const prime = store.filterShowsList({ timeSlot: 'prime' });
    expect(prime.map((s) => s.id)).toContain('interstellar-2100');
  });
});
