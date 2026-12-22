import { showMessage } from "../../components/notify/notify";
import { toggleSavedEvent } from "../../utils/event-engagement";
import { escapeHtml } from "../../utils/escapeHtml";
import type { ExploreEvent } from "./eventFacts";
import { renderEventCard } from "./eventCard";
import { PAGE_SIZE, clearFilters, describeActiveFilters, selectEvents, state } from "./exploreState";

export const LOADING_REFINEMENTS = `
    <div class="rule"></div>
    <div class="row center ex-results__loading" role="status">
        <span class="spinner"></span>
        <span class="t-body c-second">Loading events…</span>
    </div>
    <div class="rule"></div>
`;

const SKELETON_CARD = `
    <div class="skel">
        <div class="skel__art"></div>
        <div class="ex-skel__body">
            <div class="skel__line ex-skel__eyebrow"></div>
            <div class="skel__line ex-skel__title"></div>
            <div class="skel__line"></div>
            <div class="skel__line ex-skel__short"></div>
        </div>
        <div class="ex-skel__foot">
            <div class="skel__line ex-skel__price"></div>
            <div class="skel__line ex-skel__action"></div>
        </div>
    </div>
`;

export function renderSkeletons() {
    return `<div class="ex-results__grid" aria-hidden="true">${SKELETON_CARD.repeat(3)}</div>`;
}

export function renderLoadFailed() {
    return `
        <div class="empty">
            <h2 class="t-h3">Events could not be loaded</h2>
            <p class="t-body c-second">Something went wrong on our side. Check your connection and try again.</p>
            <div class="row ex-results__actions">
                <button class="btn" type="button" data-reload>Try again</button>
            </div>
        </div>
    `;
}

/** Says, in the design's words, exactly why nothing matched. */
function emptyMessage() {
    const term = state.search.trim();
    const applied = describeActiveFilters(false);

    if (!term && !applied.length) return "No events have been published yet. Check back soon.";

    const subject = term ? `“${term}”` : "these filters";
    const narrowed = applied.length ? ` with ${applied.join(" and ")} selected` : "";
    return `Nothing matches ${subject}${narrowed}. Try a different search or widen your filters.`;
}

function renderEmpty() {
    const hasFilters = describeActiveFilters().length > 0;

    return `
        <div class="empty">
            <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="21" cy="21" r="14" stroke="currentColor" stroke-width="2"/><path d="M31.5 31.5 42 42" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M15 21h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <h2 class="t-h3">No events found</h2>
            <p class="t-body c-second">${escapeHtml(emptyMessage())}</p>
            ${hasFilters
                ? `<div class="row ex-results__actions">
                        <button class="btn" type="button" data-clear-filters>Clear all filters</button>
                    </div>`
                : ""}
        </div>
    `;
}

function renderPager(totalPages: number) {
    if (totalPages <= 1) return "";

    const pages = Array.from({ length: totalPages }, (_, index) => index + 1)
        .map((page) =>
            page === state.page
                ? `<span class="pager__btn pager__btn--active" aria-current="page">${page}</span>`
                : `<button class="pager__btn" type="button" data-page="${page}">${page}</button>`,
        )
        .join("");

    const prev = state.page === 1
        ? `<span class="pager__btn pager__btn--off">← Prev</span>`
        : `<button class="pager__btn" type="button" data-page="${state.page - 1}">← Prev</button>`;
    const next = state.page === totalPages
        ? `<span class="pager__btn pager__btn--off">Next →</span>`
        : `<button class="pager__btn" type="button" data-page="${state.page + 1}">Next →</button>`;

    return `<nav class="pager ex-results__pager" aria-label="Results pages">${prev}${pages}${next}</nav>`;
}

/** Fills the results container and returns how many events matched. */
export function renderResults(container: HTMLElement, events: ExploreEvent[], onChange: () => void): number {
    const matching = selectEvents(events);
    const totalPages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
    state.page = Math.min(state.page, totalPages);

    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = matching.slice(start, start + PAGE_SIZE);

    container.innerHTML = pageItems.length
        ? `<div class="ex-results__grid">${pageItems.map(renderEventCard).join("")}</div>${renderPager(totalPages)}`
        : renderEmpty();

    wireResults(container, onChange);
    return matching.length;
}

function wireResults(container: HTMLElement, onChange: () => void) {
    container.querySelectorAll<HTMLElement>("[data-save-id]").forEach((button) => {
        button.addEventListener("click", () => {
            const publicId = button.dataset.saveId;
            if (!publicId) return;

            const saved = toggleSavedEvent(publicId);

            if (saved === null) {
                showMessage("Could not save this event. Your browser is blocking storage.", "error");
                return;
            }

            showMessage(saved ? "Event saved" : "Removed from saved", "success");
            onChange();
            // onChange replaces these nodes, so put the keyboard back where it was.
            container.querySelector<HTMLElement>(`[data-save-id="${CSS.escape(publicId)}"]`)?.focus();
        });
    });

    container.querySelectorAll<HTMLElement>("[data-page]").forEach((button) => {
        button.addEventListener("click", () => {
            state.page = Number(button.dataset.page);
            onChange();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    });

    container.querySelector<HTMLElement>("[data-clear-filters]")?.addEventListener("click", () => {
        clearFilters();
        onChange();
    });
}
