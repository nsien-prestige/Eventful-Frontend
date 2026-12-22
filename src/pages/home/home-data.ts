import { getAllEvents } from "../../api/events.api";

/** Everything the Home page shows about one event, already formatted. */
export type HomeEvent = {
    publicId: string;
    startsAt: number;
    title: string;
    category: string;
    /** null when the API gave no venue; the card supplies the wording. */
    location: string | null;
    isOnline: boolean;
    imageUrl: string | null;
    when: string;
    priceLabel: string;
    priceLead: string;
    tiers: { name: string; price: string; sold: string }[];
    capacity: number;
    ticketsSold: number;
};

/** The ticket tiers are a jsonb column, so every field is unknown until checked. */
type ApiTicket = { name?: unknown; price?: unknown; quantity?: unknown; sold?: unknown };

type ApiEvent = {
    publicId?: string;
    id?: string;
    title?: string;
    category?: string;
    location?: string;
    venueAddress?: string;
    locationType?: string;
    isOnline?: boolean;
    imageUrl?: string | null;
    status?: string;
    date?: string;
    capacity?: unknown;
    ticketsSold?: unknown;
    price?: unknown;
    tickets?: ApiTicket[];
};

/**
 * Hide the statuses that mean "not on sale" rather than allow-listing the live
 * ones: the backend enum is ACTIVE/CLOSED/CANCELLED while the dev mock sends
 * published/draft/ended, and an unknown status must not blank the page.
 */
const HIDDEN_STATUSES = new Set(["closed", "cancelled", "canceled", "draft", "ended"]);

const naira = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
});

/** Numbers can arrive as strings from the API's json columns. */
function toNumber(value: unknown): number | null {
    const parsed = typeof value === "string" ? Number(value) : value;
    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null;
}

function sum(values: (number | null)[]) {
    return values.reduce((total: number, value) => total + (value ?? 0), 0);
}

function money(amount: number) {
    return amount > 0 ? naira.format(amount) : "Free";
}

/** The design writes dates as "Sat, 19 Dec"; en-GB drops the comma, so it is put back. */
function withWeekday(date: Date, weekday: "short" | "long", month: "short" | "long") {
    const name = date.toLocaleDateString("en-GB", { weekday });
    return `${name}, ${date.toLocaleDateString("en-GB", { day: "numeric", month })}`;
}

export function formatDateLine(date: Date) {
    // en-US for the clock: en-GB gives 24-hour time, the design shows "8:00 PM".
    const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `${withWeekday(date, "short", "short")} · ${time}`;
}

export function formatToday(date: Date) {
    return withWeekday(date, "long", "long");
}

/** A tier with no price of its own must not make a paid event read as free. */
function lowestPrice(event: ApiEvent, prices: (number | null)[]) {
    const known = prices.filter((price): price is number => price !== null);
    if (known.length === 0) return toNumber(event.price) ?? 0;
    return Math.min(...known);
}

/** One place decides what Home will show: anything else becomes null here. */
function toHomeEvent(event: ApiEvent): HomeEvent | null {
    const publicId = event.publicId || event.id;
    if (!publicId || !event.date) return null;
    if (HIDDEN_STATUSES.has(String(event.status ?? "").toLowerCase())) return null;

    const starts = new Date(event.date);
    if (Number.isNaN(starts.getTime()) || starts.getTime() <= Date.now()) return null;

    const tickets = event.tickets ?? [];
    const prices = tickets.map((tier) => toNumber(tier.price));
    const price = lowestPrice(event, prices);
    const isOnline = Boolean(event.isOnline) || event.locationType?.toLowerCase() === "online";
    const venue = event.location || event.venueAddress || null;

    return {
        publicId,
        startsAt: starts.getTime(),
        title: event.title || "Untitled event",
        category: event.category || "Event",
        location: isOnline ? "Online" : venue,
        isOnline,
        imageUrl: event.imageUrl || null,
        when: formatDateLine(starts),
        priceLabel: money(price),
        priceLead: price > 0 ? "From" : "Entry",
        tiers: tickets.map((tier, index) => ({
            name: typeof tier.name === "string" && tier.name ? tier.name : "Ticket",
            price: money(prices[index] ?? 0),
            sold: `${toNumber(tier.sold) ?? 0} / ${toNumber(tier.quantity) ?? 0}`,
        })),
        // The list endpoint carries no totals of its own on the real backend.
        capacity: toNumber(event.capacity) ?? sum(tickets.map((tier) => toNumber(tier.quantity))),
        ticketsSold: toNumber(event.ticketsSold) ?? sum(tickets.map((tier) => toNumber(tier.sold))),
    };
}

/** Events still on sale and still to come, soonest first. */
export async function loadUpcomingEvents(): Promise<HomeEvent[]> {
    const events: ApiEvent[] = await getAllEvents();

    return events
        .map(toHomeEvent)
        .filter((event): event is HomeEvent => event !== null)
        .sort((a, b) => a.startsAt - b.startsAt);
}

/** The city filter offers only cities that actually have events on. */
export function citiesOf(events: HomeEvent[]) {
    const cities = events
        .filter((event) => !event.isOnline)
        .map((event) => event.location?.split(",").pop()?.trim())
        .filter((city): city is string => Boolean(city));

    return [...new Set(cities)].sort();
}
