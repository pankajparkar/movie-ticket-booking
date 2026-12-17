import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  ConcessionItem,
  ConfirmedBooking,
  SelectedConcessionLine,
  SessionUser,
  ShowSummary,
} from '../../models/cinema.models';

@Component({
  selector: 'app-payment-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="payment-shell" aria-label="Step 2: Review order and confirm payment">
      @if (confirmedBooking(); as booking) {
        <div class="confirmed-card" role="status" aria-live="polite">
          <div class="confirmed-header">
            <span class="check-circle" aria-hidden="true">✓</span>
            <div>
              <h2>E-Ticket Confirmed</h2>
              <p>Reference <code>{{ booking.bookingRef }}</code> · Charged to {{ booking.chargedTo }}</p>
            </div>
          </div>

          <div class="pass-body">
            @if (show(); as activeShow) {
              <img class="pass-poster" [src]="activeShow.posterUrl" [alt]="booking.showTitle" />
            }
            <div class="pass-grid">
              <div>
                <span class="field-k">Movie</span>
                <strong>{{ booking.showTitle }}</strong>
              </div>
              <div>
                <span class="field-k">Showtime</span>
                <strong>{{ booking.showTime }}</strong>
              </div>
              <div>
                <span class="field-k">Auditorium</span>
                <strong>{{ booking.auditorium }}</strong>
              </div>
              <div>
                <span class="field-k">Seats</span>
                <strong class="mono">{{ booking.seatIds.join(', ') }}</strong>
              </div>
              <div>
                <span class="field-k">Booked by</span>
                <strong>{{ booking.bookedBy }}</strong>
              </div>
              <div>
                <span class="field-k">Total paid</span>
                <strong>₹{{ booking.totalAmount }}</strong>
              </div>
            </div>
          </div>

          <div class="barcode" aria-hidden="true"></div>

          <div class="confirmed-actions">
            <button type="button" class="btn-outline" (click)="backToSeatsClicked.emit()">
              Book more seats for this show
            </button>
            <button type="button" class="btn-primary" (click)="browseMoviesClicked.emit()">
              Browse all movies
            </button>
          </div>
        </div>
      } @else if (show(); as activeShow) {
        @if (awaitingAgentConfirm()) {
          <div class="confirm-gate-banner" role="alert">
            <strong>Confirm ticket payment</strong> — An agent opened checkout via
            <code>confirm_payment</code>. Verify your seats and add-ons below before paying.
          </div>
        }

        <div class="checkout-columns">
          <div class="snacks-panel">
            <div class="panel-head">
              <h3>Add Cinema Snacks</h3>
              <span>Optional counter pickup</span>
            </div>

            <div class="snack-list">
              @for (item of concessions(); track item.id) {
                @let qty = concessionQuantities()[item.id] ?? 0;
                <div class="snack-card" [class.selected]="qty > 0">
                  <img class="snack-photo" [src]="item.imageUrl" [alt]="item.name" />
                  <div class="snack-copy">
                    <div class="snack-title">{{ item.name }}</div>
                    <div class="snack-desc">{{ item.description }}</div>
                    <div class="snack-price">₹{{ item.price }}</div>
                  </div>

                  @if (qty === 0) {
                    <button
                      type="button"
                      class="add-btn"
                      (click)="concessionQuantityChanged.emit({ id: item.id, quantity: 1 })"
                    >
                      + Add
                    </button>
                  } @else {
                    <div class="stepper">
                      <button
                        type="button"
                        aria-label="Decrease snack quantity"
                        (click)="concessionQuantityChanged.emit({ id: item.id, quantity: qty - 1 })"
                      >
                        −
                      </button>
                      <span>{{ qty }}</span>
                      <button
                        type="button"
                        aria-label="Increase snack quantity"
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

          <div class="summary-panel">
            <h3>Payment Summary</h3>

            <div class="movie-recap">
              <img class="recap-poster" [src]="activeShow.posterUrl" [alt]="activeShow.title" />
              <div>
                <div class="recap-title">{{ activeShow.title }}</div>
                <div class="recap-sub">{{ activeShow.time }} · {{ activeShow.auditorium }}</div>
                <div class="recap-sub">{{ activeShow.language }} · {{ activeShow.format }}</div>
              </div>
            </div>

            <div class="line-list">
              <div class="line-row">
                <div>
                  <span class="row-title">Seats ({{ seatIds().length }})</span>
                  <div class="seat-badges">
                    @for (id of seatIds(); track id) {
                      <span class="seat-badge">{{ id }}</span>
                    }
                    <button type="button" class="edit-link" (click)="backToSeatsClicked.emit()">
                      Change seats
                    </button>
                  </div>
                </div>
                <span class="row-amt">₹{{ ticketsSubtotal() }}</span>
              </div>

              @if (selectedConcessions().length > 0) {
                @for (line of selectedConcessions(); track line.item.id) {
                  <div class="line-row addon-highlight">
                    <span>Add-on: {{ line.item.name }} × {{ line.quantity }}</span>
                    <span class="row-amt">₹{{ line.lineTotal }}</span>
                  </div>
                }
              } @else {
                <div class="line-row muted">
                  <span>Snacks</span>
                  <span>None added</span>
                </div>
              }

              <div class="line-row total-row">
                <span>Total payable</span>
                <span class="grand-total">₹{{ grandTotal() }}</span>
              </div>
            </div>

            <div class="payment-method-box">
              <div>
                <div class="pm-label">Signed-in member</div>
                <div class="pm-user">{{ user().name }} ({{ user().tier }})</div>
              </div>
              <span class="pm-card">{{ user().paymentMethod.label }}</span>
            </div>

            <div class="checkout-actions">
              @if (awaitingAgentConfirm()) {
                <button
                  type="button"
                  class="btn-outline"
                  [disabled]="submitting()"
                  (click)="paymentCancelled.emit()"
                >
                  Cancel
                </button>
              } @else {
                <button
                  type="button"
                  class="btn-outline"
                  [disabled]="submitting()"
                  (click)="backToSeatsClicked.emit()"
                >
                  Back to Seats
                </button>
              }

              <button
                type="button"
                class="btn-pay"
                [disabled]="submitting() || seatIds().length === 0"
                (click)="paymentConfirmed.emit()"
              >
                @if (submitting()) {
                  Processing...
                } @else {
                  Confirm & Pay ₹{{ grandTotal() }}
                }
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .payment-shell {
      max-width: 940px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .confirm-gate-banner {
      padding: 12px 16px;
      border-radius: var(--radius-md);
      background: #fff8e6;
      border: 1.5px solid #f59e0b;
      color: #78350f;
      font-size: 0.88rem;
    }

    .confirm-gate-banner code {
      font-family: var(--font-mono);
      font-weight: 700;
    }

    .checkout-columns {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 390px;
      gap: 18px;
      align-items: start;
    }

    .snacks-panel,
    .summary-panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .panel-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }

    .snacks-panel h3,
    .summary-panel h3 {
      margin: 0;
      font-size: 1.06rem;
      font-weight: 800;
    }

    .panel-head span {
      font-size: 0.78rem;
      color: var(--ink-muted);
      font-weight: 600;
    }

    .snack-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .snack-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1.5px solid var(--border-light);
      transition: border-color 120ms ease, background-color 120ms ease;
    }

    .snack-card.selected {
      border-color: var(--accent-cobalt);
      background: #f6f8ff;
    }

    .snack-photo {
      width: 54px;
      height: 54px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .snack-copy {
      flex: 1;
      min-width: 0;
    }

    .snack-title {
      font-size: 0.88rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .snack-desc {
      font-size: 0.76rem;
      color: var(--ink-muted);
      margin-top: 2px;
    }

    .snack-price {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ink-secondary);
      margin-top: 3px;
    }

    .add-btn {
      border: 1.5px solid var(--border-strong);
      background: #ffffff;
      color: var(--accent-cobalt);
      font-size: 0.8rem;
      font-weight: 800;
      padding: 6px 13px;
      border-radius: 8px;
      cursor: pointer;
    }

    .add-btn:hover {
      border-color: var(--accent-cobalt);
      background: var(--accent-cobalt-soft);
    }

    .stepper {
      display: inline-flex;
      align-items: center;
      border: 1.5px solid var(--accent-cobalt);
      border-radius: 8px;
      background: #ffffff;
      overflow: hidden;
    }

    .stepper button {
      border: 0;
      background: transparent;
      color: var(--accent-cobalt);
      width: 28px;
      height: 30px;
      font-size: 0.95rem;
      font-weight: 800;
      cursor: pointer;
    }

    .stepper span {
      min-width: 20px;
      text-align: center;
      font-size: 0.82rem;
      font-weight: 800;
    }

    .movie-recap {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      border-radius: 12px;
    }

    .recap-poster {
      width: 50px;
      height: 70px;
      border-radius: 7px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .recap-title {
      font-size: 0.96rem;
      font-weight: 800;
    }

    .recap-sub {
      font-size: 0.78rem;
      color: var(--ink-secondary);
      margin-top: 2px;
    }

    .line-list {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }

    .line-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      font-size: 0.86rem;
    }

    .line-row.muted {
      color: var(--ink-muted);
    }

    .row-title {
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .row-amt {
      font-weight: 800;
      color: var(--ink-primary);
    }

    .seat-badges {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }

    .seat-badge {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      font-weight: 700;
      background: #fff3d6;
      color: #6b4000;
      border: 1px solid #f5b841;
      padding: 2px 8px;
      border-radius: 6px;
    }

    .edit-link {
      border: 0;
      background: transparent;
      color: var(--accent-cobalt);
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
      padding: 0 4px;
    }

    .addon-highlight {
      background: var(--status-amber-soft);
      color: var(--status-amber-warn);
      font-weight: 700;
      padding: 7px 10px;
      border-radius: 8px;
    }

    .total-row {
      align-items: baseline;
      padding-top: 12px;
      border-top: 1px solid var(--border-light);
      font-size: 0.96rem;
      font-weight: 800;
    }

    .grand-total {
      font-size: 1.28rem;
      font-weight: 800;
      color: var(--accent-cobalt);
    }

    .payment-method-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      border-radius: 10px;
    }

    .pm-label {
      font-size: 0.71rem;
      color: var(--ink-muted);
      font-weight: 600;
    }

    .pm-user {
      font-size: 0.82rem;
      font-weight: 700;
    }

    .pm-card {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 700;
      background: #ffffff;
      border: 1px solid var(--border-light);
      padding: 4px 8px;
      border-radius: 6px;
    }

    .checkout-actions {
      display: flex;
      gap: 10px;
      margin-top: 4px;
    }

    .btn-outline {
      padding: 11px 16px;
      border-radius: 10px;
      border: 1px solid var(--border-strong);
      background: #ffffff;
      color: var(--ink-primary);
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-pay,
    .btn-primary {
      flex: 1;
      padding: 12px 18px;
      border-radius: 10px;
      border: 0;
      background: var(--accent-cobalt);
      color: #ffffff;
      font-size: 0.94rem;
      font-weight: 800;
      cursor: pointer;
    }

    .btn-pay:hover:not(:disabled),
    .btn-primary:hover {
      background: var(--accent-cobalt-hover);
    }

    .confirmed-card {
      max-width: 620px;
      margin: 8px auto;
      background: var(--bg-surface);
      border: 1.5px solid #6ee7b7;
      border-radius: var(--radius-lg);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      box-shadow: 0 14px 32px rgba(15, 157, 104, 0.1);
    }

    .confirmed-header {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .check-circle {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: var(--status-emerald-soft);
      color: var(--status-emerald);
      font-size: 1.25rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .confirmed-header h2 {
      margin: 0;
      font-size: 1.24rem;
      font-weight: 800;
      color: #064e3b;
    }

    .confirmed-header p {
      margin: 3px 0 0;
      font-size: 0.84rem;
      color: var(--ink-secondary);
    }

    .confirmed-header code {
      font-family: var(--font-mono);
      font-weight: 800;
      color: var(--ink-primary);
    }

    .pass-body {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px;
      background: var(--bg-page);
      border-radius: 12px;
      border: 1px solid var(--border-light);
    }

    .pass-poster {
      width: 68px;
      height: 96px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .pass-grid {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 14px;
      font-size: 0.85rem;
    }

    .field-k {
      display: block;
      font-size: 0.72rem;
      color: var(--ink-muted);
      font-weight: 600;
    }

    .mono {
      font-family: var(--font-mono);
    }

    .barcode {
      height: 24px;
      border-radius: 4px;
      opacity: 0.65;
      background: repeating-linear-gradient(
        90deg,
        #111625 0 2px,
        transparent 2px 5px,
        #111625 5px 6px,
        transparent 6px 9px,
        #111625 9px 13px,
        transparent 13px 16px
      );
    }

    .confirmed-actions {
      display: flex;
      gap: 10px;
    }

    @media (max-width: 840px) {
      .checkout-columns {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class PaymentStepComponent {
  readonly show = input.required<ShowSummary | null>();
  readonly user = input.required<SessionUser>();
  readonly seatIds = input.required<string[]>();
  readonly concessions = input.required<ConcessionItem[]>();
  readonly concessionQuantities = input.required<Record<string, number>>();
  readonly selectedConcessions = input.required<SelectedConcessionLine[]>();
  readonly ticketsSubtotal = input.required<number>();
  readonly grandTotal = input.required<number>();
  readonly submitting = input.required<boolean>();
  readonly awaitingAgentConfirm = input.required<boolean>();
  readonly confirmedBooking = input.required<ConfirmedBooking | null>();

  readonly concessionQuantityChanged = output<{ id: string; quantity: number }>();
  readonly backToSeatsClicked = output<void>();
  readonly paymentConfirmed = output<void>();
  readonly paymentCancelled = output<void>();
  readonly browseMoviesClicked = output<void>();
}
