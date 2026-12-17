import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { SeatCell, ShowSummary } from '../../models/cinema.models';

export interface SeatRowGroup {
  row: string;
  seats: SeatCell[];
}

@Component({
  selector: 'app-seat-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="auditorium" aria-label="Interactive auditorium seat map">
      @if (show(); as activeShow) {
        <header class="auditorium-header">
          <div>
            <h1 class="movie-heading">{{ activeShow.title }}</h1>
            <p class="movie-sub">
              {{ activeShow.auditorium }} · {{ activeShow.time }} · {{ activeShow.duration }} · {{ activeShow.certificate }}
            </p>
          </div>
          <div class="price-badge">₹{{ activeShow.price }} <span class="per-seat">/ seat</span></div>
        </header>
      }

      <div class="screen-stage" aria-hidden="true">
        <div class="screen-curve"></div>
        <span class="screen-caption">Screen this way</span>
      </div>

      <div class="seat-grid" role="group" aria-label="Seats arranged by row A to F">
        @for (group of rows(); track group.row) {
          <div class="seat-row">
            <span class="row-label" aria-hidden="true">{{ group.row }}</span>

            <div class="row-seats">
              @for (seat of group.seats; track seat.id) {
                @let isSelected = selectedSet().has(seat.id);
                @let isTaken = seat.status === 'occupied';
                <button
                  type="button"
                  class="seat-btn"
                  [class.selected]="isSelected"
                  [class.taken]="isTaken"
                  [class.aisle-gap]="seat.aisleAfter"
                  [disabled]="isTaken"
                  [attr.data-seat-id]="seat.id"
                  [attr.aria-pressed]="isSelected"
                  [attr.aria-label]="
                    isTaken
                      ? 'Seat ' + seat.id + ' unavailable'
                      : isSelected
                        ? 'Seat ' + seat.id + ' selected'
                        : 'Select seat ' + seat.id
                  "
                  (click)="seatToggled.emit(seat.id)"
                >
                  <span class="seat-code">{{ seat.id }}</span>
                </button>
              }
            </div>

            <span class="row-label" aria-hidden="true">{{ group.row }}</span>
          </div>
        }
      </div>

      <footer class="auditorium-footer">
        <div class="legend" aria-label="Seat map legend">
          <span class="legend-item">
            <span class="swatch open"></span> Open
          </span>
          <span class="legend-item">
            <span class="swatch selected"></span> Selected
          </span>
          <span class="legend-item">
            <span class="swatch taken"></span> Taken
          </span>
        </div>

        <div class="selection-readout" aria-live="polite">
          @if (selectedIds().length > 0) {
            <span class="picked-text">
              Picked ({{ selectedIds().length }}): <strong>{{ selectedIds().join(', ') }}</strong>
            </span>
            <button type="button" class="clear-btn" (click)="selectionCleared.emit()">
              Clear
            </button>
          } @else {
            <span class="hint-text">Click seats to hold them in this tab</span>
          }
        </div>
      </footer>
    </section>
  `,
  styles: `
    .auditorium {
      background: var(--bg-auditorium);
      color: #f8fafc;
      border-radius: var(--radius-lg);
      padding: 22px 24px 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      box-shadow: 0 16px 36px rgba(17, 22, 37, 0.16);
    }

    .auditorium-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding-bottom: 14px;
    }

    .movie-heading {
      margin: 0;
      font-size: 1.45rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
    }

    .movie-sub {
      margin: 4px 0 0;
      font-size: 0.88rem;
      color: #a6b1cc;
      font-weight: 500;
    }

    .price-badge {
      background: var(--bg-auditorium-elevated);
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 7px 13px;
      border-radius: 10px;
      font-size: 1.05rem;
      font-weight: 800;
      color: #ffffff;
      white-space: nowrap;
    }

    .per-seat {
      font-size: 0.78rem;
      font-weight: 500;
      color: #9ba7c4;
    }

    .screen-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 2px 24px 6px;
    }

    .screen-curve {
      width: min(460px, 86%);
      height: 14px;
      border-top: 4px solid #7aa2ff;
      border-radius: 50% 50% 0 0 / 100% 100% 0 0;
      background: linear-gradient(180deg, rgba(122, 162, 255, 0.28), rgba(122, 162, 255, 0));
      filter: drop-shadow(0 6px 14px rgba(96, 138, 255, 0.35));
    }

    .screen-caption {
      font-size: 0.76rem;
      font-weight: 600;
      color: #8f9cb9;
      letter-spacing: 0.02em;
    }

    .seat-grid {
      display: flex;
      flex-direction: column;
      gap: 11px;
      align-items: center;
      padding: 4px 0;
      overflow-x: auto;
    }

    .seat-row {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .row-label {
      width: 20px;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.86rem;
      font-weight: 600;
      color: #8f9cb9;
      user-select: none;
    }

    .row-seats {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .seat-btn {
      width: 44px;
      height: 42px;
      border-radius: 10px 10px 6px 6px;
      border: 2px solid var(--seat-open-border);
      background: var(--seat-open-bg);
      color: var(--seat-open-ink);
      font-family: var(--font-mono);
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 140ms ease, background-color 140ms ease, box-shadow 140ms ease, border-color 140ms ease;
    }

    .seat-btn::after {
      content: '';
      position: absolute;
      left: 5px;
      right: 5px;
      bottom: 3px;
      height: 3px;
      border-radius: 2px;
      background: rgba(23, 32, 56, 0.2);
    }

    .seat-btn:hover:not(:disabled):not(.selected) {
      transform: translateY(-2px);
      background: #ffffff;
      border-color: #93a8ff;
    }

    .seat-btn.selected {
      background: var(--seat-selected-bg);
      border-color: var(--seat-selected-border);
      color: var(--seat-selected-ink);
      transform: translateY(-3px) scale(1.04);
      box-shadow: 0 0 0 3px var(--seat-selected-glow), 0 8px 16px rgba(0, 0, 0, 0.35);
    }

    .seat-btn.selected::after {
      background: rgba(31, 19, 0, 0.35);
    }

    .seat-btn.taken {
      background: var(--seat-taken-bg);
      border-color: var(--seat-taken-border);
      color: var(--seat-taken-ink);
      cursor: not-allowed;
      background-image: repeating-linear-gradient(
        -45deg,
        transparent,
        transparent 5px,
        rgba(255, 255, 255, 0.03) 5px,
        rgba(255, 255, 255, 0.03) 10px
      );
    }

    .seat-btn.taken::after {
      display: none;
    }

    .seat-btn.aisle-gap {
      margin-right: 18px;
    }

    .seat-code {
      line-height: 1;
    }

    .auditorium-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.84rem;
    }

    .legend {
      display: flex;
      align-items: center;
      gap: 16px;
      color: #cbd5e1;
      font-weight: 500;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .swatch {
      width: 16px;
      height: 16px;
      border-radius: 5px;
      display: inline-block;
    }

    .swatch.open {
      background: var(--seat-open-bg);
      border: 1.5px solid var(--seat-open-border);
    }

    .swatch.selected {
      background: var(--seat-selected-bg);
      border: 1.5px solid var(--seat-selected-border);
    }

    .swatch.taken {
      background: var(--seat-taken-bg);
      border: 1.5px solid var(--seat-taken-border);
    }

    .selection-readout {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .picked-text {
      color: #fde68a;
    }

    .picked-text strong {
      font-family: var(--font-mono);
      color: #ffffff;
    }

    .hint-text {
      color: #8f9cb9;
    }

    .clear-btn {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 6px;
      padding: 3px 9px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }

    .clear-btn:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    @media (max-width: 720px) {
      .seat-btn {
        width: 36px;
        height: 36px;
        font-size: 0.72rem;
      }

      .seat-btn.aisle-gap {
        margin-right: 10px;
      }
    }
  `,
})
export class SeatMapComponent {
  readonly show = input.required<ShowSummary | null>();
  readonly rows = input.required<SeatRowGroup[]>();
  readonly selectedIds = input.required<string[]>();
  readonly selectedSet = input.required<Set<string>>();

  readonly seatToggled = output<string>();
  readonly selectionCleared = output<void>();
}
