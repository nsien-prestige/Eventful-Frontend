import { escapeHtml } from "../../utils/escapeHtml";
import {
    SORT_LABELS, TAB_LABELS,
    type MyEvent, type SortKey, type Tab,
    countByTab, formatNaira, soldOf,
} from "./events-data";
import { chevronIcon, gridIcon, listIcon, searchIcon } from "./icons";

export interface ToolbarState {
    tab: Tab;
    sort: SortKey;
    search: string;
    view: "list" | "grid";
}

function statCell(value: string, label: string, sub: string, muted: boolean): string {
    return `<div class="stat grow">
        <span class="stat__value${muted ? " c-muted" : ""}">${value}</span>
        <span class="stat__label">${label}</span>
        <span class="stat__sub">${sub}</span>
    </div>`;
}

export function renderStats(events: MyEvent[] | null): string {
    if (!events) {
        return `<div class="myev-stats">
            ${statCell("—", "Total events", "loading", true)}
            ${statCell("—", "Tickets sold", "loading", true)}
            ${statCell("—", "Total revenue", "loading", true)}
            ${statCell("—", "Attendees", "loading", true)}
        </div>`;
    }

    const sum = (pick: (event: MyEvent) => number) => events.reduce((total, event) => total + pick(event), 0);
    const counts = countByTab(events);
    const tickets = sum(soldOf);
    const revenue = sum(event => event.analytics?.revenue ?? 0);
    const attendees = sum(event => event.analytics?.attendees ?? 0);
    const none = events.length === 0;
    const nothing = "nothing yet";

    return `<div class="myev-stats">
        ${statCell(String(events.length), "Total events", none ? nothing : `${counts.upcoming} upcoming, ${counts.past} past`, none)}
        ${statCell(String(tickets), "Tickets sold", none ? nothing : `across ${events.length} ${events.length === 1 ? "event" : "events"}`, none)}
        ${statCell(formatNaira(revenue), "Total revenue", none ? nothing : "before fees", none)}
        ${statCell(String(attendees), "Attendees", none ? nothing : "ticket holders on the list", none)}
    </div>`;
}

export function renderHeader(): string {
    return `<div class="myev-head">
        <div class="stack">
            <span class="t-eyebrow c-accent">Your events</span>
            <h1 class="t-h2" tabindex="-1">My events</h1>
        </div>
        <a class="btn btn--lg" href="/create/new">Create event</a>
    </div>`;
}

export function renderControls(state: ToolbarState): string {
    const viewButton = (view: "list" | "grid", icon: string, label: string) => `
        <button class="control myev-viewbtn${state.view === view ? " control--active" : ""}" type="button"
            data-view="${view}" aria-pressed="${state.view === view}" aria-label="${label}">${icon}</button>`;

    return `<div class="myev-controls" id="myev-controls">
        <label class="control myev-search" for="myev-q">
            ${searchIcon}
            <span class="visually-hidden">Search your events</span>
            <input id="myev-q" type="search" placeholder="Search your events…" value="${escapeHtml(state.search)}">
        </label>
        <label class="control myev-sort" for="myev-sort">
            <span class="control__label">Sort</span>
            <select class="control__value" id="myev-sort">
                ${(Object.keys(SORT_LABELS) as SortKey[]).map(key =>
                    `<option value="${key}"${state.sort === key ? " selected" : ""}>${SORT_LABELS[key]}</option>`).join("")}
            </select>
            ${chevronIcon}
        </label>
        <div class="myev-views">
            ${viewButton("list", listIcon, "List view")}
            ${viewButton("grid", gridIcon, "Grid view")}
        </div>
    </div>`;
}

export function renderTabs(events: MyEvent[], tab: Tab): string {
    const counts = countByTab(events);
    return `<div class="myev-tabs" role="tablist" aria-label="Filter events by status">
        ${(Object.keys(TAB_LABELS) as Tab[]).map(key => `
        <button class="tab myev-tab${tab === key ? " tab--active" : ""}" type="button" role="tab"
            aria-selected="${tab === key}" data-tab="${key}">
            ${TAB_LABELS[key]} <span class="tab__count">${counts[key]}</span>
        </button>`).join("")}
    </div>`;
}
