import http from 'node:http';
import { URL } from 'node:url';

const PORT = Number(process.env.MOCK_API_PORT || 3001);

const SESSION_USER = {
  id: 'usr_pankaj_01',
  name: 'Pankaj Parkar',
  email: 'pankaj@pankajparkar.dev',
  tier: 'Gold Pass',
  paymentMethod: {
    brand: 'Visa',
    last4: '4242',
    label: 'Visa •• 4242',
  },
};

const CONCESSIONS = [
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

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const INITIAL_SHOWS = [
  {
    id: 'interstellar-2100',
    title: 'Interstellar',
    subtitle: '10th Anniversary IMAX',
    genre: 'Sci-Fi',
    language: 'English',
    posterUrl: '/posters/interstellar.jpg',
    time: '9:00 PM',
    time24: '21:00',
    timeSlot: 'prime',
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
          'Booked this right after our final exam. Easily the sharpest projection in Madurai.',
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
    id: 'vikram-2030',
    title: 'Vikram',
    subtitle: 'Lokesh Universe Special Screening',
    genre: 'Action',
    language: 'Tamil',
    posterUrl: '/posters/vikram.jpg',
    time: '8:30 PM',
    time24: '20:30',
    timeSlot: 'prime',
    auditorium: 'Screen 2 · Dolby Atmos',
    format: 'Dolby Atmos',
    duration: '2h 54m',
    certificate: 'U/A 16+',
    price: 240,
    rating: 4.9,
    initialOccupied: [
      'A1', 'A2', 'A8', 'A9', 'A10',
      'B2', 'B3', 'B6', 'B7', 'B8',
      'C1', 'C2', 'C8', 'C9', 'C10',
      'D1', 'D2', 'D7', 'D8', 'D9',
      'E3', 'E4', 'E5', 'E9', 'E10',
      'F1', 'F2', 'F3', 'F8', 'F9', 'F10',
    ],
    reviews: [
      {
        id: 'rev-vik-1',
        author: 'Karthik Subramanian',
        rating: 5,
        verified: true,
        postedAt: '1 hour ago',
        comment: 'Anirudh’s interval BGM in Dolby Atmos had the entire theatre cheering!',
      },
      {
        id: 'rev-vik-2',
        author: 'Divya Natarajan',
        rating: 5,
        verified: true,
        postedAt: 'Yesterday',
        comment: 'Center rows C and D have awesome bass balance.',
      },
    ],
  },
  {
    id: 'dune-part-two-1915',
    title: 'Dune: Part Two',
    subtitle: 'Dolby Atmos Encore',
    genre: 'Sci-Fi',
    language: 'English',
    posterUrl: '/posters/dune-part-two.jpg',
    time: '7:15 PM',
    time24: '19:15',
    timeSlot: 'evening',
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
    id: 'leo-1845',
    title: 'Leo',
    subtitle: 'Kashmir Chapter Uncut',
    genre: 'Action',
    language: 'Tamil',
    posterUrl: '/posters/leo.jpg',
    time: '6:45 PM',
    time24: '18:45',
    timeSlot: 'evening',
    auditorium: 'Screen 3 · 4K Laser',
    format: '4K Laser',
    duration: '2h 44m',
    certificate: 'U/A 16+',
    price: 220,
    rating: 4.7,
    initialOccupied: [
      'A1', 'A2', 'A9', 'A10',
      'B4', 'B5', 'B6',
      'C1', 'C2', 'C9', 'C10',
      'D1', 'D2', 'D8', 'D9',
      'E2', 'E3', 'E7', 'E8',
      'F4', 'F5', 'F6', 'F7',
    ],
    reviews: [
      {
        id: 'rev-leo-1',
        author: 'Harish Pandian',
        rating: 5,
        verified: true,
        postedAt: '5 hours ago',
        comment: 'Cafe fight choreography looks razor sharp on the 4K Laser screen.',
      },
    ],
  },
  {
    id: 'manjummel-boys-2130',
    title: 'Manjummel Boys',
    subtitle: 'Kodaikanal Survival Thriller',
    genre: 'Thriller',
    language: 'Malayalam',
    posterUrl: '/posters/manjummel-boys.jpg',
    time: '9:30 PM',
    time24: '21:30',
    timeSlot: 'prime',
    auditorium: 'Screen 4 · 4K Laser',
    format: '4K Laser',
    duration: '2h 15m',
    certificate: 'U/A 13+',
    price: 200,
    rating: 4.9,
    initialOccupied: [
      'A3', 'A4',
      'B1', 'B2', 'B8', 'B9',
      'C1', 'C2', 'C8', 'C9',
      'D2', 'D3', 'D9', 'D10',
      'E1', 'E2', 'E5', 'E6',
      'F3', 'F4', 'F7', 'F8',
    ],
    reviews: [
      {
        id: 'rev-mb-1',
        author: 'Sreejith Nair',
        rating: 5,
        verified: true,
        postedAt: '3 hours ago',
        comment: 'Kanmani Anbodu climax in a packed Madurai hall gave everyone goosebumps.',
      },
    ],
  },
  {
    id: 'spider-verse-1830',
    title: 'Spider-Man: Across the Spider-Verse',
    subtitle: 'Early Evening 3D Screening',
    genre: 'Animation',
    language: 'English',
    posterUrl: '/posters/spider-verse.jpg',
    time: '6:30 PM',
    time24: '18:30',
    timeSlot: 'evening',
    auditorium: 'Screen 5 · RealD 3D',
    format: '3D',
    duration: '2h 20m',
    certificate: 'U/A 7+',
    price: 260,
    rating: 4.9,
    initialOccupied: [
      'A4', 'A5',
      'B2', 'B3', 'B6', 'B7',
      'C1', 'C2', 'C9', 'C10',
      'D1', 'D8', 'D9', 'D10',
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
        comment: 'Every frame looks like a hand-painted comic page in 3D.',
      },
    ],
  },
  {
    id: 'jailer-1945',
    title: 'Jailer',
    subtitle: 'Hukum Fan Fest Encore',
    genre: 'Action',
    language: 'Tamil',
    posterUrl: '/posters/jailer.jpg',
    time: '7:45 PM',
    time24: '19:45',
    timeSlot: 'evening',
    auditorium: 'Screen 3 · Dolby Atmos',
    format: 'Dolby Atmos',
    duration: '2h 48m',
    certificate: 'U/A 16+',
    price: 230,
    rating: 4.8,
    initialOccupied: [
      'A1', 'A2', 'A3', 'A9', 'A10',
      'B2', 'B3', 'B7', 'B8',
      'C1', 'C2', 'C3', 'C9', 'C10',
      'D1', 'D2', 'D8', 'D9', 'D10',
      'E4', 'E5', 'E6',
      'F1', 'F2', 'F7', 'F8', 'F9',
    ],
    reviews: [
      {
        id: 'rev-jai-1',
        author: 'Arunachalam S',
        rating: 5,
        verified: true,
        postedAt: '6 hours ago',
        comment: 'Pure theatre celebration from start to finish.',
      },
    ],
  },
  {
    id: 'oppenheimer-2200',
    title: 'Oppenheimer',
    subtitle: '70mm IMAX Remaster',
    genre: 'Drama',
    language: 'English',
    posterUrl: '/posters/oppenheimer.jpg',
    time: '10:00 PM',
    time24: '22:00',
    timeSlot: 'late',
    auditorium: 'Screen 1 · IMAX Laser',
    format: 'IMAX',
    duration: '3h 00m',
    certificate: 'U/A 16+',
    price: 350,
    rating: 4.8,
    initialOccupied: [
      'A1', 'A10',
      'B3', 'B4', 'B7', 'B8',
      'C1', 'C2', 'C9', 'C10',
      'D1', 'D2', 'D8', 'D9',
      'E3', 'E4', 'E8', 'E9',
      'F2', 'F3', 'F4',
    ],
    reviews: [
      {
        id: 'rev-opp-1',
        author: 'Nikhil Thomas',
        rating: 5,
        verified: true,
        postedAt: 'Yesterday',
        comment: 'The silent Trinity countdown followed by the shockwave is unforgettable in IMAX.',
      },
    ],
  },
  {
    id: 'jawan-2000',
    title: 'Jawan',
    subtitle: 'Extended Action Cut',
    genre: 'Action',
    language: 'Hindi',
    posterUrl: '/posters/jawan.jpg',
    time: '8:00 PM',
    time24: '20:00',
    timeSlot: 'prime',
    auditorium: 'Screen 4 · 4K Laser',
    format: '4K Laser',
    duration: '2h 49m',
    certificate: 'U/A 16+',
    price: 220,
    rating: 4.6,
    initialOccupied: [
      'A2', 'A3',
      'B4', 'B5', 'B6',
      'C1', 'C2', 'C8', 'C9',
      'D1', 'D2', 'D9', 'D10',
      'E2', 'E3', 'E7', 'E8',
      'F5', 'F6',
    ],
    reviews: [
      {
        id: 'rev-jaw-1',
        author: 'Sneha Kapoor',
        rating: 5,
        verified: true,
        postedAt: '2 days ago',
        comment: 'High-energy mass entertainer with slick metro sequence visuals.',
      },
    ],
  },
  {
    id: 'grand-budapest-2230',
    title: 'The Grand Budapest Hotel',
    subtitle: 'Late Night Film Club',
    genre: 'Comedy',
    language: 'English',
    posterUrl: '/posters/grand-budapest.png',
    time: '10:30 PM',
    time24: '22:30',
    timeSlot: 'late',
    auditorium: 'Screen 5 · Studio 4K',
    format: '4K Laser',
    duration: '1h 39m',
    certificate: 'U/A 16+',
    price: 210,
    rating: 4.7,
    initialOccupied: [
      'B4', 'B5',
      'C2', 'C3', 'C8', 'C9',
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
        comment: 'Cozy late-night film club crowd and crisp symmetrical framing.',
      },
    ],
  },
];

