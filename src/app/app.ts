import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { PaymentModalComponent } from './components/payment-modal/payment-modal';
import { SeatMapComponent } from './components/seat-map/seat-map';
import { ShowListComponent } from './components/show-list/show-list';
import { TicketSummaryComponent } from './components/ticket-summary/ticket-summary';
import { BookingStore } from './services/booking.store';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ShowListComponent,
    SeatMapComponent,
    TicketSummaryComponent,
    PaymentModalComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  readonly store = inject(BookingStore);

  readonly webMcpAvailable = signal<boolean>(false);
  readonly registeredTools = signal<string[]>([]);

  readonly latestToolCall = computed(() => this.store.recentToolCalls()[0] ?? null);

  ngOnInit(): void {
    void this.store.initialize();
    this.setupWebMcpObserver();
  }

  private setupWebMcpObserver(): void {
    const modelContext = this.doc.modelContext;
    if (!modelContext) {
      this.webMcpAvailable.set(false);
      return;
    }

    this.webMcpAvailable.set(true);
    const refreshTools = async () => {
      if (typeof modelContext.getTools !== 'function') return;
      try {
        const tools = await modelContext.getTools();
        this.registeredTools.set(tools.map((t) => t.name));
      } catch {
        // Ignore if browser build restricts getTools() to agent contexts
      }
    };

    void refreshTools();

    const onToolChange = () => void refreshTools();
    if (typeof modelContext.addEventListener === 'function') {
      modelContext.addEventListener('toolchange', onToolChange);
      this.destroyRef.onDestroy(() => {
        modelContext.removeEventListener('toolchange', onToolChange);
      });
    }
  }
}
