import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MovieFilters, ShowSummary } from '../../models/cinema.models';
import {
  FORMAT_OPTIONS,
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  TIME_SLOT_OPTIONS,
} from '../../services/booking.store';

@Component({
  selector: 'app-movie-catalog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="catalog-shell" aria-label="Tonight's movies and filters">
      <div class="filter-bar">
        <div class="filter-search-row">
          <div class="search-box">
            <input
              type="search"
              class="search-input"
              aria-label="Search movies by title, category, or showtime"
              placeholder="Search movie title, category, or showtime (e.g. Vikram, Sci-Fi, IMAX, 9 pm)..."
              [value]="filters().query"
              (input)="onSearchInput($event)"
            />
          </div>

          <div class="results-meta" aria-live="polite">
            <span>Showing <strong>{{ filteredShows().length }}</strong> of {{ totalCount() }} movies</span>
            @if (hasActiveFilters()) {
              <button type="button" class="clear-filters-btn" (click)="filtersReset.emit()">
                Reset all filters
              </button>
            }
          </div>
        </div>

        <div class="filter-groups">
          <div class="filter-row" role="group" aria-label="Filter by category">
            <span class="filter-group-label">Category</span>
            <div class="chips-wrap">
              @for (g of genres; track g) {
                <button
                  type="button"
                  class="category-btn"
                  [attr.data-filter-genre]="g"
                  [class.active]="filters().genre === g"
                  [attr.aria-pressed]="filters().genre === g"
                  (click)="filterChanged.emit({ key: 'genre', value: g })"
                >
                  {{ g === 'All' ? 'All Categories' : g }}
                </button>
              }
            </div>
          </div>

          <div class="filter-row" role="group" aria-label="Filter by language">
            <span class="filter-group-label">Language</span>
            <div class="chips-wrap">
              @for (lang of languages; track lang) {
                <button
                  type="button"
                  class="pill-btn"
                  [attr.data-filter-language]="lang"
                  [class.active]="filters().language === lang"
                  [attr.aria-pressed]="filters().language === lang"
                  (click)="filterChanged.emit({ key: 'language', value: lang })"
                >
                  {{ lang === 'All' ? 'All Languages' : lang }}
                </button>
              }
            </div>
          </div>

          <div class="filter-split-row">
            <div class="filter-row" role="group" aria-label="Filter by screen format">
              <span class="filter-group-label">Format</span>
              <div class="chips-wrap">
                @for (fmt of formats; track fmt) {
                  <button
                    type="button"
                    class="chip-btn"
                    [attr.data-filter-format]="fmt"
                    [class.active]="filters().format === fmt"
                    [attr.aria-pressed]="filters().format === fmt"
                    (click)="filterChanged.emit({ key: 'format', value: fmt })"
                  >
                    {{ fmt === 'All' ? 'All Formats' : fmt }}
                  </button>
                }
              </div>
            </div>

            <div class="filter-row" role="group" aria-label="Filter by showtime slot">
              <span class="filter-group-label">Showtime</span>
              <div class="chips-wrap">
                @for (slot of timeSlots; track slot.id) {
                  <button
                    type="button"
                    class="chip-btn"
                    [attr.data-filter-timeslot]="slot.id"
                    [class.active]="filters().timeSlot === slot.id"
                    [attr.aria-pressed]="filters().timeSlot === slot.id"
                    (click)="filterChanged.emit({ key: 'timeSlot', value: slot.id })"
                  >
                    {{ slot.label }}
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      @if (filteredShows().length > 0) {
        <div class="movies-grid">
          @for (movie of filteredShows(); track movie.id) {
            <article class="movie-card" [attr.data-movie-id]="movie.id">
              <button
                type="button"
                class="card-click-area"
                (click)="movieOpened.emit(movie.id)"
              >
                <div class="poster-frame">
                  <img
                    class="poster-thumb"
                    [src]="movie.posterUrl"
                    [alt]="movie.title + ' official poster'"
                    loading="eager"
                  />
                  <span class="badge-format">{{ movie.format }}</span>
                  <span class="badge-rating">★ {{ movie.rating }}</span>
                  <div class="poster-time-bar">
                    <span class="poster-time">{{ movie.time }}</span>
                    <span class="poster-price">₹{{ movie.price }}</span>
                  </div>
                </div>

                <div class="card-body">
                  <h2 class="card-title">{{ movie.title }}</h2>
                  <p class="card-meta">
                    {{ movie.language }} · {{ movie.genre }} · {{ movie.certificate }}
                  </p>

                  <div class="card-footer">
                    <span class="seats-left" [class.low]="movie.availableSeats < 20">
                      <span class="dot"></span>
                      {{ movie.availableSeats }} seats open
                    </span>
                    <span class="book-link">Book Tickets</span>
                  </div>
                </div>
              </button>
            </article>
          }
        </div>
      } @else {
        <div class="empty-catalog" role="status">
          <h3>No screenings match those filters</h3>
          <p>Try clearing one of the category, language, format, or showtime filters.</p>
          <button type="button" class="reset-primary-btn" (click)="filtersReset.emit()">
            Show all {{ totalCount() }} movies
          </button>
        </div>
      }
    </section>
  `,
  styles: `
    .catalog-shell {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .filter-bar {
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    .filter-search-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .search-box {
      flex: 1 1 360px;
    }

    .search-input {
      width: 100%;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1.5px solid var(--border-light);
      background: var(--bg-page);
      font-family: inherit;
      font-size: 0.88rem;
      color: var(--ink-primary);
      transition: border-color 130ms ease, background-color 130ms ease;
    }

    .search-input:focus {
      outline: none;
      border-color: var(--accent-cobalt);
      background: #ffffff;
    }

    .results-meta {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 0.83rem;
      color: var(--ink-secondary);
    }

    .clear-filters-btn {
      border: 0;
      background: var(--accent-cobalt-soft);
      color: var(--accent-cobalt);
      font-size: 0.77rem;
      font-weight: 800;
      padding: 6px 12px;
      border-radius: 8px;
      cursor: pointer;
    }

    .clear-filters-btn:hover {
      background: #dce3ff;
    }

    .filter-groups {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border-light);
    }

    .filter-split-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px 20px;
    }

    .filter-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .filter-group-label {
      min-width: 72px;
      font-size: 0.77rem;
      font-weight: 800;
      color: var(--ink-muted);
    }

    .chips-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .category-btn,
    .pill-btn,
    .chip-btn {
      padding: 6px 13px;
      border-radius: 999px;
      border: 1.5px solid var(--border-light);
      background: var(--bg-page);
      color: var(--ink-secondary);
      font-size: 0.79rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 120ms ease;
    }

    .category-btn:hover:not(.active),
    .pill-btn:hover:not(.active),
    .chip-btn:hover:not(.active) {
      border-color: var(--border-strong);
      color: var(--ink-primary);
      background: #ffffff;
    }

    .category-btn.active,
    .pill-btn.active {
      background: var(--accent-cobalt);
      border-color: var(--accent-cobalt);
      color: #ffffff;
    }

    .chip-btn.active {
      background: var(--bg-auditorium);
      border-color: var(--bg-auditorium);
      color: #ffffff;
    }

    .movies-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 18px;
    }

    .movie-card {
      background: var(--bg-surface);
      border: 1.5px solid var(--border-light);
      border-radius: 16px;
      overflow: hidden;
      transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease;
    }

    .movie-card:hover {
      transform: translateY(-3px);
      border-color: var(--accent-cobalt);
      box-shadow: 0 14px 28px rgba(17, 22, 37, 0.12);
    }

    .card-click-area {
      width: 100%;
      height: 100%;
      border: 0;
      padding: 0;
      background: transparent;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      color: inherit;
    }

    .poster-frame {
      position: relative;
      width: 100%;
      aspect-ratio: 2 / 3;
      background: var(--bg-auditorium);
      overflow: hidden;
    }

    .poster-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
      display: block;
      transition: transform 240ms ease;
    }

    .movie-card:hover .poster-thumb {
      transform: scale(1.03);
    }

    .badge-format {
      position: absolute;
      top: 10px;
      left: 10px;
      background: rgba(17, 22, 37, 0.88);
      backdrop-filter: blur(4px);
      color: #ffffff;
      font-size: 0.72rem;
      font-weight: 800;
      padding: 4px 9px;
      border-radius: 7px;
      border: 1px solid rgba(255, 255, 255, 0.18);
    }

    .badge-rating {
      position: absolute;
      top: 10px;
      right: 10px;
      background: rgba(17, 22, 37, 0.88);
      backdrop-filter: blur(4px);
      color: #fbbf24;
      font-size: 0.75rem;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: 7px;
    }

    .poster-time-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 28px 12px 10px;
      background: linear-gradient(180deg, rgba(12, 16, 28, 0) 0%, rgba(12, 16, 28, 0.94) 70%);
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      color: #ffffff;
    }

    .poster-time {
      font-size: 0.96rem;
      font-weight: 800;
      color: #ffd166;
    }

    .poster-price {
      font-size: 0.92rem;
      font-weight: 800;
    }

    .card-body {
      padding: 13px 14px 14px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 6px;
    }

    .card-title {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 800;
      color: var(--ink-primary);
      line-height: 1.24;
    }

    .card-meta {
      margin: 0;
      font-size: 0.78rem;
      color: var(--ink-secondary);
      font-weight: 500;
    }

    .card-footer {
      margin-top: 6px;
      padding-top: 9px;
      border-top: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .seats-left {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--status-emerald);
    }

    .seats-left .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .seats-left.low {
      color: var(--status-amber-warn);
    }

    .book-link {
      font-size: 0.8rem;
      font-weight: 800;
      color: var(--accent-cobalt);
    }

    .empty-catalog {
      background: var(--bg-surface);
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius-lg);
      padding: 44px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .empty-catalog h3 {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 800;
    }

    .empty-catalog p {
      margin: 0 0 8px;
      font-size: 0.88rem;
      color: var(--ink-secondary);
    }

    .reset-primary-btn {
      padding: 10px 18px;
      border: 0;
      border-radius: 10px;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
    }
  `,
})
export class MovieCatalogComponent {
  readonly filteredShows = input.required<ShowSummary[]>();
  readonly totalCount = input.required<number>();
  readonly filters = input.required<MovieFilters>();
  readonly hasActiveFilters = input.required<boolean>();

  readonly filterChanged = output<{ key: keyof MovieFilters; value: string }>();
  readonly filtersReset = output<void>();
  readonly movieOpened = output<string>();

  readonly languages = LANGUAGE_OPTIONS;
  readonly formats = FORMAT_OPTIONS;
  readonly genres = GENRE_OPTIONS;
  readonly timeSlots = TIME_SLOT_OPTIONS;

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterChanged.emit({ key: 'query', value });
  }
}
