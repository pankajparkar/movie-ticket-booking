import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { SeatCell, ShowSummary } from '../../models/cinema.models';

export interface SeatRowGroup {
  row: string;
  seats: SeatCell[];
}

const SEAT_COLUMNS = [
  { num: 1, aisleAfter: false },
  { num: 2, aisleAfter: true },
  { num: 3, aisleAfter: false },
  { num: 4, aisleAfter: false },
  { num: 5, aisleAfter: false },
  { num: 6, aisleAfter: false },
  { num: 7, aisleAfter: true },
  { num: 8, aisleAfter: false },
  { num: 9, aisleAfter: false },
  { num: 10, aisleAfter: false },
];

@Component({
  selector: 'app-seat-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="auditorium" aria-label="Step 2: Seat Selection">
      <div class="auditorium-stage">
        <div class="screen-stage" aria-hidden="true">
          <div class="screen-curve"></div>
          <span class="screen-caption">
            SCREEN THIS WAY · {{ show()?.auditorium }} · {{ showTime() }} · ₹{{ ticketPrice() }} per seat
          </span>
        </div>

        <div class="seat-grid" role="group" aria-label="Seats arranged by row A to F">
          <div class="col-header-row" aria-hidden="true">
            <span class="row-gutter"></span>
            <div class="row-seats">
              @for (col of columns; track col.num) {
                <span class="col-num" [class.aisle-gap]="col.aisleAfter">{{ col.num }}</span>
              }
            </div>
            <span class="row-gutter-right"></span>
          </div>

          @for (group of rows(); track group.row) {
            @let isPrimeRow = group.row === 'C' || group.row === 'D';
            <div class="seat-row" [class.prime-row]="isPrimeRow">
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
                    [title]="
                      isTaken
                        ? 'Seat ' + seat.id + ' — Already booked'
                        : isSelected
                          ? 'Seat ' + seat.id + ' — Selected (click to remove)'
                          : 'Seat ' + seat.id + (isPrimeRow ? ' (Prime center view)' : '') + ' — ₹' + ticketPrice()
                    "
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

              <span class="row-zone" aria-hidden="true">
                @if (isPrimeRow) {
                  <span class="prime-tag">Prime</span>
                } @else {
                  <span class="row-label-muted">{{ group.row }}</span>
                }
              </span>
            </div>
          }
        </div>

        <div class="legend-row" aria-label="Seat map legend">
          <span class="legend-item">
            <span class="swatch open"></span> Available
          </span>
          <span class="legend-item">
            <span class="swatch selected"></span> Selected
          </span>
          <span class="legend-item">
            <span class="swatch taken"></span> Sold
          </span>
          <span class="legend-item prime-note">
            Rows C–D: Prime center view
          </span>
        </div>
      </div>

      <footer class="step-action-bar" aria-live="polite">
        <div class="left-group">
          <button type="button" class="back-step-btn" (click)="backToTiming.emit()">
            ← Change Timing
          </button>

          @if (selectedIds().length > 0) {
            <div class="selection-summary">
              <span class="sel-count">
                {{ selectedIds().length }} {{ selectedIds().length === 1 ? 'seat' : 'seats' }}:
              </span>
              <span class="sel-codes">{{ selectedIds().join(', ') }}</span>
              <button type="button" class="clear-btn" (click)="selectionCleared.emit()">
                Clear
              </button>
            </div>
          } @else {
            <span class="selection-summary muted">
              Click seats on the map above to hold them in this tab
            </span>
          }
        </div>

        <div class="proceed-group">
          @if (selectedIds().length > 0) {
            <div class="grand-total">₹{{ ticketsSubtotal() }}</div>
            <button type="button" class="continue-btn" (click)="continueToSnacks.emit()">
              Continue to Add Cinema Snacks
            </button>
          } @else {
            <button type="button" class="continue-btn" disabled>
              Select seats to continue
            </button>
          }
        </div>
      </footer>
    </section>
  `,
  styles: `
    .auditorium {
      max-width: 940px;
      margin: 0 auto;
      background: var(--bg-auditorium);
      color: #f8fafc;
      border-radius: var(--radius-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 18px 40px rgba(17, 22, 37, 0.16);
    }

    .auditorium-stage {
      padding: 26px 28px 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .screen-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 2px 16px 6px;
    }

    .screen-curve {
      width: min(520px, 88%);
      height: 18px;
      border-top: 4px solid #8ab0ff;
      border-radius: 50% 50% 0 0 / 100% 100% 0 0;
      background: linear-gradient(180deg, rgba(122, 162, 255, 0.34), rgba(122, 162, 255, 0));
      filter: drop-shadow(0 6px 16px rgba(96, 138, 255, 0.38));
    }

    .screen-caption {
      font-size: 0.78rem;
      font-weight: 600;
      color: #9ba8c7;
      letter-spacing: 0.02em;
    }

    .seat-grid {
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: center;
      padding: 4px 0;
      overflow-x: auto;
    }

    .col-header-row {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 2px;
    }

    .row-gutter {
      width: 24px;
    }

    .row-gutter-right {
      width: 48px;
    }

    .col-num {
      width: 48px;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 600;
      color: #7482a3;
    }

    .col-num.aisle-gap {
      margin-right: 22px;
    }

    .seat-row {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 4px 10px;
      border-radius: 10px;
    }

    .seat-row.prime-row {
      background: rgba(122, 162, 255, 0.07);
      outline: 1px dashed rgba(122, 162, 255, 0.2);
    }

    .row-label {
      width: 24px;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.88rem;
      font-weight: 700;
      color: #b1bedb;
      user-select: none;
    }

    .row-zone {
      width: 48px;
      display: flex;
      justify-content: flex-start;
      user-select: none;
    }

    .row-label-muted {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: #6b7999;
      padding-left: 4px;
    }

    .prime-tag {
      font-size: 0.68rem;
      font-weight: 700;
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.2);
      border: 1px solid rgba(147, 197, 253, 0.3);
      padding: 2px 7px;
      border-radius: 5px;
    }

    .row-seats {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .seat-btn {
      width: 48px;
      height: 44px;
      border-radius: 11px 11px 6px 6px;
      border: 2px solid var(--seat-open-border);
      background: var(--seat-open-bg);
      color: var(--seat-open-ink);
      font-family: var(--font-mono);
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 130ms ease, background-color 130ms ease, box-shadow 130ms ease, border-color 130ms ease;
    }

    .seat-btn::after {
      content: '';
      position: absolute;
      left: 6px;
      right: 6px;
      bottom: 3px;
      height: 3px;
      border-radius: 2px;
      background: rgba(23, 32, 56, 0.22);
    }

    .seat-btn:hover:not(:disabled):not(.selected) {
      transform: translateY(-2px);
      background: #ffffff;
      border-color: #7c96ff;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
    }

    .seat-btn.selected {
      background: var(--seat-selected-bg);
      border-color: var(--seat-selected-border);
      color: var(--seat-selected-ink);
      transform: translateY(-3px) scale(1.05);
      box-shadow: 0 0 0 3px var(--seat-selected-glow), 0 8px 16px rgba(0, 0, 0, 0.38);
    }

    .seat-btn.selected::after {
      background: rgba(31, 19, 0, 0.38);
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
      margin-right: 22px;
    }

    .legend-row {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 18px;
      padding-top: 8px;
      font-size: 0.82rem;
      color: #cbd5e1;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .prime-note {
      color: #93c5fd;
      padding-left: 10px;
      border-left: 1px solid rgba(255, 255, 255, 0.16);
    }

    .swatch {
      width: 15px;
      height: 15px;
      border-radius: 4px;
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

    .step-action-bar {
      background: #ffffff;
      color: var(--ink-primary);
      padding: 16px 24px;
      border-top: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
    }

    .left-group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .back-step-btn {
      padding: 8px 13px;
      border-radius: 9px;
      border: 1px solid var(--border-strong);
      background: var(--bg-page);
      color: var(--ink-primary);
      font-size: 0.81rem;
      font-weight: 700;
      cursor: pointer;
    }

    .selection-summary {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 0.88rem;
    }

    .selection-summary.muted {
      color: var(--ink-muted);
      font-weight: 500;
    }

    .sel-count {
      font-weight: 600;
      color: var(--ink-secondary);
    }

    .sel-codes {
      font-family: var(--font-mono);
      font-weight: 800;
      background: #fff3d6;
      color: #6b4000;
      border: 1.5px solid #f5b841;
      padding: 4px 10px;
      border-radius: 8px;
    }

    .clear-btn {
      border: 1px solid var(--border-strong);
      background: transparent;
      color: var(--ink-secondary);
      border-radius: 7px;
      padding: 5px 10px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
    }

    .proceed-group {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .grand-total {
      font-size: 1.22rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .continue-btn {
      padding: 12px 20px;
      border: 0;
      border-radius: 10px;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.92rem;
      font-weight: 800;
      cursor: pointer;
      transition: background-color 130ms ease;
    }

    .continue-btn:hover:not(:disabled) {
      background: var(--accent-cobalt-hover);
    }

    .continue-btn:disabled {
      background: #cfd6e6;
      color: #64708a;
      cursor: not-allowed;
    }

    @media (max-width: 760px) {
      .seat-btn,
      .col-num {
        width: 36px;
      }

      .seat-btn {
        height: 36px;
        font-size: 0.72rem;
      }

      .seat-btn.aisle-gap,
      .col-num.aisle-gap {
        margin-right: 10px;
      }
    }
  `,
})
export class SeatMapComponent {
  readonly show = input.required<ShowSummary | null>();
  readonly showTime = input.required<string>();
  readonly ticketPrice = input.required<number>();
  readonly rows = input.required<SeatRowGroup[]>();
  readonly selectedIds = input.required<string[]>();
  readonly selectedSet = input.required<Set<string>>();
  readonly ticketsSubtotal = input.required<number>();

  readonly seatToggled = output<string>();
  readonly selectionCleared = output<void>();
  readonly backToTiming = output<void>();
  readonly continueToSnacks = output<void>();

  readonly columns = SEAT_COLUMNS;
}
