import { getSavedEventIds } from "../../utils/event-engagement";
import type { ExploreEvent } from "./eventFacts";
import { getCategory, getCreator, getEventPrice, getVenue, isOnlineEvent, startsWithin, startTime } from "./eventFacts";

export const PAGE_SIZE = 9;

export type PriceFilter = "all" | "free" | "paid";
export type ModeFilter = "all" | "physical" | "online";
export type DateFilter = "all" | "today" | "week" | "month";
export type SortOrder = "soonest" | "latest" | "price-low" | "price-high" | "title";

export type ExploreState = {
    search: string;
    /** Set from the ?city= Home sends; Explore has no control of its own for it. */
    city: string;
    category: string;
    price: PriceFilter;
    mode: ModeFilter;
    date: DateFilter;
    sort: SortOrder;
    savedOnly: boolean;
    page: number;
};

const EMPTY_STATE: ExploreState = {
    search: "",
    city: "",
    category: "All",
    price: "all",
    mode: "all",
    date: "all",
    sort: "soonest",
    savedOnly: false,
    page: 1,
};

/** Shared by the filter bar and the results list for one visit to the page. */
export const state: ExploreState = { ...EMPTY_STATE };

export function clearFilters() {
    Object.assign(state, EMPTY_STATE);
}

const DATE_WINDOW_DAYS: Record<Exclude<DateFilter, "all">, number> = { today: 1, week: 7, month: 31 };

export const PRICE_LABELS: Record<PriceFilter, string> = { all: "All", free: "Free", paid: "Paid" };
export const MODE_LABELS: Record<ModeFilter, string> = { all: "All", physical: "In person", online: "Online" };
export const DATE_LABELS: Record<DateFilter, string> = { all: "Any time", today: "Today", week: "This week", month: "This month" };
export const SORT_LABELS: Record<SortOrder, string> = {
    soonest: "Soonest",
    latest: "Latest",
    "price-low": "Price: low to high",
    "price-high": "Price: high to low",
    title: "A–Z",
};

/**
 * One readable phrase per filter the results are actually narrowed by, so the
 * count the page shows can never disagree with what is applied. Sort is not
 * here: it reorders results, it does not remove any.
 */
export function describeActiveFilters(includeSearch = true): string[] {
    const applied: string[] = [];

    if (includeSearch && state.search.trim()) applied.push(`search “${state.search.trim()}”`);
    if (state.city.trim()) applied.push(state.city.trim());
    if (state.category !== "All") applied.push(state.category);
    if (state.price !== "all") applied.push(PRICE_LABELS[state.price]);
    if (state.mode !== "all") applied.push(MODE_LABELS[state.mode]);
    if (state.date !== "all") applied.push(DATE_LABELS[state.date]);
    if (state.savedOnly) applied.push("saved only");

    return applied;
}

function matchesSearch(event: ExploreEvent, term: string) {
    if (!term) return true;

    return [event.title, event.description, getCategory(event), getCreator(event), getVenue(event)]
        .some((value) => String(value ?? "").toLowerCase().includes(term));
}

function matchesFilters(event: ExploreEvent, term: string, city: string, savedIds: string[]) {
    if (!matchesSearch(event, term)) return false;
    if (city && !getVenue(event).toLowerCase().includes(city)) return false;
    if (state.category !== "All" && getCategory(event) !== state.category) return false;
    if (state.price !== "all" && (getEventPrice(event) === 0) !== (state.price === "free")) return false;
    if (state.mode !== "all" && isOnlineEvent(event) !== (state.mode === "online")) return false;
    if (state.date !== "all" && !startsWithin(event, DATE_WINDOW_DAYS[state.date])) return false;
    if (state.savedOnly && !savedIds.includes(String(event.publicId))) return false;

    return true;
}

/** Events without a usable date sort last, whichever way the list runs. */
function byDate(a: ExploreEvent, b: ExploreEvent, newestFirst: boolean) {
    const timeA = startTime(a);
    const timeB = startTime(b);

    if (timeA === null || timeB === null) return Number(timeA === null) - Number(timeB === null);
    return newestFirst ? timeB - timeA : timeA - timeB;
}

function compare(a: ExploreEvent, b: ExploreEvent) {
    switch (state.sort) {
        case "latest":
            return byDate(a, b, true);
        case "price-low":
            return getEventPrice(a) - getEventPrice(b);
        case "price-high":
            return getEventPrice(b) - getEventPrice(a);
        case "title":
            return String(a.title ?? "").localeCompare(String(b.title ?? ""));
        default:
            return byDate(a, b, false);
    }
}

export function selectEvents(events: ExploreEvent[]) {
    const term = state.search.trim().toLowerCase();
    const city = state.city.trim().toLowerCase();
    const savedIds = getSavedEventIds();

    return events.filter((event) => matchesFilters(event, term, city, savedIds)).sort(compare);
}

export function listCategories(events: ExploreEvent[]) {
    return ["All", ...new Set(events.map(getCategory))].sort((a, b) => (a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b)));
}
