import { getMyEvents } from "../../api/my-events.api";
import { getEventAnalytics } from "../../api/analytics.api";

export interface EventAnalytics {
    ticketsSold: number;
    revenue: number;
    attendees: number;
}

export interface MyEvent {
    id: string;
    publicId: string;
    title: string;
    /** NOT NULL on the backend, so every event has one. */
    date: string;
    category?: string;
    capacity?: number;
    /** jsonb tiers: `{ name, price, quantity }`, untyped and never trusted. */
    tickets?: unknown[];
    venueAddress?: string;
    location?: string;
    locationType?: string;
    isOnline?: boolean;
    status?: string;
    analytics: EventAnalytics | null;
}

/** Which tab a row belongs under, and which badge it wears. */
export type Phase = "upcoming" | "soldout" | "past" | "cancelled";
export type Tab = "all" | "upcoming" | "past";
export type SortKey = "date-desc" | "date-asc" | "title" | "revenue" | "tickets";

export const SORT_LABELS: Record<SortKey, string> = {
    "date-desc": "Newest first",
    "date-asc": "Oldest first",
    title: "A – Z",
    revenue: "Most revenue",
    tickets: "Most sold",
};

/** How each tab reads inside a sentence: "none is upcoming matching …". */
export const TAB_PHRASES: Record<Exclude<Tab, "all">, string> = {
    upcoming: "upcoming",
    past: "in the past",
};

export const TAB_LABELS: Record<Tab, string> = {
    all: "All",
    upcoming: "Upcoming",
    past: "Past",
};

/** The one place a status and a date become a phase.
    CLOSED means sold out, not finished: only the date ends an event. */
export function phaseOf(event: MyEvent): Phase {
    const status = String(event.status ?? "").toUpperCase();
    if (status === "CANCELLED") return "cancelled";
    if (new Date(event.date).getTime() < Date.now()) return "past";
    return status === "CLOSED" ? "soldout" : "upcoming";
}

/** Figures arrive as untyped JSON, so every count is coerced and floored at 0. */
function count(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

/** Sales come from `/analytics/event/:id` alone: the event row carries no count. */
export function soldOf(event: MyEvent): number {
    return count(event.analytics?.ticketsSold);
}

/** Events made in the app send no `capacity`, only tiers, so sum their quantities. */
export function capacityOf(event: MyEvent): number {
    if (event.capacity) return count(event.capacity);
    const tiers = Array.isArray(event.tickets) ? event.tickets : [];
    return tiers.reduce<number>((total, tier) => total + count((tier as { quantity?: unknown })?.quantity), 0);
}

/** Ticket holders, paid or free. `null` when analytics failed, so nothing is known. */
export function holdersOf(event: MyEvent): number | null {
    if (!event.analytics) return null;
    return Math.max(event.analytics.attendees, event.analytics.ticketsSold);
}

export function locationOf(event: MyEvent): string {
    const online = Boolean(event.isOnline) || String(event.locationType ?? "").toLowerCase() === "online";
    if (online) return "Online event";
    return event.venueAddress || event.location || "Venue TBD";
}

export function formatDay(date: string): string {
    // en-GB gives "Sat 19 Dec"; the approved screens punctuate it "Sat, 19 Dec".
    return new Date(date)
        .toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
        .replace(/^(\S+) /, "$1, ");
}

export function formatTime(date: string): string {
    return new Date(date)
        .toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })
        .toUpperCase();
}

export function formatNaira(amount: number): string {
    return `₦${Math.round(amount).toLocaleString("en-GB")}`;
}

/** A sold-out event is still ahead of you, so it stays under Upcoming;
    a cancelled one is filed under Past. */
const PHASE_TABS: Record<Phase, Exclude<Tab, "all">> = {
    upcoming: "upcoming",
    soldout: "upcoming",
    past: "past",
    cancelled: "past",
};

function tabOf(event: MyEvent): Exclude<Tab, "all"> {
    return PHASE_TABS[phaseOf(event)];
}

export function countByTab(events: MyEvent[]): Record<Tab, number> {
    const phases = events.map(tabOf);
    return {
        all: events.length,
        upcoming: phases.filter(p => p === "upcoming").length,
        past: phases.filter(p => p === "past").length,
    };
}

export function selectEvents(events: MyEvent[], tab: Tab, search: string, sort: SortKey): MyEvent[] {
    const term = search.trim().toLowerCase();
    const matched = events.filter(event => {
        const onTab = tab === "all" || tabOf(event) === tab;
        const found = !term
            || event.title.toLowerCase().includes(term)
            || (event.category ?? "").toLowerCase().includes(term)
            || locationOf(event).toLowerCase().includes(term);
        return onTab && found;
    });

    const time = (event: MyEvent) => new Date(event.date).getTime();

    return matched.sort((a, b) => {
        switch (sort) {
            case "date-asc": return time(a) - time(b);
            case "title": return a.title.localeCompare(b.title);
            case "revenue": return (b.analytics?.revenue ?? 0) - (a.analytics?.revenue ?? 0);
            case "tickets": return soldOf(b) - soldOf(a);
            default: return time(b) - time(a);
        }
    });
}

/** The API never promises these are numbers, and `revenue` arrives in kobo
    (`payment.amount` is naira × 100), so it is divided once, here at the edge. */
function readAnalytics(raw: unknown): EventAnalytics {
    const figures = (raw ?? {}) as Record<string, unknown>;
    return {
        ticketsSold: count(figures.ticketsSold),
        revenue: (Number(figures.revenue) || 0) / 100,
        attendees: count(figures.attendees),
    };
}

/** Analytics are per-event and optional: one failure must not lose the list. */
export async function loadMyEvents(token: string): Promise<MyEvent[]> {
    const raw = await getMyEvents(token);
    // On a 401 the API module redirects and resolves undefined; never paint over it.
    if (!raw) return new Promise<MyEvent[]>(() => {});

    return Promise.all(
        raw.map(async (event: MyEvent) => {
            try {
                return { ...event, analytics: readAnalytics(await getEventAnalytics(token, event.id)) };
            } catch {
                return { ...event, analytics: null };
            }
        })
    );
}
