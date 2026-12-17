import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders Rialto Cinema header, active screening, and logged-in user session', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.brand-name')?.textContent).toContain('Rialto Cinema');
    expect(compiled.querySelector('.user-name')?.textContent).toContain('Aarav Sharma');
    expect(compiled.querySelector('.movie-heading')?.textContent).toContain('Interstellar');
  });
});
