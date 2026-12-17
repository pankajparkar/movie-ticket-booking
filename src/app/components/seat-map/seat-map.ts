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
    <section class="auditorium" aria-label="Interactive auditorium seat map">
      @if (show(); as activeShow) {
        <header
          class="movie-hero"
          [style.--hero-photo]="'url(' + activeShow.posterUrl + ')'"
        >
          <div class="hero-content">
            <img
              class="hero-poster"
              [src]="activeShow.posterUrl"
              [alt]="activeShow.title + ' poster'"
            />

            <div class="hero-info">
              <div class="hero-badges">
                <span class="badge-format">{{ activeShow.format }}</span>
                <span class="badge-meta">{{ activeShow.certificate }}</span>
                <span class="badge-meta">{{ activeShow.language }}</span>
                <span class="badge-rating">★ {{ activeShow.rating }}</span>
              </div>

              <h1 class="movie-heading">{{ activeShow.title }}</h1>
              <p class="movie-sub">
                {{ activeShow.auditorium }} · {{ activeShow.genre }} · {{ activeShow.duration }}
              </p>

              @if (allShows().length > 0) {
                <div class="time-pills" role="group" aria-label="Switch tonight screening time">
                  @for (item of allShows(); track item.id) {
                    <button
                      type="button"
                      class="time-chip"
                      [class.active]="item.id === activeShow.id"
                      [title]="item.title + ' (' + item.time + ')'"
                      (click)="showSelected.emit(item.id)"
                    >
                      <span class="chip-clock">{{ item.time }}</span>
                      <span class="chip-film">{{ shortTitle(item.title) }}</span>
                    </button>
                  }
                </div>
              }
            </div>

            <div class="price-callout">
              <span class="price-amount">₹{{ activeShow.price }}</span>
              <span class="per-seat">per ticket</span>
              <span class="open-count">{{ activeShow.availableSeats }} of {{ activeShow.totalSeats }} open</span>
            </div>
          </div>
        </header>
      }

      <div class="auditorium-stage">
        <div class="screen-stage" aria-hidden="true">
          <div class="screen-curve"></div>
          <span class="screen-caption">SCREEN THIS WAY · All eyes forward</span>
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
                          : 'Seat ' + seat.id + (isPrimeRow ? ' (Prime center view)' : '') + ' — ₹' + (show()?.price ?? 0)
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

        <footer class="auditorium-footer">
          <div class="legend" aria-label="Seat map legend">
            <span class="legend-item">
              <span class="swatch open"></span> Available
            </span>
            <span class="legend-item">
              <span class="swatch selected"></span> Your pick
            </span>
            <span class="legend-item">
              <span class="swatch taken"></span> Sold
            </span>
            <span class="legend-item prime-note">
              Rows C–D: Prime view
            </span>
          </div>

          <div class="selection-readout" aria-live="polite">
            @if (selectedIds().length > 0) {
              <span class="picked-text">
                Holding {{ selectedIds().length }} {{ selectedIds().length === 1 ? 'seat' : 'seats' }}:
                <strong>{{ selectedIds().join(', ') }}</strong>
              </span>
              <button type="button" class="clear-btn" (click)="selectionCleared.emit()">
                Clear all
              </button>
            } @else {
              <span class="hint-text">Click any light seat above to hold it</span>
            }
          </div>
        </footer>
      </div>
    </section>
  `,
  styles: `
    .auditorium {
      background: var(--bg-auditorium);
      color: #f8fafc;
      border-radius: var(--radius-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 16px 36px rgba(17, 22, 37, 0.16);
    }

    .movie-hero {
      position: relative;
      padding: 18px 22px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      background:
        linear-gradient(95deg, rgba(16, 21, 36, 0.94) 15%, rgba(18, 23, 38, 0.84) 60%, rgba(16, 21, 36, 0.95) 100%),
        var(--hero-photo) center 30% / cover no-repeat;
    }

    .hero-content {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .hero-poster {
      width: 72px;
      height: 102px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1.5px solid rgba(255, 255, 255, 0.24);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
    }

    .hero-info {
      flex: 1;
      min-width: 0;
    }

    .hero-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 5px;
    }

    .badge-format {
      background: #3b5bfd;
      color: #ffffff;
      font-size: 0.71rem;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 5px;
    }

    .badge-meta {
      background: rgba(255, 255, 255, 0.12);
      color: #dbe4f7;
      font-size: 0.71rem;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 5px;
    }

    .badge-rating {
      color: #fbbf24;
      font-size: 0.76rem;
      font-weight: 800;
    }

    .movie-heading {
      margin: 0;
      font-size: 1.38rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
      line-height: 1.18;
    }

    .movie-sub {
      margin: 3px 0 9px;
      font-size: 0.83rem;
      color: #b7c2dc;
      font-weight: 500;
    }

    .time-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .time-chip {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: #cbd5e1;
      border-radius: 7px;
      padding: 4px 9px;
      font-size: 0.74rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background-color 130ms ease, border-color 130ms ease;
    }

    .time-chip:hover:not(.active) {
      background: rgba(255, 255, 255, 0.13);
      border-color: rgba(255, 255, 255, 0.3);
    }

    .time-chip.active {
      background: rgba(255, 176, 32, 0.18);
      border-color: #ffb020;
      color: #ffffff;
    }

    .chip-clock {
      font-weight: 800;
    }

    .time-chip.active .chip-clock {
      color: #ffd166;
    }

    .chip-film {
      color: #94a3b8;
      font-weight: 500;
    }

    .time-chip.active .chip-film {
      color: #e2e8f0;
    }

    .price-callout {
      background: rgba(15, 20, 35, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.16);
      padding: 10px 14px;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .price-amount {
      font-size: 1.24rem;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.1;
    }

    .per-seat {
      font-size: 0.73rem;
      color: #9ba7c4;
      margin-top: 1px;
    }

    .open-count {
      margin-top: 6px;
      font-size: 0.72rem;
      font-weight: 700;
      color: #6ee7b7;
    }

    .auditorium-stage {
      padding: 18px 22px 18px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .screen-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 2px 16px 4px;
    }

    .screen-curve {
      width: min(460px, 86%);
      height: 16px;
      border-top: 4px solid #8ab0ff;
      border-radius: 50% 50% 0 0 / 100% 100% 0 0;
      background: linear-gradient(180deg, rgba(122, 162, 255, 0.32), rgba(122, 162, 255, 0));
      filter: drop-shadow(0 6px 14px rgba(96, 138, 255, 0.35));
    }

    .screen-caption {
      font-size: 0.74rem;
      font-weight: 600;
      color: #96a4c4;
      letter-spacing: 0.03em;
    }

    .seat-grid {
      display: flex;
      flex-direction: column;
      gap: 9px;
      align-items: center;
      padding: 2px 0;
      overflow-x: auto;
    }

    .col-header-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 2px;
    }

    .row-gutter {
      width: 22px;
    }

    .row-gutter-right {
      width: 44px;
    }

    .col-num {
      width: 44px;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.71rem;
      font-weight: 600;
      color: #6f7d9c;
    }

    .col-num.aisle-gap {
      margin-right: 18px;
    }

    .seat-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 3px 8px;
      border-radius: 10px;
    }

    .seat-row.prime-row {
      background: rgba(122, 162, 255, 0.06);
      outline: 1px dashed rgba(122, 162, 255, 0.18);
    }

    .row-label {
      width: 22px;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      font-weight: 700;
      color: #a9b6d3;
      user-select: none;
    }

    .row-zone {
      width: 44px;
      display: flex;
      justify-content: flex-start;
      user-select: none;
    }

    .row-label-muted {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: #677594;
      padding-left: 4px;
    }

    .prime-tag {
      font-size: 0.66rem;
      font-weight: 700;
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.18);
      border: 1px solid rgba(147, 197, 253, 0.28);
      padding: 2px 6px;
      border-radius: 5px;
    }

    .row-seats {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .seat-btn {
      width: 44px;
      height: 42px;
      border-radius: 11px 11px 6px 6px;
      border: 2px solid var(--seat-open-border);
      background: var(--seat-open-bg);
      color: var(--seat-open-ink);
      font-family: var(--font-mono);
      font-size: 0.81rem;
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
      left: 5px;
      right: 5px;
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
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.82rem;
    }

    .legend {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      color: #cbd5e1;
      font-weight: 500;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .prime-note {
      color: #93c5fd;
      font-size: 0.77rem;
      padding-left: 6px;
      border-left: 1px solid rgba(255, 255, 255, 0.15);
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
      color: #96a4c4;
    }

    .clear-btn {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 6px;
      padding: 3px 9px;
      font-size: 0.77rem;
      font-weight: 600;
      cursor: pointer;
    }

    .clear-btn:hover {
      background: rgba(255, 255, 255, 0.2);
    }

    @media (max-width: 760px) {
      .hero-content {
        flex-wrap: wrap;
      }

      .seat-btn,
      .col-num {
        width: 35px;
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
  readonly allShows = input<ShowSummary[]>([]);
  readonly rows = input.required<SeatRowGroup[]>();
  readonly selectedIds = input.required<string[]>();
  readonly selectedSet = input.required<Set<string>>();

  readonly seatToggled = output<string>();
  readonly selectionCleared = output<void>();
  readonly showSelected = output<string>();

  readonly columns = SEAT_COLUMNS;

  shortTitle(title: string): string {
    if (title.startsWith('Spider-Man')) return 'Spider-Verse';
    if (title.startsWith('The Grand')) return 'Grand Budapest';
    if (title.startsWith('Dune')) return 'Dune 2';
    return title;
  }
}
