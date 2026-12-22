/* Loading and shaping the dashboard's data: one place that talks to the API
   modules, plus the formatters the views share. */

import { getToken } from "../../utils/auth";
import { getMyEvents } from "../../api/my-events.api";
import { getEventAnalytics } from "../../api/analytics.api";

export interface TicketTier {
    name: string;
    price: number;
    /** The backend writes no per-tier sold count; see the shortcut in
       analytics-panel.ts. It stays so the breakdown lights up when it does. */
    sold: number;
}

export interface DashboardEvent {
    id: string;
    title: string;
    date: string;
    /** When the event finishes. Absent on events that never set one. */
    endDate?: string | null;
    /** The API has sent either of these, depending on how the event was made. */
    location?: string;
    venueAddress?: string;
    status: string;
    /** jsonb on the backend, so the values arrive untyped. */
    tickets?: unknown[];
}

export interface EventStats {
    ticketsSold: number;
    revenue: number;
    attendees: number;
    scannedCount: number;
}

/** An event with the analytics that belong to it, once both have loaded. */
export interface EventRow {
    event: DashboardEvent;
    stats: EventStats | null;
}

export interface Totals {
    revenue: number;
    ticketsSold: number;
    attendees: number;
    /** Events that have sold at least one ticket — the "across N events" line. */
    sellingEvents: number;
    activeEvents: number;
}

/** The dashboard reads analytics per event and adds them up itself, so every
   total on the page is the sum of the numbers shown beside it. */
export async function loadDashboard(): Promise<EventRow[]> {
    const token = getToken();
    if (!token) throw new Error("Not signed in");

    const events: DashboardEvent[] = (await getMyEvents(token)) ?? [];

    const stats = await Promise.all(
        events.map((event) =>
            getEventAnalytics(token, event.id).then(toStats).catch(() => null)
        )
    );

    return events.map((event, i) => ({ event, stats: stats[i] }));
}

/** The one place analytics figures are trusted. The API types them as numbers
   but does not guarantee it, and payments are stored in kobo, so both the
   coercion and the single division to naira belong here and nowhere else. */
function toStats(raw: unknown): EventStats {
    const row = (raw ?? {}) as Record<string, unknown>;

    return {
        ticketsSold: Number(row.ticketsSold) || 0,
        revenue: (Number(row.revenue) || 0) / 100,
        attendees: Number(row.attendees) || 0,
        scannedCount: Number(row.scannedCount) || 0,
    };
}

export function totalsOf(rows: EventRow[]): Totals {
    return {
        revenue: sum(rows, (s) => s.revenue),
        ticketsSold: sum(rows, (s) => s.ticketsSold),
        attendees: sum(rows, (s) => s.attendees),
        sellingEvents: rows.filter((r) => (r.stats?.ticketsSold ?? 0) > 0).length,
        activeEvents: rows.filter((r) => statusKey(r.event) === "published").length,
    };
}

/** A field the API leaves out would otherwise turn every total into NaN. */
function sum(rows: EventRow[], pick: (stats: EventStats) => number): number {
    return rows.reduce((total, r) => total + (r.stats ? Number(pick(r.stats)) || 0 : 0), 0);
}

// ── status ──────────────────────────────────────────────────────────────────

export type StatusKey = "published" | "sold" | "ended" | "cancelled";

/** The backend's own vocabulary. CLOSED means capacity reached — sold out, not
   finished — and nothing there ever ends an event, so "ended" is read off the
   date instead. There is no draft status. */
const STATUSES: Record<string, StatusKey> = {
    active: "published",
    published: "published",
    closed: "sold",
    sold: "sold",
    ended: "ended",
    cancelled: "cancelled",
    canceled: "cancelled",
};

/** The one place a raw status becomes something the page can show. Anything
   unrecognised stays "published" rather than leaking the raw word onto a badge. */
export function statusKey(event: DashboardEvent): StatusKey {
    const key = STATUSES[String(event.status ?? "").toLowerCase()] ?? "published";

    // Cancelled outranks the calendar; a sold-out event that has been and gone
    // is over, like any other.
    if (key === "cancelled") return key;
    if (hasFinished(event)) return "ended";

    return key;
}

function hasFinished(event: DashboardEvent): boolean {
    const finishes = event.endDate || event.date;
    if (!finishes) return false;

    const when = new Date(finishes);
    return !Number.isNaN(when.getTime()) && when.getTime() < Date.now();
}

const BADGE_MARKS: Record<StatusKey, string> = {
    published: "● Published",
    sold: "▪ Sold out",
    ended: "▪ Ended",
    cancelled: "✕ Cancelled",
};

export function statusBadge(event: DashboardEvent): string {
    const key = statusKey(event);
    return `<span class="badge badge--${key}">${BADGE_MARKS[key]}</span>`;
}

// ── event fields ────────────────────────────────────────────────────────────

export function eventLocation(event: DashboardEvent): string {
    return event.location || event.venueAddress || "";
}

/** Tiers arrive as untyped jsonb, so each field is coerced before it is used in
   arithmetic or rendered. */
export function ticketTiers(event: DashboardEvent): TicketTier[] {
    if (!Array.isArray(event.tickets)) return [];

    return event.tickets.map((tier) => {
        const row = (tier ?? {}) as Record<string, unknown>;
        return {
            name: String(row.name ?? "Ticket"),
            price: Number(row.price) || 0,
            sold: Number(row.sold) || 0,
        };
    });
}
