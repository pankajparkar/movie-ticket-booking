import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ConcessionItem, SelectedConcessionLine } from '../../models/cinema.models';

@Component({
  selector: 'app-snacks-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="snacks-shell" aria-label="Step 3: Add Cinema Snacks">
      <header class="snacks-header">
        <div>
          <h2 class="snacks-title">Add Cinema Snacks</h2>
          <p class="snacks-sub">
            Fresh counter combos ready before your show starts — or skip straight to payment
          </p>
        </div>

        <span class="optional-tag">Optional step</span>
      </header>

      <div class="snacks-grid">
        @for (item of concessions(); track item.id) {
          @let qty = concessionQuantities()[item.id] ?? 0;
          <article class="snack-card" [class.selected]="qty > 0">
            <img class="snack-img" [src]="item.imageUrl" [alt]="item.name" />

            <div class="snack-body">
              <div class="snack-name">{{ item.name }}</div>
              <p class="snack-desc">{{ item.description }}</p>

              <div class="snack-bottom">
                <span class="snack-price">₹{{ item.price }}</span>

                @if (qty === 0) {
                  <button
                    type="button"
                    class="add-btn"
                    (click)="concessionQuantityChanged.emit({ id: item.id, quantity: 1 })"
                  >
                    + Add
                  </button>
                } @else {
                  <div class="stepper" [attr.aria-label]="item.name + ' quantity'">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      (click)="concessionQuantityChanged.emit({ id: item.id, quantity: qty - 1 })"
                    >
                      −
                    </button>
                    <span>{{ qty }}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      (click)="concessionQuantityChanged.emit({ id: item.id, quantity: qty + 1 })"
                    >
                      +
                    </button>
                  </div>
                }
              </div>
            </div>
          </article>
        }
      </div>

      <footer class="snacks-footer">
        <button type="button" class="btn-back" (click)="backToSeats.emit()">
          ← Back to Seat Selection
        </button>

        <div class="cta-right">
          <div class="running-totals">
            <span>Tickets ({{ seatIds().length }}): ₹{{ ticketsSubtotal() }}</span>
            @if (selectedConcessions().length > 0) {
              <span>+ Snacks: ₹{{ concessionsSubtotal() }}</span>
            }
          </div>

          <button type="button" class="btn-continue" (click)="continueToPayment.emit()">
            @if (selectedConcessions().length > 0) {
              Continue to Payment · ₹{{ grandTotal() }}
            } @else {
              Skip Snacks & Continue to Payment
            }
          </button>
        </div>
      </footer>
    </section>
  `,
  styles: `
    .snacks-shell {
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

    .snacks-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .snacks-title {
      margin: 0;
      font-size: 1.18rem;
      font-weight: 800;
    }

    .snacks-sub {
      margin: 4px 0 0;
      font-size: 0.86rem;
      color: var(--ink-secondary);
    }

    .optional-tag {
      font-size: 0.76rem;
      font-weight: 700;
      padding: 5px 11px;
      border-radius: 999px;
      background: var(--bg-subtle);
      color: var(--ink-secondary);
    }

    .snacks-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 16px;
    }

    .snack-card {
      border: 2px solid var(--border-light);
      border-radius: 14px;
      background: var(--bg-page);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: border-color 130ms ease, background-color 130ms ease, box-shadow 130ms ease;
    }

    .snack-card.selected {
      border-color: var(--accent-cobalt);
      background: #f5f7ff;
      box-shadow: 0 8px 20px rgba(35, 70, 232, 0.1);
    }

    .snack-img {
      width: 100%;
      height: 155px;
      object-fit: cover;
      background: var(--bg-subtle);
    }

    .snack-body {
      padding: 14px 16px 16px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
    }

    .snack-name {
      font-size: 0.98rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .snack-desc {
      margin: 0;
      font-size: 0.81rem;
      color: var(--ink-secondary);
      line-height: 1.4;
    }

    .snack-bottom {
      margin-top: 6px;
      padding-top: 10px;
      border-top: 1px solid var(--border-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .snack-price {
      font-size: 1rem;
      font-weight: 800;
      color: var(--ink-primary);
    }

    .add-btn {
      border: 1.5px solid var(--border-strong);
      background: #ffffff;
      color: var(--accent-cobalt);
      font-size: 0.82rem;
      font-weight: 800;
      padding: 7px 16px;
      border-radius: 9px;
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
      border-radius: 9px;
      background: #ffffff;
      overflow: hidden;
    }

    .stepper button {
      border: 0;
      background: transparent;
      color: var(--accent-cobalt);
      width: 30px;
      height: 32px;
      font-size: 1rem;
      font-weight: 800;
      cursor: pointer;
    }

    .stepper span {
      min-width: 24px;
      text-align: center;
      font-size: 0.85rem;
      font-weight: 800;
    }

    .snacks-footer {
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

    .cta-right {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }

    .running-totals {
      display: flex;
      gap: 8px;
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .btn-continue {
      padding: 12px 22px;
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
export class SnacksStepComponent {
  readonly concessions = input.required<ConcessionItem[]>();
  readonly concessionQuantities = input.required<Record<string, number>>();
  readonly selectedConcessions = input.required<SelectedConcessionLine[]>();
  readonly seatIds = input.required<string[]>();
  readonly ticketsSubtotal = input.required<number>();
  readonly concessionsSubtotal = input.required<number>();
  readonly grandTotal = input.required<number>();

  readonly concessionQuantityChanged = output<{ id: string; quantity: number }>();
  readonly backToSeats = output<void>();
  readonly continueToPayment = output<void>();
}
