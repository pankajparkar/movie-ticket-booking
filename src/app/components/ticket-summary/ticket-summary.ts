import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  ConcessionItem,
  ConfirmedBooking,
  SelectedConcessionLine,
  SessionUser,
  ShowSummary,
} from '../../models/cinema.models';

@Component({
  selector: 'app-ticket-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="ticket-card" aria-label="Booking summary">
      <div class="ticket-top">
        <div class="stub-header">
          <h2 class="stub-title">Booking Summary</h2>
          @if (show(); as activeShow) {
            <span class="time-pill">{{ activeShow.time }}</span>
          }
        </div>

        @if (show(); as activeShow) {
          <div class="film-summary">
            <img
              class="stub-poster"
              [src]="activeShow.posterUrl"
              [alt]="activeShow.title + ' poster'"
            />
            <div class="film-meta">
              <div class="film-name">{{ activeShow.title }}</div>
              <div class="film-place">{{ activeShow.auditorium }}</div>
              <div class="film-sub">{{ activeShow.language }} · {{ activeShow.certificate }}</div>
            </div>
          </div>
        }

        <div class="seats-box">
          <div class="field-head">
            <span class="field-label">Selected seats ({{ selectedSeats().length }})</span>
            @if (selectedSeats().length > 0) {
              <span class="seat-rate">₹{{ show()?.price ?? 0 }} each</span>
            }
          </div>

          @if (selectedSeats().length > 0) {
            <div class="seat-pills">
              @for (seatId of selectedSeats(); track seatId) {
                <button
                  type="button"
                  class="seat-pill"
                  [title]="'Remove seat ' + seatId"
                  (click)="seatRemoved.emit(seatId)"
                >
                  <span>{{ seatId }}</span>
                  <span class="pill-remove" aria-hidden="true">×</span>
                </button>
              }
            </div>
          } @else {
            <div class="empty-seats">
              <span class="empty-title">No seats picked yet</span>
              <span class="empty-hint">Click open seats on the auditorium map to hold them.</span>
            </div>
          }
        </div>
      </div>

      <div class="perforation" aria-hidden="true">
        <span class="notch left"></span>
        <span class="dashed-line"></span>
        <span class="notch right"></span>
      </div>

      <div class="concessions-section">
        <div class="field-label">Add cinema snacks (optional)</div>
        <div class="snack-list">
          @for (item of concessions(); track item.id) {
            @let qty = concessionQuantities()[item.id] ?? 0;
            <div class="snack-row" [class.checked]="qty > 0">
              <img class="snack-img" [src]="item.imageUrl" [alt]="item.name" />

              <div class="snack-info">
                <div class="snack-name">{{ item.name }}</div>
                <div class="snack-desc">{{ item.description }}</div>
                <div class="snack-price">₹{{ item.price }}</div>
              </div>

              @if (qty === 0) {
                <button
                  type="button"
                  class="add-snack-btn"
                  (click)="concessionQuantityChanged.emit({ id: item.id, quantity: 1 })"
                >
                  + Add
                </button>
              } @else {
                <div class="qty-stepper" [attr.aria-label]="item.name + ' quantity'">
                  <button
                    type="button"
                    class="step-btn"
                    aria-label="Decrease quantity"
                    (click)="concessionQuantityChanged.emit({ id: item.id, quantity: qty - 1 })"
                  >
                    −
                  </button>
                  <span class="qty-val">{{ qty }}</span>
                  <button
                    type="button"
                    class="step-btn"
                    aria-label="Increase quantity"
                    (click)="concessionQuantityChanged.emit({ id: item.id, quantity: qty + 1 })"
                  >
                    +
                  </button>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <div class="totals-section">
        <div class="line-item">
          <span>Tickets ({{ selectedSeats().length }} × ₹{{ show()?.price ?? 0 }})</span>
          <span>₹{{ ticketsSubtotal() }}</span>
        </div>

        @for (addon of selectedConcessions(); track addon.item.id) {
          <div class="line-item addon">
            <span>{{ addon.item.name }} × {{ addon.quantity }}</span>
            <span>₹{{ addon.lineTotal }}</span>
          </div>
        }

        <div class="grand-total">
          <span>Total payable</span>
          <span>₹{{ grandTotal() }}</span>
        </div>

        <div class="session-card">
          <span>Signed in as <strong>{{ user().name }}</strong></span>
          <span class="card-pill">{{ user().paymentMethod.label }}</span>
        </div>

        <button
          type="button"
          class="pay-cta"
          [disabled]="selectedSeats().length === 0"
          (click)="reviewPaymentClicked.emit()"
        >
          @if (selectedSeats().length > 0) {
            Review & Pay ₹{{ grandTotal() }}
          } @else {
            Pick seats on the map first
          }
        </button>
      </div>

      @if (confirmedBooking(); as booking) {
        <div class="confirmed-pass" role="status" aria-live="polite">
          <div class="pass-top">
            <span class="pass-badge">✓ E-Ticket Confirmed</span>
            <span class="pass-ref">{{ booking.bookingRef }}</span>
          </div>
          <div class="pass-details">
            <strong>{{ booking.showTitle }}</strong> · {{ booking.showTime }}
          </div>
          <div class="pass-place">{{ booking.auditorium }}</div>
          <div class="pass-seats">
            Seats: <strong>{{ booking.seatIds.join(', ') }}</strong> · Paid ₹{{ booking.totalAmount }}
          </div>
          <div class="barcode" aria-hidden="true"></div>
        </div>
      }
    </aside>
  `,
  styles: `
    .ticket-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .ticket-top {
      padding: 16px 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .stub-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .stub-title {
      margin: 0;
      font-size: 1.02rem;
      font-weight: 800;
    }

    .time-pill {
      background: var(--accent-cobalt-soft);
      color: var(--accent-cobalt);
      font-size: 0.78rem;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .film-summary {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 9px;
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
    }

    .stub-poster {
      width: 46px;
      height: 64px;
      border-radius: 6px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .film-meta {
      min-width: 0;
    }

    .film-name {
      font-size: 0.92rem;
      font-weight: 800;
      color: var(--ink-primary);
      line-height: 1.2;
    }

    .film-place {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--ink-secondary);
      margin-top: 2px;
    }

    .film-sub {
      font-size: 0.72rem;
      color: var(--ink-muted);
      margin-top: 2px;
    }

    .field-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    .field-label {
      font-size: 0.77rem;
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .seat-rate {
      font-size: 0.74rem;
      color: var(--ink-muted);
      font-weight: 600;
    }

    .seat-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .seat-pill {
      font-family: var(--font-mono);
      font-size: 0.84rem;
      font-weight: 700;
      background: #fff3d6;
      color: #6b4000;
      border: 1.5px solid #f5b841;
      padding: 4px 9px;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background-color 120ms ease;
    }

    .seat-pill:hover {
      background: #ffe7b3;
    }

    .pill-remove {
      font-size: 0.92rem;
      line-height: 1;
      color: #9a5b00;
    }

    .empty-seats {
      display: flex;
      flex-direction: column;
      gap: 2px;
      background: var(--bg-page);
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      border: 1px dashed var(--border-strong);
    }

    .empty-title {
      font-size: 0.81rem;
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .empty-hint {
      font-size: 0.75rem;
      color: var(--ink-muted);
      line-height: 1.38;
    }

    .perforation {
      position: relative;
      height: 18px;
      display: flex;
      align-items: center;
    }

    .dashed-line {
      width: 100%;
      border-top: 2px dashed var(--border-light);
    }

    .notch {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      position: absolute;
      top: 1px;
    }

    .notch.left {
      left: -9px;
    }

    .notch.right {
      right: -9px;
    }

    .concessions-section {
      padding: 4px 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .snack-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .snack-row {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 9px;
      border-radius: 10px;
      border: 1px solid var(--border-light);
      transition: background-color 120ms ease, border-color 120ms ease;
    }

    .snack-row.checked {
      background: #f5f7ff;
      border-color: var(--accent-cobalt);
    }

    .snack-img {
      width: 42px;
      height: 42px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      background: var(--bg-subtle);
    }

    .snack-info {
      flex: 1;
      min-width: 0;
    }

    .snack-name {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--ink-primary);
      line-height: 1.2;
    }

    .snack-desc {
      font-size: 0.7rem;
      color: var(--ink-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    .snack-price {
      font-size: 0.76rem;
      font-weight: 800;
      color: var(--ink-secondary);
      margin-top: 2px;
    }

    .add-snack-btn {
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--accent-cobalt);
      font-size: 0.76rem;
      font-weight: 800;
      padding: 5px 10px;
      border-radius: 7px;
      cursor: pointer;
      white-space: nowrap;
    }

    .add-snack-btn:hover {
      border-color: var(--accent-cobalt);
      background: var(--accent-cobalt-soft);
    }

    .qty-stepper {
      display: inline-flex;
      align-items: center;
      border-radius: 7px;
      border: 1px solid var(--accent-cobalt);
      background: #ffffff;
      overflow: hidden;
      flex-shrink: 0;
    }

    .step-btn {
      border: 0;
      background: transparent;
      color: var(--accent-cobalt);
      font-weight: 800;
      font-size: 0.88rem;
      width: 24px;
      height: 26px;
      cursor: pointer;
    }

    .step-btn:hover {
      background: var(--accent-cobalt-soft);
    }

    .qty-val {
      font-size: 0.78rem;
      font-weight: 800;
      min-width: 18px;
      text-align: center;
      color: var(--ink-primary);
    }

    .totals-section {
      padding: 12px 16px 16px;
      background: #fafbfe;
      border-top: 1px solid var(--border-light);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .line-item {
      display: flex;
      justify-content: space-between;
      font-size: 0.82rem;
      color: var(--ink-secondary);
    }

    .line-item.addon {
      color: var(--status-amber-warn);
      font-weight: 600;
    }

    .grand-total {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding-top: 8px;
      border-top: 1px solid var(--border-light);
      font-size: 1.06rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .session-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.76rem;
      color: var(--ink-secondary);
      padding: 6px 9px;
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-sm);
    }

    .card-pill {
      font-family: var(--font-mono);
      font-size: 0.73rem;
      font-weight: 600;
      color: var(--ink-primary);
    }

    .pay-cta {
      margin-top: 2px;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 10px;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.94rem;
      font-weight: 800;
      cursor: pointer;
      transition: background-color 140ms ease;
    }

    .pay-cta:hover:not(:disabled) {
      background: var(--accent-cobalt-hover);
    }

    .pay-cta:disabled {
      background: #c8d0e3;
      color: #5e6a85;
      cursor: not-allowed;
    }

    .confirmed-pass {
      margin: 0 16px 16px;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background: var(--status-emerald-soft);
      border: 1.5px solid #6ee7b7;
      color: #064e3b;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.81rem;
    }

    .pass-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .pass-badge {
      font-weight: 800;
      color: var(--status-emerald);
    }

    .pass-ref {
      font-family: var(--font-mono);
      font-weight: 700;
    }

    .pass-place {
      font-size: 0.74rem;
      color: #047857;
    }

    .barcode {
      margin-top: 6px;
      height: 18px;
      border-radius: 3px;
      opacity: 0.65;
      background: repeating-linear-gradient(
        90deg,
        #064e3b 0 2px,
        transparent 2px 5px,
        #064e3b 5px 6px,
        transparent 6px 9px,
        #064e3b 9px 13px,
        transparent 13px 16px
      );
    }
  `,
})
export class TicketSummaryComponent {
  readonly show = input.required<ShowSummary | null>();
  readonly user = input.required<SessionUser>();
  readonly selectedSeats = input.required<string[]>();
  readonly concessions = input.required<ConcessionItem[]>();
  readonly concessionQuantities = input.required<Record<string, number>>();
  readonly selectedConcessions = input.required<SelectedConcessionLine[]>();
  readonly ticketsSubtotal = input.required<number>();
  readonly grandTotal = input.required<number>();
  readonly confirmedBooking = input.required<ConfirmedBooking | null>();

  readonly seatRemoved = output<string>();
  readonly concessionQuantityChanged = output<{ id: string; quantity: number }>();
  readonly reviewPaymentClicked = output<void>();
}
