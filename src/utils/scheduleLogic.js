// === [LOGIC BLOCK 1: TIME SLOTS AND LABELS] START ===
export const TIME_SLOTS = [
  "09:00-10:00",
  "11:00-12:00",
  "13:00-14:00",
  "15:00-16:00",
  "17:00-18:00",
  "18:00-19:00",
];

const SLOT_LABELS = {
  "09:00-10:00": "9–10 AM",
  "11:00-12:00": "11 AM–12 PM",
  "13:00-14:00": "1–2 PM",
  "15:00-16:00": "3–4 PM",
  "17:00-18:00": "5–6 PM",
  "18:00-19:00": "6–7 PM",
};

const SHORT_MONTHS = [
  "Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.",
  "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec.",
];
// === [LOGIC BLOCK 1: TIME SLOTS AND LABELS] END ===

// === [LOGIC BLOCK 2: DATE RANGE AND FORMATTERS] START ===
export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultRange() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    dateRangeStart: toIsoDate(start),
    dateRangeEnd: toIsoDate(end),
  };
}

export function isDateInRange(iso, start, end) {
  if (!iso) return false;
  if (start && iso < start) return false;
  if (end && iso > end) return false;
  return true;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return "TBD";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// Formats ["2026-12-02", "2026-12-03", "2027-01-02"] -> "Dec. 2, 3, Jan. 2"
export function formatCompactDates(isoDates) {
  if (!isoDates || isoDates.length === 0) return "—";
  const unique = [...new Set(isoDates)].sort();
  const groups = [];

  for (const iso of unique) {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) continue;
    const key = `${y}-${m}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.days.push(d);
    } else {
      groups.push({ key, label: SHORT_MONTHS[m - 1] || "", days: [d] });
    }
  }

  if (groups.length === 0) return "—";
  return groups.map((g) => `${g.label} ${g.days.join(", ")}`).join(", ");
}

export function formatSlotLabel(slot) {
  if (!slot) return "TBD";
  return SLOT_LABELS[slot] || slot.replace("-", "–");
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}
// === [LOGIC BLOCK 2: DATE RANGE AND FORMATTERS] END ===

// === [LOGIC BLOCK 3: SCHEDULE MATCH AND CONFLICTS] START ===
export function computeScheduleState(event, rsvps) {
  const includeTime = event.includeTime !== false;
  const rangeStart = event.dateRangeStart || event.defaultDate || "";
  const rangeEnd = event.dateRangeEnd || "";

  const yesRsvps = rsvps.filter((r) => r.status === "yes");
  const cantRsvps = rsvps.filter((r) => r.status === "cant");

  const dateCounts = {};
  const slotCounts = {};

  for (const r of yesRsvps) {
    for (const d of r.availableDates || []) {
      if (isDateInRange(d, rangeStart, rangeEnd)) {
        dateCounts[d] = (dateCounts[d] || 0) + 1;
      }
    }
    if (includeTime) {
      for (const s of r.availableSlots || []) {
        slotCounts[s] = (slotCounts[s] || 0) + 1;
      }
    }
  }

  const dateEntries = Object.entries(dateCounts).sort((a, b) =>
    b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])
  );
  const autoDate = dateEntries[0]?.[0] || rangeStart || getDefaultRange().dateRangeStart;

  const maxSlotVotes = includeTime ? Math.max(0, ...Object.values(slotCounts)) : 0;
  const autoSlot = includeTime
    ? TIME_SLOTS.find((s) => slotCounts[s] === maxSlotVotes) ||
      event.defaultTimeSlot ||
      TIME_SLOTS[0]
    : null;

  const isLocked = Boolean(event.lockedDate || (includeTime && event.lockedTimeSlot));
  const activeDate = event.lockedDate || autoDate;
  const activeSlot = includeTime ? event.lockedTimeSlot || autoSlot : null;

  const conflictingGuests = [];
  const conflictingGuestIds = new Set();

  for (const r of yesRsvps) {
    const validDates = (r.availableDates || [])
      .filter((d) => isDateInRange(d, rangeStart, rangeEnd))
      .sort();
    const dateMiss = activeDate && !validDates.includes(activeDate);
    const slotMiss =
      includeTime && activeSlot && !(r.availableSlots || []).includes(activeSlot);

    if (dateMiss || slotMiss) {
      conflictingGuests.push({
        id: r.id,
        name: r.name,
        availableDates: validDates,
        availableSlots: r.availableSlots || [],
        dateMiss: Boolean(dateMiss),
        slotMiss: Boolean(slotMiss),
      });
      conflictingGuestIds.add(r.id);
    }
  }

  const hasRawConflicts = conflictingGuests.length > 0;
  const latestRsvpMs = rsvps.reduce(
    (max, r) => Math.max(max, toMillis(r.updatedAt)),
    0
  );
  const resolvedMs = toMillis(event.conflictResolvedAt);
  const isConflictResolved =
    hasRawConflicts && resolvedMs > 0 && resolvedMs >= latestRsvpMs;

  return {
    includeTime,
    counts: {
      yes: yesRsvps.length,
      cant: cantRsvps.length,
      total: rsvps.length,
    },
    dateCounts,
    slotCounts,
    autoDate,
    autoSlot,
    activeDate,
    activeSlot,
    isLocked,
    conflictingGuests,
    conflictingGuestIds,
    hasRawConflicts,
    isConflictResolved,
  };
}
// === [LOGIC BLOCK 3: SCHEDULE MATCH AND CONFLICTS] END ===