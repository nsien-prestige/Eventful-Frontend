import { formatClock, formatDate, formatNaira, formatShortDate, formatTime } from "./format";

/** The API stores several of these fields loosely (agenda and tickets are
 *  untyped JSON columns), so the raw shape is described optimistically and
 *  normalised once, here, at the boundary. */
type RawTicket = {
    name?: string;
    price?: number | string;
    quantity?: number | string;
    sold?: number | string;
    isFree?: boolean;
};

type RawAgendaSlot = {
    time?: string;
    startTime?: string;
    endTime?: string;
    title?: string;
    description?: string;
    host?: string;
};

export type RawEvent = {
    id?: string;
    publicId?: string;
    title?: string;
    category?: string;
    summary?: string;
    description?: string;
    eventType?: string;
    locationType?: string;
    isOnline?: boolean;
    meetingLink?: string | null;
    venueAddress?: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    imageUrl?: string | null;
    organizer?: string;
    creatorName?: string;
    date?: string;
    endDate?: string;
    status?: string;
    capacity?: number | string;
    totalTickets?: number | string;
    /** What the real endpoint returns; the others are the mock's names. */
    attendeesCount?: number | string;
    ticketsLeft?: number | string | null;
    ticketsSold?: number | string;
    bookingsCount?: number | string;
    price?: number | string;
    tickets?: RawTicket[];
    agenda?: RawAgendaSlot[];
};

export type TicketTier = {
    name: string;
    price: number;
    available: number;
    isSoldOut: boolean;
};

export type AgendaSlot = {
    time: string;
    title: string;
    description: string;
    host: string;
};

/** Whether tickets can be had at all, and if not, why. */
export type Availability = "open" | "sold-out" | "cancelled" | "ended";

export type EventView = {
    /** Route id, used for links, sharing and per-event preferences. */
    publicId: string;
    /** What the payment API expects; falls back to the public id. */
    paymentId: string;
    title: string;
    category: string;
    paragraphs: string[];
    dateLabel: string;
    timeLabel: string;
    shortDateLabel: string;
    isOnline: boolean;
    locationLabel: string;
    locationUrl: string | null;
    typeLabel: string;
    priceLabel: string;
    unitPrice: number;
    isFree: boolean;
    capacity: number;
    sold: number;
    filledPercent: number;
    isAlmostFull: boolean;
    availability: Availability;
    tiers: TicketTier[];
    /** True when the tiers came from the API rather than being derived from
     *  a single flat price, in which case listing them would just repeat it. */
    hasTierList: boolean;
    agenda: AgendaSlot[];
    organizer: string;
    imageUrl: string | null;
};

const ALMOST_FULL_PERCENT = 80;

