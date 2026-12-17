import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  SelectedConcessionLine,
  SessionUser,
  ShowSummary,
} from '../../models/cinema.models';

@Component({
  selector: 'app-payment-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open() && show(); as activeShow) {
      <div class="backdrop" (click)="cancelled.emit()">
        <div
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-payment-heading"
          (click)="$event.stopPropagation()"
        >
          <header class="dialog-header">
            <img
              class="modal-poster"
              [src]="activeShow.posterUrl"
              [alt]="activeShow.title + ' poster'"
            />
            <div>
              <h2 id="confirm-payment-heading">Confirm ticket payment</h2>
              <p class="dialog-sub">
                Review seats and add-ons before charging your saved card.
              </p>
            </div>
          </header>

          <div class="order-box">
            <div class="order-row">
              <span class="label">Screening</span>
              <span class="value">{{ activeShow.title }} · {{ activeShow.time }}</span>
            </div>
            <div class="order-row">
              <span class="label">Auditorium</span>
              <span class="value">{{ activeShow.auditorium }}</span>
            </div>
            <div class="order-row">
              <span class="label">Seats ({{ seatIds().length }})</span>
              <span class="value mono">{{ seatIds().join(', ') }}</span>
            </div>
            <div class="order-row">
              <span class="label">Tickets subtotal</span>
              <span class="value">₹{{ ticketsSubtotal() }}</span>
            </div>

            @if (selectedConcessions().length > 0) {
              @for (line of selectedConcessions(); track line.item.id) {
                <div class="order-row addon-highlight">
                  <span class="label">Add-on: {{ line.item.name }} × {{ line.quantity }}</span>
                  <span class="value">₹{{ line.lineTotal }}</span>
                </div>
              }
            } @else {
              <div class="order-row">
                <span class="label">Cinema snacks</span>
                <span class="value muted">None added</span>
              </div>
            }

            <div class="order-row total-row">
              <span class="label">Charge to {{ user().paymentMethod.label }}</span>
              <span class="total-amount">₹{{ grandTotal() }}</span>
            </div>
          </div>

          <footer class="dialog-actions">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="submitting()"
              (click)="cancelled.emit()"
            >
              Cancel
            </button>
            <button
              type="button"
              class="btn-primary"
              [disabled]="submitting()"
              (click)="confirmed.emit()"
            >
              @if (submitting()) {
                Confirming...
              } @else {
                Pay ₹{{ grandTotal() }}
              }
            </button>
          </footer>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 20, 34, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 100;
    }

    .dialog {
      width: min(470px, 100%);
      background: var(--bg-surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      box-shadow: 0 24px 54px rgba(10, 14, 26, 0.34);
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .dialog-header {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .modal-poster {
      width: 52px;
      height: 72px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(17, 22, 37, 0.2);
    }

    .dialog-header h2 {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .dialog-sub {
      margin: 4px 0 0;
      font-size: 0.84rem;
      color: var(--ink-secondary);
    }

    .order-box {
      background: var(--bg-page);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .order-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      font-size: 0.87rem;
    }

    .label {
      color: var(--ink-secondary);
      font-weight: 500;
    }

    .value {
      color: var(--ink-primary);
      font-weight: 700;
      text-align: right;
    }

    .value.mono {
      font-family: var(--font-mono);
    }

    .value.muted {
      color: var(--ink-muted);
      font-weight: 500;
    }

    .addon-highlight {
      background: var(--status-amber-soft);
      padding: 6px 8px;
      border-radius: 6px;
      margin: 0 -8px;
    }

    .addon-highlight .label,
    .addon-highlight .value {
      color: var(--status-amber-warn);
      font-weight: 700;
    }

    .total-row {
      padding-top: 10px;
      border-top: 1px solid var(--border-strong);
      margin-top: 2px;
    }

    .total-row .label {
      color: var(--ink-primary);
      font-weight: 700;
    }

    .total-amount {
      font-size: 1.2rem;
      font-weight: 800;
      color: var(--accent-cobalt);
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .btn-secondary,
    .btn-primary {
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 0.92rem;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-secondary {
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      color: var(--ink-primary);
    }

    .btn-primary {
      background: var(--accent-cobalt);
      border: 0;
      color: #ffffff;
    }

    .btn-primary:hover:not(:disabled) {
      background: var(--accent-cobalt-hover);
    }
  `,
})
export class PaymentModalComponent {
  readonly open = input.required<boolean>();
  readonly submitting = input.required<boolean>();
  readonly show = input.required<ShowSummary | null>();
  readonly user = input.required<SessionUser>();
  readonly seatIds = input.required<string[]>();
  readonly selectedConcessions = input.required<SelectedConcessionLine[]>();
  readonly ticketsSubtotal = input.required<number>();
  readonly grandTotal = input.required<number>();

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onEscape(): void {
    if (this.open() && !this.submitting()) {
      this.cancelled.emit();
    }
  }
}
