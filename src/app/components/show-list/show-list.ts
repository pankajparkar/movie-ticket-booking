import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { ShowSummary } from '../../models/cinema.models';

@Component({
  selector: 'app-show-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="shows-panel" aria-label="Tonight's screenings">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Tonight's Movies</h2>
          <p class="panel-sub">Tap a showtime to view its seat map</p>
        </div>
        <span class="date-tag">Fri · Nov 22</span>
      </div>

      <div class="show-cards" role="listbox" aria-label="Select a screening">
        @for (show of shows(); track show.id) {
          @let isActive = show.id === activeShowId();
          <div
            class="show-card"
            [class.active]="isActive"
            role="option"
            [attr.aria-selected]="isActive"
          >
            <button
              type="button"
              class="show-select-btn"
              (click)="showSelected.emit(show.id)"
            >
              <img
                class="poster-thumb"
                [src]="show.posterUrl"
                [alt]="show.title + ' poster'"
                loading="eager"
              />

              <div class="show-body">
                <div class="show-top-row">
                  <span class="show-time">{{ show.time }}</span>
                  <span class="show-format">{{ show.format }}</span>
                </div>

                <div class="show-title">{{ show.title }}</div>
                <div class="show-genre">{{ show.genre }} · {{ show.duration }}</div>

                <div class="show-meta">
                  <span class="show-price">₹{{ show.price }}</span>
                  <span class="avail-pill" [class.low-seats]="show.availableSeats < 18">
                    <span class="avail-dot"></span>
                    {{ show.availableSeats }} left
                  </span>
                </div>
              </div>
            </button>

            @if (isActive) {
              <div class="reviews-bar">
                <button
                  type="button"
                  class="reviews-toggle"
                  [attr.aria-expanded]="reviewsExpanded()"
                  (click)="toggleReviews()"
                >
                  <span class="rating-summary">
                    <span class="star" aria-hidden="true">★</span>
                    {{ show.rating }} · {{ show.reviews.length }} audience reviews
                  </span>
                  <span class="chevron">{{ reviewsExpanded() ? 'Hide' : 'View reviews' }}</span>
                </button>

                @if (reviewsExpanded()) {
                  <ul class="reviews-list" aria-label="Audience reviews">
                    @for (rev of show.reviews; track rev.id) {
                      <li class="review-item">
                        <div class="review-head">
                          <div class="reviewer-id">
                            <span class="rev-avatar" aria-hidden="true">{{ rev.author[0] }}</span>
                            <span class="review-author">{{ rev.author }}</span>
                            <span class="rev-stars">{{ '★'.repeat(rev.rating) }}</span>
                          </div>
                          @if (rev.verified) {
                            <span class="verified-pill">Verified</span>
                          } @else {
                            <span class="unverified-pill">Public post</span>
                          }
                        </div>
                        <p class="review-body">{{ rev.comment }}</p>
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .shows-panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .panel-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .panel-title {
      margin: 0;
      font-size: 1.04rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .panel-sub {
      margin: 2px 0 0;
      font-size: 0.76rem;
      color: var(--ink-muted);
    }

    .date-tag {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--ink-secondary);
      background: var(--bg-subtle);
      padding: 4px 8px;
      border-radius: 7px;
      white-space: nowrap;
    }

    .show-cards {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .show-card {
      border: 1.5px solid var(--border-light);
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease;
      overflow: hidden;
    }

    .show-card:hover:not(.active) {
      border-color: var(--border-strong);
    }

    .show-card.active {
      border-color: var(--accent-cobalt);
      background: #f6f8ff;
      box-shadow: 0 6px 18px rgba(35, 70, 232, 0.1);
    }

    .show-select-btn {
      width: 100%;
      border: 0;
      background: transparent;
      padding: 10px;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: stretch;
      gap: 11px;
      color: inherit;
    }

    .poster-thumb {
      width: 62px;
      height: 88px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      background: var(--bg-auditorium);
      box-shadow: 0 3px 8px rgba(17, 22, 37, 0.18);
    }

    .show-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 3px;
    }

    .show-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .show-time {
      font-size: 0.86rem;
      font-weight: 800;
      color: var(--accent-cobalt);
    }

    .show-card.active .show-time {
      background: var(--accent-cobalt);
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 6px;
    }

    .show-format {
      font-size: 0.71rem;
      font-weight: 700;
      color: var(--ink-secondary);
      background: var(--bg-subtle);
      padding: 2px 7px;
      border-radius: 5px;
      white-space: nowrap;
    }

    .show-title {
      font-size: 0.93rem;
      font-weight: 800;
      color: var(--ink-primary);
      line-height: 1.22;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .show-genre {
      font-size: 0.74rem;
      color: var(--ink-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .show-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-top: 2px;
    }

    .show-price {
      font-size: 0.86rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .avail-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--status-emerald);
    }

    .avail-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .avail-pill.low-seats {
      color: var(--status-amber-warn);
    }

    .reviews-bar {
      border-top: 1px solid var(--border-light);
      background: #ffffff;
    }

    .reviews-toggle {
      width: 100%;
      border: 0;
      background: transparent;
      padding: 8px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--ink-secondary);
      cursor: pointer;
    }

    .reviews-toggle:hover {
      background: #f8faff;
      color: var(--accent-cobalt);
    }

    .rating-summary {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .star {
      color: #f59e0b;
    }

    .chevron {
      color: var(--accent-cobalt);
      font-weight: 700;
    }

    .reviews-list {
      list-style: none;
      margin: 0;
      padding: 4px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 240px;
      overflow-y: auto;
    }

    .review-item {
      padding: 9px 10px;
      border-radius: var(--radius-sm);
      background: var(--bg-page);
      border: 1px solid var(--border-light);
    }

    .review-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 5px;
    }

    .reviewer-id {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .rev-avatar {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--bg-auditorium);
      color: #ffffff;
      font-size: 0.68rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .review-author {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--ink-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .rev-stars {
      font-size: 0.68rem;
      color: #d97706;
    }

    .verified-pill,
    .unverified-pill {
      font-size: 0.68rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .verified-pill {
      background: var(--status-emerald-soft);
      color: var(--status-emerald);
    }

    .unverified-pill {
      background: var(--status-amber-soft);
      color: var(--status-amber-warn);
    }

    .review-body {
      margin: 0;
      font-size: 0.77rem;
      line-height: 1.44;
      color: var(--ink-secondary);
    }
  `,
})
export class ShowListComponent {
  readonly shows = input.required<ShowSummary[]>();
  readonly activeShowId = input.required<string>();
  readonly showSelected = output<string>();

  readonly reviewsExpanded = signal<boolean>(false);

  toggleReviews(): void {
    this.reviewsExpanded.update((open) => !open);
  }
}
