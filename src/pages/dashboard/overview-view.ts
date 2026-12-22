/* The dashboard's default view: headline figures, the per-event chart and the
   events table — or, with no events yet, an invitation to create one. */

import type { EventRow, Totals } from "./dashboard-data";
import { summaryHtml } from "./summary";
import { eventsSectionHtml } from "./events-table";

export function overviewViewHtml(rows: EventRow[], totals: Totals): string {
    if (rows.length === 0) return emptyViewHtml(totals);

    const missing = rows.filter((row) => !row.stats).length;

    return `
        ${headerHtml()}
        ${missing ? noticeHtml(missing) : ""}
        ${summaryHtml(totals, true)}
        ${totals.sellingEvents > 0 ? chartHtml() : ""}
        <div class="db-events">${eventsSectionHtml(rows)}</div>
    `;
}

function headerHtml(): string {
    return `
        <div class="row between end db-header">
            <div class="stack db-header__titles">
                <span class="t-eyebrow c-accent">Creator</span>
                <h1 class="t-h2">Creator Dashboard</h1>
            </div>
            <a class="btn btn--lg" href="/create/new">Create event</a>
        </div>
    `;
}

/** Totals are summed from each event's analytics, so a call that failed would
   quietly make every figure too low. Say so rather than show a wrong total. */
function noticeHtml(missing: number): string {
    return `
        <div class="alert alert--info db-notice">
            <div class="stack">
                <p class="t-h4">${missing === 1 ? "One event's" : `${missing} events'`} figures are missing</p>
                <p class="t-sm c-second">The totals and the chart below leave ${missing === 1 ? "it" : "them"} out, so they read low. Reload to try again.</p>
            </div>
        </div>
    `;
}

function chartHtml(): string {
    return `
        <h2 class="t-table c-muted db-chart__title">Revenue &amp; tickets per event</h2>
        <div class="panel db-chart">
            <div class="row db-chart__legend">
                <span class="row center"><span class="db-chart__swatch db-chart__swatch--revenue"></span><span class="t-sm c-second">Revenue (₦)</span></span>
                <span class="row center"><span class="db-chart__swatch db-chart__swatch--tickets"></span><span class="t-sm c-second">Tickets sold</span></span>
            </div>
            <div class="db-chart__canvas"><canvas id="db-revenue-chart"></canvas></div>
            <div class="row between db-chart__axes">
                <span>Left axis — revenue</span>
                <span>Right axis — tickets sold</span>
            </div>
        </div>
    `;
}

function emptyViewHtml(totals: Totals): string {
    return `
        ${headerHtml()}
        ${summaryHtml(totals, false)}
        <div class="empty db-empty">
            <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <rect x="6" y="12" width="36" height="30" stroke="currentColor" stroke-width="2"/>
                <path d="M6 22h36M16 6v10M32 6v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <h2 class="t-h3">No events yet</h2>
            <p class="t-body c-second">Create your first event and it’ll appear here, with revenue, ticket sales and check-ins as they happen.</p>
            <div class="row db-empty__actions">
                <a class="btn" href="/create/new">Create your first event</a>
                <a class="btn btn--outline" href="/create">See how it works</a>
            </div>
        </div>
        <p class="t-sm c-muted db-empty__note">The revenue chart and the events table appear once your first event has a ticket sale.</p>
    `;
}
