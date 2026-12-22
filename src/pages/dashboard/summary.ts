/* Stat tiles: the four headline figures under "Overview", and the row of them
   inside the analytics panel. Both rows are the same component. */

import type { Totals } from "./dashboard-data";
import { moneyShort } from "./format";

export interface Tile {
    value: string;
    label: string;
    sub?: string;
    /** A colour utility from base.css, e.g. "c-accent". */
    tone?: string;
}

export function statsRowHtml(tiles: Tile[], extraClass = ""): string {
    return `
        <div class="row db-stats ${extraClass}">
            ${tiles
                .map(
                    (tile) => `
                <div class="stat grow">
                    <span class="stat__value${tile.tone ? " " + tile.tone : ""}">${tile.value}</span>
                    <span class="stat__label">${tile.label}</span>
                    ${tile.sub ? `<span class="stat__sub">${tile.sub}</span>` : ""}
                </div>`
                )
                .join("")}
        </div>
    `;
}

/** With no events the same four figures show as zero, so the page keeps its
   shape and the creator can see what will fill in. */
export function summaryHtml(totals: Totals, hasEvents: boolean): string {
    const tone = hasEvents ? undefined : "c-muted";
    const nothing = "nothing yet";

    const tiles: Tile[] = [
        {
            value: hasEvents ? moneyShort(totals.revenue) : "₦0",
            label: "Total revenue",
            sub: hasEvents ? "before fees" : nothing,
            tone,
        },
        {
            value: totals.ticketsSold.toLocaleString("en-GB"),
            label: "Tickets sold",
            sub: hasEvents ? `across ${count(totals.sellingEvents, "event")}` : nothing,
            tone,
        },
        {
            value: totals.attendees.toLocaleString("en-GB"),
            label: "Total attendees",
            sub: hasEvents ? "ticket holders" : nothing,
            tone,
        },
        {
            value: String(totals.activeEvents),
            label: "Active events",
            sub: hasEvents ? "still selling" : nothing,
            tone,
        },
    ];

    return `
        <h2 class="t-table c-muted">Overview</h2>
        <div class="rule rule--heavy db-stats__rule"></div>
        ${statsRowHtml(tiles)}
        <div class="rule"></div>
    `;
}

function count(n: number, noun: string): string {
    return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
