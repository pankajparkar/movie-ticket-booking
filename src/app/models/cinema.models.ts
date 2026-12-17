export interface SessionUser {
  id: string;
  name: string;
  email: string;
  tier: string;
  paymentMethod: {
    brand: string;
    last4: string;
    label: string;
  };
}

export interface AudienceReview {
  id: string;
  author: string;
  rating: number;
  verified: boolean;
  postedAt: string;
  comment: string;
}

export type TimeSlot = 'evening' | 'prime' | 'late';

export type ShowTimingStatus = 'past' | 'next' | 'upcoming';

export interface ShowTimingOption {
  id: string;
  time: string;
  time24: string;
  label: string;
  relativeBadge: string;
  auditorium: string;
  format: string;
  price: number;
  availableSeats: number;
  status: ShowTimingStatus;
}

export interface ShowSummary {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  language: string;
  posterUrl: string;
  time: string;
  time24: string;
  timeSlot: TimeSlot;
  auditorium: string;
  format: string;
  duration: string;
  certificate: string;
  price: number;
  rating: number;
  totalSeats: number;
  availableSeats: number;
  reviews: AudienceReview[];
}

export interface MovieFilters {
  query: string;
  language: string;
  format: string;
  genre: string;
  timeSlot: string;
}

export type AppViewMode = 'movies' | 'booking';
export type BookingStep = 'timing' | 'seats' | 'snacks' | 'payment';

export type SeatStatus = 'available' | 'occupied';

export interface SeatCell {
  id: string;
  row: string;
  number: number;
  aisleAfter: boolean;
  status: SeatStatus;
}

export interface ShowSeatsPayload {
  show: ShowSummary;
  rows: string[];
  columns: number[];
  seats: SeatCell[];
}

export interface ConcessionItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface SelectedConcessionLine {
  item: ConcessionItem;
  quantity: number;
  lineTotal: number;
}

export interface ConfirmedBooking {
  bookingRef: string;
  showId: string;
  showTitle: string;
  showTime: string;
  auditorium: string;
  seatIds: string[];
  concessions: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    lineTotal: number;
  }[];
  ticketsTotal: number;
  concessionsTotal: number;
  totalAmount: number;
  chargedTo: string;
  bookedBy: string;
  confirmedAt: string;
}

export interface SelectSeatsRequest {
  showId?: string;
  showTime?: string;
  count?: number;
  seatIds?: string[];
  adjacentToCurrent?: boolean;
  preferredRow?: string;
}

export interface SelectSeatsResult {
  ok: boolean;
  error?: string;
  showId: string;
  showTitle: string;
  showTime: string;
  selectedSeats: string[];
  newlyAddedSeats: string[];
  ticketsTotal: number;
  user: string;
}

export interface PaymentConfirmationOutcome {
  confirmed: boolean;
  booking?: ConfirmedBooking;
  message: string;
}

export interface AgentToolCallEntry {
  id: number;
  toolName: string;
  summary: string;
  timestamp: string;
}
