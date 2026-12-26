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

export function formatWeekday(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long",
  });
}

export function formatWeekdayList(isoDates) {
  if (!isoDates || isoDates.length === 0) return "—";
  const sorted = [...isoDates].sort();
  const uniqueDays = [];
  for (const iso of sorted) {
    const day = formatWeekday(iso);
    if (day && !uniqueDays.includes(day)) uniqueDays.push(day);
  }
  return uniqueDays.length > 0 ? uniqueDays.join(", ") : "—";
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
    const dateMiss = activeDate && !(r.availableDates || []).includes(activeDate);
    const slotMiss =
      includeTime && activeSlot && !(r.availableSlots || []).includes(activeSlot);

    if (dateMiss || slotMiss) {
      const reason =
        dateMiss && slotMiss
          ? "Date & time conflict"
          : dateMiss
          ? "Date conflict"
          : "Time conflict";
      conflictingGuests.push({ id: r.id, name: r.name, reason });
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