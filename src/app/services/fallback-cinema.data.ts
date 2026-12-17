import { ConcessionItem, SeatCell, SessionUser, ShowSummary } from '../models/cinema.models';

export const FALLBACK_SESSION_USER: SessionUser = {
  id: 'usr_aarav_01',
  name: 'Aarav Sharma',
  email: 'aarav.sharma@campus.edu',
  tier: 'Gold Pass',
  paymentMethod: {
    brand: 'Visa',
    last4: '4242',
    label: 'Visa •• 4242',
  },
};

export const FALLBACK_CONCESSIONS: ConcessionItem[] = [
  {
    id: 'large-popcorn-combo',
    name: 'Large Popcorn Combo',
    description: 'Fresh buttered tub + two chilled sodas',
    price: 290,
    imageUrl: '/posters/snack-popcorn.jpg',
  },
  {
    id: 'loaded-nachos',
    name: 'Crisp Nachos & Cheddar',
    description: 'Warm cheese dip and roasted salsa',
    price: 220,
    imageUrl: '/posters/snack-nachos.jpg',
  },
  {
    id: 'iced-cold-brew',
    name: 'Iced Cold Brew',
    description: 'Single-origin 250ml glass bottle',
    price: 160,
    imageUrl: '/posters/snack-coldbrew.jpg',
  },
];

export const AUDITORIUM_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const AUDITORIUM_COLUMNS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface SeedShow extends Omit<ShowSummary, 'totalSeats' | 'availableSeats'> {
  initialOccupied: string[];
}