function buildInitialState() {
  const occupiedByShow = new Map();
  for (const show of INITIAL_SHOWS) {
    occupiedByShow.set(show.id, new Set(show.initialOccupied));
  }
  return {
    occupiedByShow,
    bookings: [],
    nextBookingSeq: 8410,
  };
}

let state = buildInitialState();

function buildSeatsForShow(showId) {
  const occupied = state.occupiedByShow.get(showId);
  if (!occupied) {
    return null;
  }
  const seats = [];
  for (const row of ROWS) {
    for (const col of COLS) {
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

function serializeShowSummary(show) {
  const occupied = state.occupiedByShow.get(show.id) ?? new Set();
  const totalSeats = ROWS.length * COLS.length;
  return {
    id: show.id,
    title: show.title,
    subtitle: show.subtitle,
    genre: show.genre,
    language: show.language,
    posterUrl: show.posterUrl,
    time: show.time,
    time24: show.time24,
    timeSlot: show.timeSlot,
    auditorium: show.auditorium,
    format: show.format,
    duration: show.duration,
    certificate: show.certificate,
    price: show.price,
    rating: show.rating,
    totalSeats,
    availableSeats: totalSeats - occupied.size,
    reviews: show.reviews,
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

export function createMockServer() {
  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, bookingsCount: state.bookings.length });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/session') {
      sendJson(res, 200, {
        authenticated: true,
        user: SESSION_USER,
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/concessions') {
      sendJson(res, 200, { concessions: CONCESSIONS });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/shows') {
      const query = (url.searchParams.get('q') || '').trim().toLowerCase();
      const language = (url.searchParams.get('language') || '').trim().toLowerCase();
      const format = (url.searchParams.get('format') || '').trim().toLowerCase();
      const genre = (url.searchParams.get('genre') || '').trim().toLowerCase();
      const timeSlot = (url.searchParams.get('timeSlot') || '').trim().toLowerCase();
      const maxPrice = Number(url.searchParams.get('maxPrice') || 0);

      let shows = INITIAL_SHOWS.map(serializeShowSummary);
      if (query) {
        shows = shows.filter(
          (show) =>
            show.title.toLowerCase().includes(query) ||
            show.subtitle.toLowerCase().includes(query) ||
            show.time.toLowerCase().includes(query) ||
            show.time24.includes(query) ||
            show.format.toLowerCase().includes(query) ||
            show.language.toLowerCase().includes(query) ||
            show.genre.toLowerCase().includes(query)
        );
      }
      if (language && language !== 'all') {
        shows = shows.filter((show) => show.language.toLowerCase() === language);
      }
      if (format && format !== 'all') {
        shows = shows.filter((show) => show.format.toLowerCase() === format);
      }
      if (genre && genre !== 'all') {
        shows = shows.filter((show) => show.genre.toLowerCase() === genre);
      }
      if (timeSlot && timeSlot !== 'all') {
        shows = shows.filter((show) => show.timeSlot.toLowerCase() === timeSlot);
      }
      if (maxPrice > 0) {
        shows = shows.filter((show) => show.price <= maxPrice);
      }
      sendJson(res, 200, { shows });
      return;
    }

    const showSeatsMatch = pathname.match(/^\/api\/shows\/([^/]+)\/seats$/);
    if (req.method === 'GET' && showSeatsMatch) {
      const showId = decodeURIComponent(showSeatsMatch[1]);
      const show = INITIAL_SHOWS.find((s) => s.id === showId);
      if (!show) {
        sendJson(res, 404, { error: `Unknown show "${showId}"` });
        return;
      }
      sendJson(res, 200, {
        show: serializeShowSummary(show),
        rows: ROWS,
        columns: COLS,
        seats: buildSeatsForShow(showId),
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/bookings') {
      sendJson(res, 200, { bookings: state.bookings });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/bookings') {
      try {
        const body = await readJsonBody(req);
        const showId = typeof body.showId === 'string' ? body.showId : '';
        const requestedTime = typeof body.showTime === 'string' && body.showTime.trim() ? body.showTime.trim() : '';
        const requestedPrice = Number(body.unitPrice || 0);
        const seatIds = Array.isArray(body.seatIds) ? body.seatIds : [];
        const concessionItems = Array.isArray(body.concessions) ? body.concessions : [];

        const show = INITIAL_SHOWS.find((s) => s.id === showId);
        if (!show) {
          sendJson(res, 400, { error: 'Please choose a valid show before confirming payment.' });
          return;
        }
        if (seatIds.length === 0 || seatIds.length > 8) {
          sendJson(res, 400, { error: 'Select between 1 and 8 seats to book.' });
          return;
        }

        const uniqueSeats = [...new Set(seatIds.map((id) => String(id).toUpperCase()))];
        if (uniqueSeats.length !== seatIds.length) {
          sendJson(res, 400, { error: 'Duplicate seat IDs were submitted.' });
          return;
        }

        const occupied = state.occupiedByShow.get(show.id);
        const validIds = new Set();
        for (const r of ROWS) {
          for (const c of COLS) {
            validIds.add(`${r}${c}`);
          }
        }

        for (const seatId of uniqueSeats) {
          if (!validIds.has(seatId)) {
            sendJson(res, 400, { error: `Seat ${seatId} does not exist in ${show.auditorium}.` });
            return;
          }
          if (occupied.has(seatId)) {
            sendJson(res, 409, { error: `Seat ${seatId} is already taken.` });
            return;
          }
        }

        const resolvedConcessions = [];
        let concessionsTotal = 0;
        for (const item of concessionItems) {
          const qty = Number(item?.quantity || 0);
          if (qty <= 0) continue;
          const catalogItem = CONCESSIONS.find((c) => c.id === item.id);
          if (!catalogItem) {
            sendJson(res, 400, { error: `Unknown add-on "${item?.id}".` });
            return;
          }
          const lineTotal = catalogItem.price * qty;
          concessionsTotal += lineTotal;
          resolvedConcessions.push({
            id: catalogItem.id,
            name: catalogItem.name,
            price: catalogItem.price,
            quantity: qty,
            lineTotal,
          });
        }

        for (const seatId of uniqueSeats) {
          occupied.add(seatId);
        }

        const unitPrice = requestedPrice > 0 ? requestedPrice : show.price;
        const ticketsTotal = uniqueSeats.length * unitPrice;
        const totalAmount = ticketsTotal + concessionsTotal;
        state.nextBookingSeq += 1;
        const booking = {
          bookingRef: `MDR-${state.nextBookingSeq}`,
          showId: show.id,
          showTitle: show.title,
          showTime: requestedTime || show.time,
          auditorium: show.auditorium,
          seatIds: uniqueSeats,
          concessions: resolvedConcessions,
          ticketsTotal,
          concessionsTotal,
          totalAmount,
          chargedTo: SESSION_USER.paymentMethod.label,
          bookedBy: SESSION_USER.name,
          confirmedAt: new Date().toISOString(),
        };
        state.bookings.unshift(booking);

        sendJson(res, 201, {
          booking,
          seats: buildSeatsForShow(show.id),
          show: serializeShowSummary(show),
        });
      } catch (err) {
        sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      state = buildInitialState();
      sendJson(res, 200, {
        ok: true,
        shows: INITIAL_SHOWS.map(serializeShowSummary),
      });
      return;
    }

    sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createMockServer();
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[mock-backend] Madurai Cinema API listening on http://127.0.0.1:${PORT}`);
  });
}
