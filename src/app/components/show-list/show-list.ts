import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { ShowSummary } from '../../models/cinema.models';

@Component({
  selector: 'app-show-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="shows-panel" aria-label="Tonight's screenings">
      <div class="panel-header">
        <h2 class="panel-title">Tonight's Shows</h2>
        <span class="date-tag">Fri, Nov 22</span>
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
              <div class="show-top-row">
                <span class="show-time">{{ show.time }}</span>
                <span class="show-format">{{ show.format }}</span>
              </div>
              <div class="show-title">{{ show.title }}</div>
              <div class="show-meta">
                <span>₹{{ show.price }}</span>
                <span aria-hidden="true">/</span>
                <span [class.low-seats]="show.availableSeats < 15">
                  {{ show.availableSeats }} seats open
                </span>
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
                  <span>★ {{ show.rating }} ({{ show.reviews.length }} audience reviews)</span>
                  <span class="chevron">{{ reviewsExpanded() ? 'Hide' : 'Read' }}</span>
                </button>

                @if (reviewsExpanded()) {
                  <ul class="reviews-list" aria-label="Audience reviews">
                    @for (rev of show.reviews; track rev.id) {
                      <li class="review-item">
                        <div class="review-head">
                          <span class="review-author">{{ rev.author }}</span>
                          @if (rev.verified) {
                            <span class="verified-pill">Verified ticket</span>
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
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .panel-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }

    .panel-title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    .date-tag {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ink-muted);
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
      transition: border-color 140ms ease, background-color 140ms ease;
      overflow: hidden;
    }

    .show-card.active {
      border-color: var(--accent-cobalt);
      background: #f8faff;
    }

    .show-select-btn {
      width: 100%;
      border: 0;
      background: transparent;
      padding: 12px 14px;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 5px;
      color: inherit;
    }

    .show-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .show-time {
      font-size: 0.95rem;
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
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--ink-secondary);
      background: var(--bg-subtle);
      padding: 2px 8px;
      border-radius: 6px;
    }

    .show-title {
      font-size: 0.98rem;
      font-weight: 700;
      color: var(--ink-primary);
      line-height: 1.25;
    }

    .show-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--ink-secondary);
    }

    .low-seats {
      color: var(--status-amber-warn);
      font-weight: 600;
    }

    .reviews-bar {
      border-top: 1px solid var(--border-light);
      background: #ffffff;
    }

    .reviews-toggle {
      width: 100%;
      border: 0;
      background: transparent;
      padding: 9px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ink-secondary);
      cursor: pointer;
    }

    .reviews-toggle:hover {
      color: var(--accent-cobalt);
    }

    .chevron {
      color: var(--accent-cobalt);
      font-weight: 700;
    }

    .reviews-list {
      list-style: none;
      margin: 0;
      padding: 0 14px 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 230px;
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
      margin-bottom: 4px;
    }

    .review-author {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .verified-pill,
    .unverified-pill {
      font-size: 0.7rem;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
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
      font-size: 0.78rem;
      line-height: 1.42;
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
