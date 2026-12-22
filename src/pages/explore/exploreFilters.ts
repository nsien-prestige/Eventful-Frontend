import { escapeHtml } from "../../utils/escapeHtml";
import { FLAG_FILLED, FLAG_OUTLINE } from "./icons";
import type { ExploreEvent } from "./eventFacts";
import { getCategory, getVenue } from "./eventFacts";
import type { DateFilter, ModeFilter, PriceFilter, SortOrder } from "./exploreState";
import {
    DATE_LABELS,
    MODE_LABELS,
    PRICE_LABELS,
    SORT_LABELS,
    clearFilters,
    describeActiveFilters,
    listCategories,
    state,
} from "./exploreState";

const SEARCH_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const CARET_ICON = `<svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

function options(labels: Record<string, string>, selected: string) {
    return Object.entries(labels)
        .map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`)
        .join("");
}

/** A labelled dropdown in the design's boxed-control style. */
function selectControl(name: string, label: string, labels: Record<string, string>, selected: string) {
    return `
        <label class="control ex-filters__control" data-control="${name}">
            <span class="control__label">${label}</span>
            <select class="control__value" name="${name}" aria-label="${label}">${options(labels, selected)}</select>
            ${CARET_ICON}
        </label>
    `;
}

/** Three things worth trying, taken from the events that actually loaded. */
function hintsRow(events: ExploreEvent[]) {
    const hints = [...new Set(events.map(getCategory))].slice(0, 2).concat([...new Set(events.map(getVenue))].slice(0, 1));

    const links = hints
        .map((hint) => `<button class="link ex-filters__hint" type="button" data-hint="${escapeHtml(hint)}">${escapeHtml(hint)}</button>`)
        .join(" · ");

    return `<span class="t-sm c-muted ex-filters__hints"${hints.length ? "" : " hidden"}>Try: ${links}</span>`;
}

export function renderSearchRow() {
    return `
        <section class="shell ex-search">
            <div class="row ex-search__row">
                <label class="control grow" for="exploreSearch">
                    ${SEARCH_ICON}
                    <span class="field__label visually-hidden">Search events</span>
                    <input id="exploreSearch" type="search" name="search" placeholder="Search events, artists, venues…" value="${escapeHtml(state.search)}">
                </label>
                ${selectControl("sort", "Sort", SORT_LABELS, state.sort)}
                <button class="control ex-search__saved" type="button" name="savedOnly" aria-pressed="false">
                    ${FLAG_OUTLINE}
                    <span class="control__value">Saved only</span>
                </button>
            </div>
        </section>
    `;
}

/** Categories and filters, built once the events are in. */
export function renderRefinements(events: ExploreEvent[]) {
    return `
        <section class="shell ex-cats">
            <div class="row row--wrap ex-cats__row">
                ${listCategories(events)
                    .map((category) => `<button class="chip" type="button" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`)
                    .join("")}
            </div>
        </section>

        <section class="shell ex-filters">
            <div class="rule"></div>
            <div class="row center ex-filters__row">
                ${selectControl("price", "Price", PRICE_LABELS, state.price)}
                ${selectControl("mode", "Format", MODE_LABELS, state.mode)}
                ${selectControl("date", "When", DATE_LABELS, state.date)}
                <button class="link ex-filters__clear" type="button" data-clear-filters hidden>Clear all filters</button>
                ${hintsRow(events)}
            </div>
            <div class="rule"></div>
            <p class="t-sm c-second ex-filters__applied" hidden></p>
        </section>
    `;
}

/** The design marks a filter that narrows the results; sort never does. */
const ACTIVE_WHEN_NOT: Record<string, string> = { price: "all", mode: "all", date: "all" };

/** Brings the controls in line with the state after any change. */
export function syncFilterBar(root: ParentNode) {
    const saved = root.querySelector<HTMLButtonElement>("[name='savedOnly']");
    if (saved) {
        saved.classList.toggle("control--active", state.savedOnly);
        saved.setAttribute("aria-pressed", String(state.savedOnly));
        saved.innerHTML = `${state.savedOnly ? FLAG_FILLED : FLAG_OUTLINE}<span class="control__value">Saved only</span>`;
    }

    root.querySelectorAll<HTMLElement>("[data-category]").forEach((chip) => {
        chip.classList.toggle("chip--active", chip.dataset.category === state.category);
    });

    root.querySelectorAll<HTMLElement>("[data-control]").forEach((control) => {
        const name = control.dataset.control ?? "";
        const value = String(selectedValue(name));
        const select = control.querySelector("select");
        if (select) select.value = value;
        control.classList.toggle("control--active", name in ACTIVE_WHEN_NOT && value !== ACTIVE_WHEN_NOT[name]);
    });

    const search = root.querySelector<HTMLInputElement>("#exploreSearch");
    if (search && search.value !== state.search) search.value = state.search;

    const applied = describeActiveFilters();
    const appliedLine = root.querySelector<HTMLElement>(".ex-filters__applied");
    if (appliedLine) {
        appliedLine.hidden = applied.length === 0;
        appliedLine.textContent = `${applied.length} filter${applied.length === 1 ? "" : "s"} in use — ${applied.join(", ")}.`;
    }

    const clear = root.querySelector<HTMLElement>(".ex-filters__clear");
    if (clear) clear.hidden = applied.length === 0;

    const hints = root.querySelector<HTMLElement>(".ex-filters__hints");
    if (hints) hints.hidden = applied.length > 0;
}

function selectedValue(name: string) {
    if (name === "sort") return state.sort;
    if (name === "price") return state.price;
    if (name === "mode") return state.mode;
    return state.date;
}

function applySelect(name: string, value: string) {
    if (name === "sort") state.sort = value as SortOrder;
    if (name === "price") state.price = value as PriceFilter;
    if (name === "mode") state.mode = value as ModeFilter;
    if (name === "date") state.date = value as DateFilter;
}

/** Wired once; `onChange` re-renders the results and re-syncs the controls. */
export function wireFilterBar(root: ParentNode, onChange: () => void) {
    const change = () => {
        state.page = 1;
        onChange();
    };

    const search = root.querySelector<HTMLInputElement>("#exploreSearch");
    search?.addEventListener("input", () => {
        state.search = search.value;
        change();
    });

    root.querySelectorAll<HTMLSelectElement>("[data-control] select").forEach((select) => {
        select.addEventListener("change", () => {
            applySelect(select.name, select.value);
            change();
        });
    });

    root.querySelector<HTMLButtonElement>("[name='savedOnly']")?.addEventListener("click", () => {
        state.savedOnly = !state.savedOnly;
        change();
    });

    root.querySelectorAll<HTMLElement>("[data-category]").forEach((chip) => {
        chip.addEventListener("click", () => {
            state.category = chip.dataset.category ?? "All";
            change();
        });
    });

    root.querySelectorAll<HTMLElement>("[data-hint]").forEach((hint) => {
        hint.addEventListener("click", () => {
            state.search = hint.dataset.hint ?? "";
            change();
        });
    });

    root.querySelector<HTMLElement>("[data-clear-filters]")?.addEventListener("click", () => {
        clearFilters();
        onChange();
    });
}