function toNumber(value: unknown): number {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeTiers(raw: RawTicket[]): TicketTier[] {
    return raw.map((ticket) => {
        // A tier saved without a quantity is open, not sold out: the create
        // form does not require one.
        // shortcut: the API sends no per-tier `sold`, so `available` is really
        // just the tier's quantity and a full tier only shows as sold out once
        // the server refuses it. Upgrade when the event payload carries sold.
        const quantity = toNumber(ticket.quantity);
        const available = quantity > 0
            ? Math.max(0, quantity - toNumber(ticket.sold))
            : Number.POSITIVE_INFINITY;

        // The name is what checkout sends, and the server matches on the stored
        // one, so a tier saved without a name cannot be bought at all.
        const name = ticket.name?.trim() || "";

        return {
            name,
            price: toNumber(ticket.price),
            available: name ? available : 0,
            isSoldOut: name ? available === 0 : true,
        };
    });
}

function normalizeAgenda(raw: RawAgendaSlot[]): AgendaSlot[] {
    return raw
        .filter((slot) => Boolean(slot?.title))
        .map((slot) => {
            const span = [slot.startTime, slot.endTime]
                .filter((part): part is string => Boolean(part))
                .map(formatClock)
                .join(" \u2014 ");
            return {
                time: span || formatClock(slot.time || ""),
                title: slot.title || "",
                description: slot.description || "",
                host: slot.host || "",
            };
        });
}

/** Meeting links are organizer input, and escaping does not stop a
 *  `javascript:` URL from running when the link is clicked. */
function safeWebUrl(value: string | null | undefined): string | null {
    if (!value) return null;
    try {
        const url = new URL(value, window.location.origin);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
        return null;
    }
}

function resolveLocation(event: RawEvent, isOnline: boolean) {
    if (isOnline) {
        return { label: "Online event", url: safeWebUrl(event.meetingLink) };
    }

    const address = event.venueAddress || event.location || "";
    if (!address) return { label: "Venue TBD", url: null };

    const url = event.latitude && event.longitude
        ? `https://www.google.com/maps?q=${event.latitude},${event.longitude}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

    return { label: address, url };
}

function resolveTypeLabel(event: RawEvent, isOnline: boolean): string {
    const place = isOnline ? "Online" : "In person";
    const kind = event.category?.trim();
    return kind ? `${place} \u00B7 ${kind}` : place;
}

/** The API returns parsed JSON, so the response is only known to be an
 *  object here; every field below is coerced or defaulted individually. */
function asRawEvent(value: unknown): RawEvent {
    return value !== null && typeof value === "object" ? value as RawEvent : {};
}

export function normalizeEvent(response: unknown, publicId: string): EventView {
    const event = asRawEvent(response);
    const isOnline = Boolean(event.isOnline)
        || String(event.locationType || "").toLowerCase() === "online"
        || Boolean(event.meetingLink);

    const rawTickets = Array.isArray(event.tickets) ? event.tickets : [];
    const apiTiers = normalizeTiers(rawTickets);

    const flatPrice = toNumber(event.price);
    const paidTierPrices = apiTiers.map((tier) => tier.price).filter((price) => price > 0);
    const unitPrice = flatPrice > 0
        ? flatPrice
        : paidTierPrices.length > 0 ? Math.min(...paidTierPrices) : 0;
    const isFree = unitPrice === 0;

    const capacity = toNumber(event.capacity)
        || toNumber(event.totalTickets)
        || rawTickets.reduce((total, ticket) => total + toNumber(ticket.quantity), 0);
    const sold = toNumber(event.attendeesCount)
        || toNumber(event.ticketsSold)
        || toNumber(event.bookingsCount);
    const filledPercent = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0;

    // The endpoint states how many are left; without a capacity there is no limit.
    const ticketsLeft = event.ticketsLeft === null || event.ticketsLeft === undefined
        ? (capacity > 0 ? Math.max(0, capacity - sold) : null)
        : toNumber(event.ticketsLeft);

    const tiers = apiTiers.length > 0
        ? apiTiers
        : [{
            name: isFree ? "Free entry" : "General admission",
            price: unitPrice,
            available: ticketsLeft ?? Number.POSITIVE_INFINITY,
            isSoldOut: ticketsLeft !== null && ticketsLeft <= 0,
        }];

    const isSoldOut = tiers.every((tier) => tier.isSoldOut) || ticketsLeft === 0;
    const status = String(event.status || "").toLowerCase();
    const endsAt = new Date(event.endDate || event.date || "");
    const hasEnded = !Number.isNaN(endsAt.getTime()) && endsAt.getTime() < Date.now();

    // CLOSED is what the backend sets once capacity is reached.
    const availability: Availability = status === "cancelled"
        ? "cancelled"
        : hasEnded ? "ended"
        : status === "closed" || isSoldOut ? "sold-out"
        : "open";
    const location = resolveLocation(event, isOnline);
    const description = event.description || event.summary || "";
    const endTime = formatTime(event.endDate);
    const startTime = formatTime(event.date);

    return {
        publicId,
        paymentId: event.id || publicId,
        title: event.title?.trim() || "Untitled event",
        category: event.category?.trim() || "Event",
        paragraphs: description.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean),
        dateLabel: formatDate(event.date) || "To be announced",
        timeLabel: (startTime && endTime ? `${startTime} \u2014 ${endTime}` : startTime || endTime)
            || "To be announced",
        shortDateLabel: formatShortDate(event.date),
        isOnline,
        locationLabel: location.label,
        locationUrl: location.url,
        typeLabel: resolveTypeLabel(event, isOnline),
        priceLabel: isFree
            ? "Free"
            : tiers.length > 1 ? `From ${formatNaira(unitPrice)}` : formatNaira(unitPrice),
        unitPrice,
        isFree,
        capacity,
        sold,
        filledPercent,
        isAlmostFull: availability === "open" && filledPercent >= ALMOST_FULL_PERCENT,
        availability,
        tiers,
        hasTierList: apiTiers.length > 0,
        agenda: normalizeAgenda(Array.isArray(event.agenda) ? event.agenda : []),
        organizer: event.organizer?.trim() || event.creatorName?.trim() || "",
        imageUrl: safeWebUrl(event.imageUrl),
    };
}
