/**
 * The events endpoint returns untyped JSON, so this module is the one place
 * that reads it: every other Explore module works with the values below.
 */
export type ExploreEvent = {
    publicId?: string;
    title?: string;
    description?: string;
    category?: string;
    type?: string;
    organizer?: string;
    creatorName?: string;
    createdBy?: string;
    venueAddress?: string;
    location?: string;
    locationName?: string;
    locationType?: string;
    isOnline?: boolean;
    meetingLink?: string | null;
    imageUrl?: string | null;
    status?: string;
    date?: string;
    price?: unknown;
    capacity?: unknown;
    totalTickets?: unknown;
    ticketsSold?: unknown;
    bookingsCount?: unknown;
    tickets?: { price?: unknown; quantity?: unknown; available?: unknown; sold?: unknown; ticketsSold?: unknown; isFree?: boolean }[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The event start as a timestamp, or null when the payload has no usable date. */
export function startTime(event: ExploreEvent): number | null {
    const time = new Date(event.date ?? "").getTime();
    return Number.isNaN(time) ? null : time;
}

/** Coerces a JSON value to a non-negative number; anything unusable is 0. */
function toAmount(value: unknown): number {
    if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, value) : 0;
    if (typeof value !== "string") return 0;

    const parsed = Number(value.replace(/[^\d.]/g, ""));
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

/** The lowest price a ticket can be bought for; 0 means free. */
export function getEventPrice(event: ExploreEvent): number {
    const tiers = event.tickets ?? [];
    if (tiers.some((ticket) => ticket.isFree || toAmount(ticket.price) === 0)) return 0;

    // The card says "From", so the cheapest of everything on offer wins.
    const paid = [toAmount(event.price), ...tiers.map((ticket) => toAmount(ticket.price))].filter((price) => price > 0);
    return paid.length ? Math.min(...paid) : 0;
}

function sumTickets(event: ExploreEvent, read: (ticket: NonNullable<ExploreEvent["tickets"]>[number]) => unknown) {
    return (event.tickets ?? []).reduce((total, ticket) => total + toAmount(read(ticket)), 0);
}

export type TicketProgress = { sold: number | null; capacity: number; ratio: number };

/** Sold is null when nothing in the payload reports it, so the card can stay
 *  silent rather than claim that nothing has sold. */
export function getTicketProgress(event: ExploreEvent): TicketProgress {
    const capacity = toAmount(event.capacity) || toAmount(event.totalTickets) || sumTickets(event, (t) => t.quantity ?? t.available);
    const reportsSold = [event.ticketsSold, event.bookingsCount].some((value) => value !== undefined && value !== null)
        || (event.tickets ?? []).some((t) => t.sold !== undefined || t.ticketsSold !== undefined);
    const sold = reportsSold
        ? toAmount(event.ticketsSold) || toAmount(event.bookingsCount) || sumTickets(event, (t) => t.sold ?? t.ticketsSold)
        : null;

    if (!capacity || sold === null) return { sold, capacity, ratio: 0 };
    return { sold, capacity, ratio: Math.min(100, Math.round((sold / capacity) * 100)) };
}

/**
 * Events that are closed, cancelled, already over or unopenable do not
 * belong in Explore.
 * Anything else shows, so a status this build has not seen never blanks the page.
 */
const HIDDEN_STATUSES = ["closed", "cancelled", "canceled", "draft", "ended"];

export function isBrowsable(event: ExploreEvent) {
    if (!event.publicId) return false;
    if (HIDDEN_STATUSES.includes(String(event.status ?? "").toLowerCase())) return false;

    // A date in the past means the event is over; no date means it is still being planned.
    const start = startTime(event);
    return start === null || start >= Date.now() - DAY_MS;
}

export function isOnlineEvent(event: ExploreEvent) {
    return Boolean(event.isOnline) || String(event.locationType ?? "").toLowerCase() === "online" || Boolean(event.meetingLink);
}

export function getCategory(event: ExploreEvent) {
    return event.category || event.type || "Event";
}

export function getVenue(event: ExploreEvent) {
    return event.venueAddress || event.location || event.locationName || "Location TBD";
}

export function getCreator(event: ExploreEvent) {
    return event.creatorName || event.organizer || event.createdBy || "Eventful creator";
}

export function getCreatorInitials(event: ExploreEvent) {
    const initials = getCreator(event)
        .split(/\s+/)
        .map((part) => part.charAt(0))
        .join("")
        .slice(0, 2)
        .toUpperCase();

    return initials || "EV";
}

/** "Sat, 19 Dec · 8:00 PM", as the approved design writes it. */
export function formatWhen(event: ExploreEvent) {
    const date = new Date(event.date ?? "");
    if (Number.isNaN(date.getTime())) return "Date to be announced";

    const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
    const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const time = date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
    return `${weekday}, ${day} · ${time.toUpperCase()}`;
}

export function formatPrice(price: number) {
    return price === 0 ? "Free" : `₦${price.toLocaleString("en-GB")}`;
}

/** Days until the event starts; negative once it has started. */
function daysAway(event: ExploreEvent) {
    const date = new Date(event.date ?? "").getTime();
    if (Number.isNaN(date)) return Infinity;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return (date - todayStart) / DAY_MS;
}

export function startsWithin(event: ExploreEvent, days: number) {
    const away = daysAway(event);
    return away >= 0 && away < days;
}

export type EventStatus = "sold" | "almost" | "today" | "free" | null;

/** The one badge the card shows, in the design's order of importance. */
export function getEventStatus(event: ExploreEvent): EventStatus {
    const { sold, capacity, ratio } = getTicketProgress(event);

    if (sold !== null && capacity > 0 && sold >= capacity) return "sold";
    if (ratio >= 80) return "almost";
    if (startsWithin(event, 1)) return "today";
    if (getEventPrice(event) === 0) return "free";
    return null;
}
