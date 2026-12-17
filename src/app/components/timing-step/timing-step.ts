import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ShowSummary, ShowTimingOption } from '../../models/cinema.models';

@Component({
  selector: 'app-timing-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="timing-shell" aria-label="Step 1: Select show timing">
      <header class="timing-header">
        <div>
          <h2 class="timing-title">Choose a Show Timing</h2>
          <p class="timing-sub">
            Upcoming screenings for <strong>{{ show()?.title }}</strong> scheduled after current local time
          </p>
        </div>

        <div class="clock-pill" aria-live="polite">
          <span class="pulse-dot" aria-hidden="true"></span>
          <span>Current time: <strong>{{ currentClock() }}</strong></span>
        </div>
      </header>

      <div class="timings-grid" role="listbox" aria-label="Available show timings">
        @for (slot of timings(); track slot.id) {
          @let isPast = slot.status === 'past';
          @let isSelected = slot.id === selectedTimingId();
          <button
            type="button"
            class="timing-card"
            role="option"
            [class.past]="isPast"
            [class.next-up]="slot.status === 'next'"
            [class.selected]="isSelected && !isPast"
            [disabled]="isPast"
            [attr.data-timing-id]="slot.id"
            [attr.aria-selected]="isSelected && !isPast"
            (click)="timingChosen.emit(slot.id)"
          >
            <div class="slot-top">
              <span class="slot-badge" [class.live]="slot.status === 'next'" [class.closed]="isPast">
                {{ slot.relativeBadge }}
              </span>
              <span class="slot-format">{{ slot.format }}</span>
            </div>

            <div class="slot-clock">{{ slot.time }}</div>
            <div class="slot-screen">{{ slot.auditorium }}</div>

            <div class="slot-bottom">
              <span class="slot-price">₹{{ slot.price }}</span>
              @if (isPast) {
                <span class="slot-closed-text">Booking closed</span>
              } @else {
                <span class="slot-seats">{{ slot.availableSeats }} seats open</span>
              }
            </div>
          </button>
        }
      </div>

      <footer class="timing-footer">
        <button type="button" class="btn-back" (click)="backToMovies.emit()">
          ← All Movies
        </button>

        @if (activeTiming(); as chosen) {
          <div class="timing-cta-group">
            <span class="chosen-hint">
              Selected: <strong>{{ chosen.time }}</strong> · ₹{{ chosen.price }}/seat
            </span>
            <button
              type="button"
              class="btn-continue"
              (click)="timingChosen.emit(chosen.id)"
            >
              Continue to Seat Selection
            </button>
          </div>
        }
      </footer>
    </section>
  `,
  styles: `
    .timing-shell {
      max-width: 940px;
      margin: 0 auto;
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .timing-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .timing-title {
      margin: 0;
      font-size: 1.18rem;
      font-weight: 800;
    }

    .timing-sub {
      margin: 4px 0 0;
      font-size: 0.86rem;
      color: var(--ink-secondary);
    }

    .clock-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 13px;
      border-radius: 999px;
      background: var(--bg-auditorium);
      color: #f8fafc;
      font-size: 0.81rem;
      font-weight: 600;
    }

    .clock-pill strong {
      font-family: var(--font-mono);
      color: #ffd166;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.25);
    }

    .timings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
      gap: 14px;
    }

    .timing-card {
      text-align: left;
      padding: 15px 16px;
      border-radius: 14px;
      border: 2px solid var(--border-light);
      background: var(--bg-page);
      color: var(--ink-primary);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: transform 130ms ease, border-color 130ms ease, background-color 130ms ease, box-shadow 130ms ease;
    }

    .timing-card:hover:not(:disabled) {
      transform: translateY(-2px);
      border-color: var(--accent-cobalt);
      background: #ffffff;
      box-shadow: 0 8px 20px rgba(35, 70, 232, 0.1);
    }

    .timing-card.selected {
      border-color: var(--accent-cobalt);
      background: #f5f7ff;
      box-shadow: 0 6px 18px rgba(35, 70, 232, 0.12);
    }

    .timing-card.past {
      opacity: 0.52;
      cursor: not-allowed;
      background: var(--bg-subtle);
    }

    .slot-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .slot-badge {
      font-size: 0.7rem;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--accent-cobalt-soft);
      color: var(--accent-cobalt);
    }

    .slot-badge.live {
      background: var(--status-emerald-soft);
      color: var(--status-emerald);
    }

    .slot-badge.closed {
      background: #e2e8f0;
      color: #64748b;
    }

    .slot-format {
      font-size: 0.71rem;
      font-weight: 700;
      color: var(--ink-muted);
    }

    .slot-clock {
      font-size: 1.32rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-top: 2px;
    }

    .slot-screen {
      font-size: 0.78rem;
      color: var(--ink-secondary);
      font-weight: 500;
    }

    .slot-bottom {
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.8rem;
    }

    .slot-price {
      font-weight: 800;
      color: var(--ink-primary);
    }

    .slot-seats {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--status-emerald);
    }

    .slot-closed-text {
      font-size: 0.75rem;
      color: var(--ink-muted);
      font-weight: 600;
    }

    .timing-footer {
      padding-top: 14px;
      border-top: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .btn-back {
      padding: 10px 15px;
      border-radius: 10px;
      border: 1px solid var(--border-strong);
      background: #ffffff;
      color: var(--ink-primary);
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
    }

    .timing-cta-group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }

    .chosen-hint {
      font-size: 0.86rem;
      color: var(--ink-secondary);
    }

    .btn-continue {
      padding: 11px 20px;
      border: 0;
      border-radius: 10px;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 800;
      cursor: pointer;
    }

    .btn-continue:hover {
      background: var(--accent-cobalt-hover);
    }
  `,
})
export class TimingStepComponent {
  readonly show = input.required<ShowSummary | null>();
  readonly timings = input.required<ShowTimingOption[]>();
  readonly selectedTimingId = input.required<string | null>();
  readonly activeTiming = input.required<ShowTimingOption | null>();
  readonly currentClock = input.required<string>();

  readonly timingChosen = output<string>();
  readonly backToMovies = output<void>();
}
