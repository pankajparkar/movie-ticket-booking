import { ShowSummary, ShowTimingOption } from '../models/cinema.models';

export function formatMinutesTo12Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatMinutesTo24Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function parse24HourToMinutes(time24: string): number {
  const [h, m] = time24.split(':').map((n) => Number(n));
  if (Number.isNaN(h) || Number.isNaN(m)) return 21 * 60;
  return h * 60 + m;
}

function slotLabelForMinutes(mins: number): string {
  if (mins < 360) return 'Late Night Encore';
  if (mins < 720) return 'Morning Show';
  if (mins < 1020) return 'Afternoon Matinee';
  if (mins < 1200) return 'Evening Show';
  if (mins < 1335) return 'Tonight Prime';
  return 'Late Night Show';
}

function formatWaitDuration(diffMinutes: number): string {
  if (diffMinutes < 60) {
    return `Starts in ${diffMinutes}m`;
  }
  const hrs = Math.floor(diffMinutes / 60);
  const rem = diffMinutes % 60;
  return rem === 0 ? `In ${hrs}h` : `In ${hrs}h ${rem}m`;
}

/**
 * Generates realistic show timings for a movie relative to the current local clock (`now`).
 * - Marks already-started slots earlier than `now` as `past` (disabled) so live clock awareness is obvious.
 * - Guarantees an immediate upcoming "Next Show" ~25–40 minutes from `now`.
 * - Preserves the movie's signature evening/prime showtime (e.g. 9:00 PM for Interstellar) so talk prompts always work.
 */
export function buildShowTimingsForNow(
  show: ShowSummary,
  now: Date = new Date(),
  occupiedCountsByTimingId?: Map<string, number>
): ShowTimingOption[] {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const primeMinutes = parse24HourToMinutes(show.time24);

  // Small deterministic stagger per movie for non-prime daytime slots
  let hash = 0;
  for (let i = 0; i < show.id.length; i++) {
    hash = (hash * 31 + show.id.charCodeAt(i)) % 3;
  }
  const offset = hash * 15; // 0, 15, or 30 min

  const candidateMinutes: number[] = [];

  if (nowMinutes < 360) {
    // Late night / post-midnight (e.g. 12:00 AM – 5:59 AM):
    // Show one recently passed midnight show, one immediate late-night encore, plus today's schedule.
    const recentPast = Math.max(0, Math.floor((nowMinutes - 45) / 15) * 15);
    if (recentPast < nowMinutes - 10) {
      candidateMinutes.push(recentPast);
    }
    const immediateNext = Math.ceil((nowMinutes + 25) / 15) * 15;
    candidateMinutes.push(immediateNext);
    candidateMinutes.push(630 + offset); // ~10:30 AM
    candidateMinutes.push(855 + offset); // ~2:15 PM
    candidateMinutes.push(1080 + offset); // ~6:00 PM
    candidateMinutes.push(primeMinutes); // Signature Prime (e.g. 9:00 PM)
  } else if (nowMinutes <= 1350) {
    // Normal daytime & evening (6:00 AM – 10:30 PM)
    candidateMinutes.push(615 + offset); // ~10:15 AM
    candidateMinutes.push(840 + offset); // ~2:00 PM
    candidateMinutes.push(1065 + offset); // ~5:45 PM
    candidateMinutes.push(primeMinutes); // Signature Prime (e.g. 9:00 PM)
    candidateMinutes.push(1365); // 10:45 PM

    // Ensure there is always a near-term "Next Show" ~30 min from current time
    const immediateNext = Math.ceil((nowMinutes + 25) / 15) * 15;
    if (
      immediateNext < 1425 &&
      candidateMinutes.every((m) => Math.abs(m - immediateNext) >= 25)
    ) {
      candidateMinutes.push(immediateNext);
    }
  } else {
    // Late night 10:31 PM – 11:59 PM
    candidateMinutes.push(1065 + offset);
    candidateMinutes.push(primeMinutes);
    const immediateNext = Math.min(1425, Math.ceil((nowMinutes + 20) / 15) * 15);
    if (immediateNext > nowMinutes) {
      candidateMinutes.push(immediateNext);
    }
  }

  const uniqueSorted = [...new Set(candidateMinutes)].sort((a, b) => a - b);

  let markedNext = false;
  const options: ShowTimingOption[] = uniqueSorted.map((mins) => {
    const time24 = formatMinutesTo24Hour(mins);
    const time = formatMinutesTo12Hour(mins);
    const timingId = `${show.id}@${time24}`;
    const isPast = mins <= nowMinutes + 3;

    let status: 'past' | 'next' | 'upcoming' = 'upcoming';
    let relativeBadge = slotLabelForMinutes(mins);

    if (isPast) {
      status = 'past';
      relativeBadge = 'Show started';
    } else if (!markedNext) {
      status = 'next';
      markedNext = true;
      relativeBadge = `Next show · ${formatWaitDuration(mins - nowMinutes)}`;
    } else if (mins === primeMinutes) {
      relativeBadge = 'Tonight Prime';
    }

    const isPrimeOrEvening = mins >= 1080 || mins < 360;
    const price = isPrimeOrEvening ? show.price : Math.max(160, show.price - 40);

    const occupiedCount = occupiedCountsByTimingId?.get(timingId);
    const availableSeats =
      occupiedCount !== undefined ? show.totalSeats - occupiedCount : show.availableSeats;

    return {
      id: timingId,
      time,
      time24,
      label: slotLabelForMinutes(mins),
      relativeBadge,
      auditorium: show.auditorium,
      format: show.format,
      price,
      availableSeats,
      status,
    };
  });

  // If it's very late (e.g. 11:55 PM) and every slot today passed, add a tomorrow prime slot so booking stays open
  if (!options.some((o) => o.status !== 'past')) {
    const fallbackId = `${show.id}@${show.time24}-next`;
    options.push({
      id: fallbackId,
      time: show.time,
      time24: show.time24,
      label: 'Prime Show',
      relativeBadge: 'Next available',
      auditorium: show.auditorium,
      format: show.format,
      price: show.price,
      availableSeats: show.availableSeats,
      status: 'next',
    });
  }

  return options;
}

export function formatCurrentClockTime(now: Date = new Date()): string {
  return formatMinutesTo12Hour(now.getHours() * 60 + now.getMinutes());
}
