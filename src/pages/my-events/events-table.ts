import { escapeHtml } from "../../utils/escapeHtml";
import {
    type MyEvent, type Phase,
    capacityOf, formatDay, formatTime, locationOf, phaseOf, soldOf,
} from "./events-data";
import { kebabIcon } from "./icons";

const BADGES: Record<Phase, { className: string; text: string }> = {
    upcoming: { className: "badge--published", text: "● Published" },
    soldout: { className: "badge--sold", text: "▪ Sold out" },
    past: { className: "badge--ended", text: "▪ Ended" },
    cancelled: { className: "badge--cancelled", text: "✕ Cancelled" },
};

function statusBadge(event: MyEvent): string {
    const badge = BADGES[phaseOf(event)];
    return `<span class="badge ${badge.className}">${badge.text}</span>`;
}

function titleCell(event: MyEvent): string {
    const link = `<a class="myev-title" href="/event/${encodeURIComponent(event.publicId)}">${escapeHtml(event.title)}</a>`;
    const category = event.category ? `<span class="ecard__cat myev-cat">${escapeHtml(event.category)}</span>` : "";
    return `<td class="strong">${link}${category}</td>`;
}

function dateCell(event: MyEvent): string {
    return `<td>${formatDay(event.date)}<br><span class="t-sm c-muted">${formatTime(event.date)}</span></td>`;
}

function soldMeter(event: MyEvent): string {
    const capacity = capacityOf(event);
    if (!capacity) return `<span class="t-sm c-muted">No tickets yet</span>`;
    const sold = soldOf(event);
    const percent = Math.min(100, Math.round((sold / capacity) * 100));
    return `<div class="meter">
        <div class="meter__legend"><span>${sold} / ${capacity}</span><span class="c-second">${percent}%</span></div>
        <div class="meter__track"><div class="meter__fill" style="width:${percent}%"></div></div>
    </div>`;
}

/** View / Edit / Stats differ by phase, exactly as the approved rows do.
    Every row repeats these words, so each one is named after its event. */
function actionButtons(event: MyEvent): string {
    const phase = phaseOf(event);
    const name = escapeHtml(event.title);
    const href = `/event/${encodeURIComponent(event.publicId)}`;
    const view = `<a class="btn btn--quiet btn--xs" href="${href}" aria-label="View ${name}">View</a>`;
    const edit = `<button class="btn btn--quiet btn--xs" type="button" data-action="edit" aria-label="Edit ${name}">Edit</button>`;
    const stats = `<a class="btn btn--quiet btn--xs" href="/dashboard" aria-label="Stats for ${name}">Stats</a>`;
    // A sold-out event is still ahead of you, so it keeps View and Edit.
    const ahead = phase === "upcoming" || phase === "soldout";
    const lead = ahead ? `${view}${edit}` : stats;

    return `${lead}
        <button class="btn btn--quiet btn--xs myev-danger" type="button" data-action="delete" aria-label="Delete ${name}">Delete</button>
        <button class="iconbtn myev-kebab" type="button" data-action="menu"
            aria-haspopup="menu" aria-expanded="false"
            aria-label="More options for ${name}">${kebabIcon}</button>`;
}

export function renderTable(events: MyEvent[]): string {
    return `<div class="tablewrap">
        <table class="table myev-table">
            <thead>
                <tr>
                    <th scope="col" class="myev-col-event">Event</th>
                    <th scope="col">Date</th>
                    <th scope="col">Location</th>
                    <th scope="col" class="myev-col-sold">Sold</th>
                    <th scope="col">Status</th>
                    <th scope="col" class="num">Actions</th>
                </tr>
            </thead>
            <tbody>
                ${events.map(event => `
                <tr data-id="${escapeHtml(event.id)}">
                    ${titleCell(event)}
                    ${dateCell(event)}
                    <td>${escapeHtml(locationOf(event))}</td>
                    <td>${soldMeter(event)}</td>
                    <td>${statusBadge(event)}</td>
                    <td class="num"><span class="myev-actions">${actionButtons(event)}</span></td>
                </tr>`).join("")}
            </tbody>
        </table>
    </div>`;
}

/** Grid view: the toggle is in the approved toolbar, so it renders the same
    rows as shared event cards rather than a second designed layout. */
export function renderGrid(events: MyEvent[]): string {
    return `<div class="myev-grid">
        ${events.map(event => `
        <article class="ecard myev-card" data-id="${escapeHtml(event.id)}">
            <div class="ecard__body">
                ${event.category ? `<span class="ecard__cat">${escapeHtml(event.category)}</span>` : ""}
                <span class="ecard__title">${escapeHtml(event.title)}</span>
                <div class="ecard__meta">
                    <span>${formatDay(event.date)} · ${formatTime(event.date)}</span>
                    <span>${escapeHtml(locationOf(event))}</span>
                </div>
                ${soldMeter(event)}
            </div>
            <div class="ecard__foot">
                ${statusBadge(event)}
                <span class="myev-actions">${actionButtons(event)}</span>
            </div>
        </article>`).join("")}
    </div>`;
}
