/* The analytics view for a single event: its headline figures, the revenue
   each ticket tier brought in, and how much of the room has checked in. */

import { escapeHtml } from "../../utils/escapeHtml";
import { statsRowHtml } from "./summary";
import {
    eventLocation,
    statusBadge,
    ticketTiers,
    type DashboardEvent,
    type EventStats,
    type TicketTier,
} from "./dashboard-data";
import { formatDate, formatDateTime, money, moneyShort } from "./format";

/** Three tier colours, reused in order, matching the design's share bar. */
const TIER_COLOURS = ["var(--accent)", "var(--ink)", "var(--rule-2)"];

export function analyticsViewHtml(event: DashboardEvent, stats: EventStats): string {
    return `
        <div class="stack db-analytics__head">
            <span class="t-eyebrow c-accent">Analytics</span>
            <h1 class="t-h2">${escapeHtml(event.title)}</h1>
            <p class="t-meta c-muted">${formatDateTime(event.date)} · ${escapeHtml(eventLocation(event) || "Location not set")}</p>
        </div>

        <div class="tablewrap">
            <table class="table">
                <thead>
                    <tr>
                        <th scope="col" class="db-col-analytics">Event</th>
                        <th scope="col">Date</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="num">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="strong">${escapeHtml(event.title)}</td>
                        <td>${formatDate(event.date)}</td>
                        <td>${statusBadge(event)}</td>
                        <td class="num">
                            <span class="row db-actions">
                                <button type="button" class="btn btn--quiet btn--xs db-actions__hide" data-action="hide">Hide analytics</button>
                                <button type="button" class="btn btn--quiet btn--xs" data-action="edit" data-id="${escapeHtml(event.id)}" aria-label="Edit — ${escapeHtml(event.title)}">Edit</button>
                            </span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <section class="panel db-analytics__panel">
            ${statsHtml(stats)}
            <div class="row db-analytics__cols">
                ${tiersHtml(ticketTiers(event), stats)}
                ${checkInHtml(stats)}
            </div>
        </section>
    `;
}

function statsHtml(stats: EventStats): string {
    return statsRowHtml(
        [
            { value: moneyShort(stats.revenue), label: "Revenue", tone: "c-accent" },
            { value: String(stats.ticketsSold), label: "Tickets sold" },
            { value: String(stats.attendees), label: "Attendees" },
            {
                value: String(stats.scannedCount),
                label: "Checked in",
                sub: stats.scannedCount === 0 ? "nobody scanned yet" : undefined,
                tone: "c-success",
            },
        ],
        "db-stats--panel"
    );
}

function tiersHtml(tiers: TicketTier[], stats: EventStats): string {
    const rows = tiers.map((tier) => ({
        name: tier.name,
        sold: tier.sold,
        revenue: tier.sold * tier.price,
    }));

    const total = rows.reduce((sum, row) => sum + row.revenue, 0);
    const soldAcrossTiers = rows.reduce((sum, row) => sum + row.sold, 0);

    // shortcut: per-tier sold counts are only written by the mock, so with none the
    // breakdown falls back to one row; upgrade by grouping payments on ticketTier.
    const body = soldAcrossTiers > 0
        ? rows
              .map(
                  (row) => `
            <tr>
                <td class="strong">${escapeHtml(row.name)}</td>
                <td class="num">${row.sold}</td>
                <td class="num">${money(row.revenue)}</td>
            </tr>`
              )
              .join("")
        : `<tr><td class="strong">All tickets</td><td class="num">${stats.ticketsSold}</td><td class="num">${money(stats.revenue)}</td></tr>`;

    return `
        <div class="grow stack db-analytics__tiers">
            <h2 class="t-table c-muted">Payment breakdown</h2>
            <div class="rule"></div>
            <div class="tablewrap">
                <table class="table">
                    <thead>
                        <tr><th scope="col">Tier</th><th scope="col" class="num">Sold</th><th scope="col" class="num">Revenue</th></tr>
                    </thead>
                    <tbody>${body}</tbody>
                </table>
            </div>
            ${total > 0 ? shareHtml(rows, total) : ""}
        </div>
    `;
}

function shareHtml(rows: { name: string; revenue: number }[], total: number): string {
    // Rounding each share on its own can leave the bar short of full width, so
    // the last tier takes whatever is left.
    let left = 100;

    const shares = rows.map((row, i) => {
        const percent = i === rows.length - 1 ? left : Math.round((row.revenue / total) * 100);
        left -= percent;

        return { name: row.name, percent, colour: TIER_COLOURS[i % TIER_COLOURS.length] };
    });

    const description = shares.map((s) => `${s.name} ${s.percent} percent`).join(", ");

    return `
        <div class="row db-share" role="img" aria-label="Revenue share: ${escapeHtml(description)}">
            ${shares
                .map(
                    (s) =>
                        `<span style="width:${s.percent}%;background:${s.colour}"></span>`
                )
                .join("")}
        </div>
        <div class="row db-share__legend">
            ${shares
                .map(
                    (s) => `<span class="row center">
                        <span class="db-share__dot" style="background:${s.colour}"></span>
                        <span class="t-sm c-second">${escapeHtml(s.name)}</span>
                    </span>`
                )
                .join("")}
        </div>
    `;
}

function checkInHtml(stats: EventStats): string {
    const percent = stats.attendees > 0
        ? Math.round((stats.scannedCount / stats.attendees) * 100)
        : 0;

    return `
        <div class="stack db-analytics__checkin">
            <h2 class="t-table c-muted">Check-in rate</h2>
            <div class="rule"></div>
            ${checkInRow("Scanned", stats.scannedCount)}
            ${checkInRow("Total attendees", stats.attendees)}
            ${checkInRow("Not checked in", Math.max(0, stats.attendees - stats.scannedCount), true)}
            <div class="meter">
                <div class="meter__legend"><span>Checked in</span><span class="c-second">${percent}%</span></div>
                <div class="meter__track"><div class="meter__fill" style="width:${percent}%"></div></div>
            </div>
            ${stats.scannedCount === 0 ? `<p class="t-sm c-muted">Scanning opens when doors open on the day.</p>` : ""}
        </div>
    `;
}

function checkInRow(label: string, value: number, last = false): string {
    return `
        <div class="row between center db-checkin__row${last ? " db-checkin__row--last" : ""}">
            <span class="t-body">${label}</span><span class="t-h4">${value}</span>
        </div>
    `;
}