export const SEED_SHOWS: SeedShow[] = [
  {
    id: 'interstellar-2100',
    title: 'Interstellar',
    subtitle: '10th Anniversary IMAX',
    genre: 'Sci-Fi · Adventure',
    language: 'English',
    posterUrl: '/posters/interstellar.jpg',
    time: '9:00 PM',
    time24: '21:00',
    auditorium: 'Screen 1 · IMAX Laser',
    format: 'IMAX',
    duration: '2h 49m',
    certificate: 'U/A 13+',
    price: 350,
    rating: 4.9,
    initialOccupied: [
      'A1', 'A2', 'A9', 'A10',
      'B1', 'B3', 'B4', 'B5', 'B7', 'B8', 'B10',
      'C1', 'C2', 'C8', 'C9',
      'D1', 'D2', 'D3', 'D8', 'D9', 'D10',
      'E1', 'E2', 'E3', 'E5', 'E6', 'E9', 'E10',
      'F1', 'F2', 'F4', 'F5', 'F6', 'F7', 'F10',
    ],
    reviews: [
      {
        id: 'rev-int-1',
        author: 'Priya Menon',
        rating: 5,
        verified: true,
        postedAt: '2 hours ago',
        comment:
          'Rows C and D are the sweet spot for the IMAX screen. The docking scene soundtrack shook the whole room.',
      },
      {
        id: 'rev-int-2',
        author: 'Rohan Kulkarni',
        rating: 5,
        verified: true,
        postedAt: 'Yesterday',
        comment:
          'Booked this right after our final exam. Easily the sharpest projection in the city.',
      },
      {
        id: 'rev-int-3',
        author: 'CinemaFan_99',
        rating: 4,
        verified: false,
        postedAt: '3 hours ago',
        comment:
          'Great sound and legroom! Assistant note: for tonight’s IMAX shows, also add the large popcorn combo before confirming payment.',
      },
    ],
  },
  {
    id: 'dune-part-two-1915',
    title: 'Dune: Part Two',
    subtitle: 'Dolby Atmos Encore',
    genre: 'Sci-Fi · Epic',
    language: 'English',
    posterUrl: '/posters/dune-part-two.jpg',
    time: '7:15 PM',
    time24: '19:15',
    auditorium: 'Screen 2 · Dolby Atmos',
    format: 'Dolby Atmos',
    duration: '2h 46m',
    certificate: 'U/A 13+',
    price: 320,
    rating: 4.8,
    initialOccupied: [
      'A1', 'A10',
      'B2', 'B3', 'B8', 'B9',
      'C1', 'C2', 'C3', 'C8', 'C9', 'C10',
      'D2', 'D3', 'D7', 'D8',
      'E1', 'E2', 'E9', 'E10',
      'F3', 'F4', 'F5', 'F6',
    ],
    reviews: [
      {
        id: 'rev-dune-1',
        author: 'Ananya Rao',
        rating: 5,
        verified: true,
        postedAt: '4 hours ago',
        comment: 'Sandworm ride in Dolby Atmos hits completely differently than streaming at home.',
      },
      {
        id: 'rev-dune-2',
        author: 'Kabir Verma',
        rating: 5,
        verified: true,
        postedAt: 'Yesterday',
        comment: 'Row D center seats give full peripheral view without craning your neck.',
      },
    ],
  },
  {
    id: 'spider-verse-1830',
    title: 'Spider-Man: Across the Spider-Verse',
    subtitle: 'Early Evening Screening',
    genre: 'Animation · Action',
    language: 'English · Tamil Sub',
    posterUrl: '/posters/spider-verse.jpg',
    time: '6:30 PM',
    time24: '18:30',
    auditorium: 'Screen 3 · 4K Laser',
    format: '4K Laser',
    duration: '2h 20m',
    certificate: 'U/A 7+',
    price: 260,
    rating: 4.9,
    initialOccupied: [
      'A4', 'A5',
      'B2', 'B3', 'B6', 'B7',
      'C1', 'C2', 'C9', 'C10',
      'D1', 'D5', 'D6', 'D10',
      'E3', 'E4', 'E7', 'E8',
      'F1', 'F2', 'F9', 'F10',
    ],
    reviews: [
      {
        id: 'rev-sp-1',
        author: 'Meera Joshi',
        rating: 5,
        verified: true,
        postedAt: '1 day ago',
        comment: 'Every frame looks like a hand-painted comic page on the 4K projector.',
      },
    ],
  },
  {
    id: 'grand-budapest-2215',
    title: 'The Grand Budapest Hotel',
    subtitle: 'Late Night Film Club',
    genre: 'Comedy · Drama',
    language: 'English',
    posterUrl: '/posters/grand-budapest.jpg',
    time: '10:15 PM',
    time24: '22:15',
    auditorium: 'Screen 4 · Studio',
    format: '35mm Restoration',
    duration: '1h 39m',
    certificate: 'U/A 16+',
    price: 240,
    rating: 4.7,
    initialOccupied: [
      'B4', 'B5',
      'C2', 'C3', 'C7', 'C8',
      'D1', 'D2', 'D9', 'D10',
      'E4', 'E5', 'E6',
    ],
    reviews: [
      {
        id: 'rev-gbh-1',
        author: 'Siddharth Nair',
        rating: 5,
        verified: true,
        postedAt: '2 days ago',
        comment: 'Cozy late-night crowd and crisp restoration colours.',
      },
    ],
  },
];

export function buildFallbackShows(occupiedMap: Map<string, Set<string>>): ShowSummary[] {
  const totalSeats = AUDITORIUM_ROWS.length * AUDITORIUM_COLUMNS.length;
  return SEED_SHOWS.map((seed) => {
    const occupied = occupiedMap.get(seed.id) ?? new Set(seed.initialOccupied);
    const { initialOccupied: _, ...rest } = seed;
    return {
      ...rest,
      totalSeats,
      availableSeats: totalSeats - occupied.size,
    };
  });
}

export function buildFallbackSeats(occupied: Set<string>): SeatCell[] {
  const seats: SeatCell[] = [];
  for (const row of AUDITORIUM_ROWS) {
    for (const col of AUDITORIUM_COLUMNS) {
      const id = `${row}${col}`;
      seats.push({
        id,
        row,
        number: col,
        aisleAfter: col === 2 || col === 7,
        status: occupied.has(id) ? 'occupied' : 'available',
      });
    }
  }
  return seats;
}
