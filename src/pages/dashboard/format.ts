/* How the dashboard writes money, dates and prices. Kept apart from loading so
   a shared formatter can replace this file without touching the data layer. */

import type { TicketTier } from "./dashboard-data";

/** ₦85,000 — the exact figure, for table cells and tier revenue. */
export function money(amount: number): string {
    return "₦" + Math.round(amount).toLocaleString("en-GB");
}

/** ₦5.04M — only where the approved design abbreviates, and only at a million,
   which is the one threshold this page uses. */
export function moneyShort(amount: number): string {
    return amount < 1_000_000 ? money(amount) : moneyMillions(amount);
}

/** ₦0.88M — chart labels stay in millions below the threshold too, so the bars
   can be read against one another. */
export function moneyMillions(amount: number): string {
    return "₦" + (amount / 1_000_000).toFixed(2) + "M";
}

/** Every event has a date; an em dash is only for a value we cannot read. */
export function formatDate(date: string): string {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
    });
}

export function formatDateTime(date: string): string {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    const time = parsed.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" });
    return `${formatDate(date)} · ${time}`;
}

/** Price comes from the ticket tiers — the backend has no price column. The
   design shows an em dash when an event has no tickets at all, and "Free" when
   every tier costs nothing. With several tiers the cheapest one is shown. */
export function formatPrice(tiers: TicketTier[]): string {
    if (tiers.length === 0) return "—";

    const cheapest = Math.min(...tiers.map((tier) => tier.price));
    return cheapest > 0 ? money(cheapest) : "Free";
}
