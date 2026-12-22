import { escapeHtml } from "../../utils/escapeHtml";
import { type Tab, TAB_LABELS, TAB_PHRASES } from "./events-data";
import { calendarEmptyIcon, errorIcon, noResultsIcon } from "./icons";

export function renderSkeleton(): string {
    return `<div class="myev-skeleton" aria-busy="true" aria-label="Loading your events">
        ${Array.from({ length: 4 }, () => `<div class="skel skel__line myev-skel-row"></div>`).join("")}
    </div>`;
}

export function renderEmpty(): string {
    return `<div class="empty myev-empty">
        ${calendarEmptyIcon}
        <h2 class="t-h3">No events yet</h2>
        <p class="t-body c-second">Create your first event and it will appear here, with its ticket sales and check-ins.</p>
        <div class="myev-empty-actions">
            <a class="btn" href="/create/new">Create your first event</a>
            <a class="btn btn--outline" href="/create">See how it works</a>
        </div>
    </div>`;
}

/** Filter summary plus the dead end itself, as MyEvents-NoResults shows them. */
export function renderNoResults(total: number, tab: Tab, search: string): string {
    const quoted = search.trim() ? `“${escapeHtml(search.trim())}”` : "";
    const describe = tab === "all"
        ? `none matches ${quoted}`
        : `none is ${TAB_PHRASES[tab]}${quoted ? ` matching ${quoted}` : ""}`;

    return `<div class="myev-summary">
        ${tab === "all" ? "" : `<span class="chip chip--active">${TAB_LABELS[tab]}</span>`}
        ${quoted ? `<span class="control"><span class="control__label">Search</span><span class="control__value">${escapeHtml(search.trim())}</span></span>` : ""}
        <button class="link myev-clear" type="button" data-action="clear">Clear filters</button>
    </div>
    <div class="empty myev-empty">
        ${noResultsIcon}
        <h2 class="t-h3">No events match your filters</h2>
        <p class="t-body c-second">You have ${total} ${total === 1 ? "event" : "events"}, but ${describe}. Clear the filters to see them all.</p>
        <div class="myev-empty-actions">
            <button class="btn" type="button" data-action="clear">Clear filters</button>
            <a class="btn btn--outline" href="/create/new">Create event</a>
        </div>
    </div>`;
}

export function renderLoadError(): string {
    return `<div class="empty myev-empty">
        ${errorIcon}
        <h2 class="t-h3">We couldn’t load your events</h2>
        <p class="t-body c-second">The request didn’t get through. Check your connection and try again.</p>
        <div class="myev-empty-actions">
            <button class="btn" type="button" data-action="retry">Try again</button>
        </div>
    </div>`;
}
