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
          <h2 class="stub-title">Your Ticket</h2>
          @if (show(); as activeShow) {
            <span class="time-pill">{{ activeShow.time }}</span>
          }
        </div>

        @if (show(); as activeShow) {
          <div class="film-summary">
            <div class="film-name">{{ activeShow.title }}</div>
            <div class="film-place">{{ activeShow.auditorium }}</div>
          </div>
        }

        <div class="seats-box">
          <div class="field-label">Selected seats</div>
          @if (selectedSeats().length > 0) {
            <div class="seat-pills">
              @for (seatId of selectedSeats(); track seatId) {
                <span class="seat-pill">{{ seatId }}</span>
              }
            </div>
          } @else {
            <p class="empty-seats">
              No seats held yet. Pick seats on the map to start your order.
            </p>
          }
        </div>
      </div>

      <div class="perforation" aria-hidden="true">
        <span class="notch left"></span>
        <span class="dashed-line"></span>
        <span class="notch right"></span>
      </div>

      <div class="concessions-section">
        <div class="field-label">Counter snacks (optional)</div>
        <div class="snack-list">
          @for (item of concessions(); track item.id) {
            @let qty = concessionQuantities()[item.id] ?? 0;
            <label class="snack-row" [class.checked]="qty > 0">
              <input
                type="checkbox"
                [checked]="qty > 0"
                (change)="concessionToggled.emit(item.id)"
              />
              <span class="snack-info">
                <span class="snack-name">{{ item.name }}</span>
                <span class="snack-price">₹{{ item.price }}</span>
              </span>
            </label>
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
          <span>Total</span>
          <span>₹{{ grandTotal() }}</span>
        </div>

        <div class="session-card">
          <span>Paying as <strong>{{ user().name }}</strong></span>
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
            Select seats to continue
          }
        </button>
      </div>

      @if (confirmedBooking(); as booking) {
        <div class="confirmed-pass" role="status" aria-live="polite">
          <div class="pass-top">
            <span class="pass-badge">Confirmed</span>
            <span class="pass-ref">{{ booking.bookingRef }}</span>
          </div>
          <div class="pass-details">
            <strong>{{ booking.showTitle }}</strong> · {{ booking.showTime }}
          </div>
          <div class="pass-seats">
            Seats: <strong>{{ booking.seatIds.join(', ') }}</strong> · Paid ₹{{ booking.totalAmount }}
          </div>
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
      padding: 18px 18px 14px;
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
      font-size: 1.05rem;
      font-weight: 700;
    }

    .time-pill {
      background: var(--accent-cobalt-soft);
      color: var(--accent-cobalt);
      font-size: 0.8rem;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .film-name {
      font-size: 0.96rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .film-place {
      font-size: 0.82rem;
      color: var(--ink-secondary);
      margin-top: 2px;
    }

    .field-label {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--ink-muted);
      margin-bottom: 6px;
    }

    .seat-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .seat-pill {
      font-family: var(--font-mono);
      font-size: 0.86rem;
      font-weight: 700;
      background: #fff3d6;
      color: #6b4000;
      border: 1.5px solid #f5b841;
      padding: 4px 10px;
      border-radius: 8px;
    }

    .empty-seats {
      margin: 0;
      font-size: 0.83rem;
      line-height: 1.45;
      color: var(--ink-muted);
      background: var(--bg-page);
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      border: 1px dashed var(--border-strong);
    }

    .perforation {
      position: relative;
      height: 20px;
      display: flex;
      align-items: center;
    }

    .dashed-line {
      width: 100%;
      border-top: 2px dashed var(--border-light);
    }

    .notch {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      position: absolute;
      top: 1px;
    }

    .notch.left {
      left: -10px;
    }

    .notch.right {
      right: -10px;
    }

    .concessions-section {
      padding: 6px 18px 14px;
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
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
      cursor: pointer;
      font-size: 0.83rem;
      transition: background-color 120ms ease, border-color 120ms ease;
    }

    .snack-row.checked {
      background: #f5f7ff;
      border-color: var(--accent-cobalt);
    }

    .snack-row input {
      accent-color: var(--accent-cobalt);
      width: 15px;
      height: 15px;
      margin: 0;
    }

    .snack-info {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .snack-name {
      font-weight: 600;
      color: var(--ink-primary);
    }

    .snack-price {
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .totals-section {
      padding: 14px 18px 18px;
      background: #fafbfe;
      border-top: 1px solid var(--border-light);
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .line-item {
      display: flex;
      justify-content: space-between;
      font-size: 0.84rem;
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
      font-size: 1.08rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .session-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.78rem;
      color: var(--ink-secondary);
      padding: 7px 10px;
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-sm);
    }

    .card-pill {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--ink-primary);
    }

    .pay-cta {
      margin-top: 4px;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 10px;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 140ms ease;
    }

    .pay-cta:hover:not(:disabled) {
      background: var(--accent-cobalt-hover);
    }

    .pay-cta:disabled {
      background: #c8d0e3;
      color: #67728c;
      cursor: not-allowed;
    }

    .confirmed-pass {
      margin: 0 18px 18px;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background: var(--status-emerald-soft);
      border: 1.5px solid #86efac;
      color: #064e3b;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.83rem;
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

  readonly concessionToggled = output<string>();
  readonly reviewPaymentClicked = output<void>();
}
