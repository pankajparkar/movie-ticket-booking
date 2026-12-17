import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { BookingStore } from './services/booking.store';

describe('App (Page 1: 10-movie catalog and filters)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders Madurai Cinema header, logged-in user, 10 local movie posters, and interactive language filters', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(BookingStore);
    store.seedLocalFallbackState();
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.brand-name')?.textContent).toContain('Madurai Cinema');
    expect(compiled.querySelector('.user-name')?.textContent).toContain('Aarav Sharma');

    const posterImages = Array.from(compiled.querySelectorAll<HTMLImageElement>('.poster-thumb'));
    expect(posterImages.length).toBe(10);
    expect(posterImages.every((img) => img.getAttribute('src')?.startsWith('/posters/'))).toBe(
      true
    );

    // Filter by Tamil language button on Page 1
    const tamilBtn = Array.from(compiled.querySelectorAll<HTMLButtonElement>('.pill-btn')).find(
      (btn) => btn.textContent?.trim() === 'Tamil'
    );
    expect(tamilBtn).toBeTruthy();
    tamilBtn?.click();
    fixture.detectChanges();

    const filteredCards = compiled.querySelectorAll('.movie-card');
    expect(filteredCards.length).toBe(3);
  });
});
