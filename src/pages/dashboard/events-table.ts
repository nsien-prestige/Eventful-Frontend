/* The "My events" table and its search, status filter and row actions. */

import { escapeHtml } from "../../utils/escapeHtml";
import {
    eventLocation,
    statusBadge,
    statusKey,
    ticketTiers,
    type DashboardEvent,
    type EventRow,
} from "./dashboard-data";
import { formatDate, formatPrice } from "./format";

export type RowAction = "analytics" | "edit" | "delete";

export interface TableHandlers {
    onAction: (action: RowAction, eventId: string) => void;
}

export function eventsSectionHtml(rows: EventRow[]): string {
    return `
        <div class="row between center db-events__head">
            <h2 class="t-table c-muted">My events</h2>
            <div class="row db-events__controls">
                <label class="control db-search" for="db-search">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/>
                        <path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                    </svg>
                    <span class="visually-hidden">Search events</span>
                    <input id="db-search" type="search" placeholder="Search events…">
                </label>
                <span class="control db-status">
                    <label class="control__label" for="db-status">Status</label>
                    <select id="db-status">
                        <option value="">All status</option>
                        <option value="published">Published</option>
                        <option value="sold">Sold out</option>
                        <option value="ended">Ended</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </span>
            </div>
        </div>
        <div class="tablewrap db-events__table">${tableHtml(rows)}</div>
    `;
}

export function tableHtml(rows: EventRow[]): string {
    if (rows.length === 0) {
        return `<p class="t-body c-second db-events__none">No events match that search.</p>`;
    }

    return `
        <table class="table">
            <thead>
                <tr>
                    <th scope="col" class="db-col-event">Event</th>
                    <th scope="col">Date</th>
                    <th scope="col">Location</th>
                    <th scope="col" class="num">Price</th>
                    <th scope="col">Status</th>
                    <th scope="col" class="num">Actions</th>
                </tr>
            </thead>
            <tbody>${rows.map((row) => rowHtml(row.event)).join("")}</tbody>
        </table>
    `;
}

function rowHtml(event: DashboardEvent): string {
    const status = statusKey(event);
    const location = eventLocation(event);

    return `
        <tr>
            <td class="strong">${escapeHtml(event.title)}</td>
            <td>${formatDate(event.date)}</td>
            <td>${location ? escapeHtml(location) : "—"}</td>
            <td class="num">${formatPrice(ticketTiers(event))}</td>
            <td>${statusBadge(event)}</td>
            <td class="num">
                <span class="row db-actions">
                    ${actionHtml("analytics", "Analytics", event)}
                    ${status === "ended" || status === "cancelled" ? "" : actionHtml("edit", "Edit", event)}
                    ${actionHtml("delete", "Delete", event)}
                </span>
            </td>
        </tr>
    `;
}

function actionHtml(action: RowAction, label: string, event: DashboardEvent): string {
    const danger = action === "delete" ? " db-actions__delete" : "";

    return `<button type="button" class="btn btn--quiet btn--xs${danger}"
        data-action="${action}" data-id="${escapeHtml(event.id)}"
        aria-label="${label} — ${escapeHtml(event.title)}">${label}</button>`;
}

/** One delegated listener survives the table being re-rendered by a filter. */
export function wireEventsSection(root: HTMLElement, rows: EventRow[], handlers: TableHandlers) {
    const table = root.querySelector<HTMLElement>(".db-events__table")!;
    const search = root.querySelector<HTMLInputElement>("#db-search")!;
    const status = root.querySelector<HTMLSelectElement>("#db-status")!;

    const apply = () => {
        table.innerHTML = tableHtml(filter(rows, search.value, status.value));
    };

    search.addEventListener("input", apply);
    status.addEventListener("change", apply);

    table.addEventListener("click", (e) => {
        const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
        if (!button) return;

        handlers.onAction(button.dataset.action as RowAction, button.dataset.id!);
    });
}

function filter(rows: EventRow[], query: string, status: string): EventRow[] {
    const q = query.trim().toLowerCase();

    return rows.filter(({ event }) => {
        const matchesQuery =
            !q ||
            event.title.toLowerCase().includes(q) ||
            eventLocation(event).toLowerCase().includes(q);

        return matchesQuery && (!status || statusKey(event) === status);
    });
}
