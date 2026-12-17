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
import { MovieCatalogComponent } from './components/movie-catalog/movie-catalog';
import { PaymentStepComponent } from './components/payment-step/payment-step';
import { SeatMapComponent } from './components/seat-map/seat-map';
import { SnacksStepComponent } from './components/snacks-step/snacks-step';
import { TimingStepComponent } from './components/timing-step/timing-step';
import { BookingStore } from './services/booking.store';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MovieCatalogComponent,
    TimingStepComponent,
    SeatMapComponent,
    SnacksStepComponent,
    PaymentStepComponent,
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
  readonly reviewsOpen = signal<boolean>(false);

  readonly latestToolCall = computed(() => this.store.recentToolCalls()[0] ?? null);

  ngOnInit(): void {
    void this.store.initialize();
    this.setupWebMcpObserver();
  }

  openMovieFromCatalog(showId: string): void {
    this.reviewsOpen.set(false);
    void this.store.openMovie(showId);
  }

  returnToCatalog(): void {
    this.reviewsOpen.set(false);
    this.store.backToMovies();
  }

  toggleReviews(): void {
    this.reviewsOpen.update((v) => !v);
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
