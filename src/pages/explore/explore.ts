import { getAllEvents } from "../../api/events.api";
import type { ExploreEvent } from "./eventFacts";
import { isBrowsable } from "./eventFacts";
import { LOADING_REFINEMENTS, renderLoadFailed, renderResults, renderSkeletons } from "./exploreResults";
import { renderRefinements, renderSearchRow, syncFilterBar, wireFilterBar } from "./exploreFilters";
import { clearFilters, state } from "./exploreState";
import "./explore.css";

function pageShell() {
    return `
        <div class="explore-page">
            <section class="shell ex-head">
                <div class="row end between ex-head__row">
                    <div class="stack ex-head__title">
                        <span class="t-eyebrow c-accent">Live events</span>
                        <h1 class="t-h2">Find your <span class="c-accent">next experience.</span></h1>
                    </div>
                    <span class="t-table c-muted ex-head__count" id="exploreCount" role="status">— events</span>
                </div>
            </section>

            ${renderSearchRow()}

            <div id="exploreRefine" class="shell ex-filters">${LOADING_REFINEMENTS}</div>

            <section class="shell ex-results">
                <div id="exploreResults">${renderSkeletons()}</div>
            </section>
        </div>
    `;
}

/** Home sends its search here as ?q= and ?city=. */
function applyQueryFilters() {
    const params = new URLSearchParams(window.location.search);
    state.search = params.get("q")?.trim() ?? "";
    state.city = params.get("city")?.trim() ?? "";
}

function setCount(total: number) {
    const count = document.getElementById("exploreCount");
    if (count) count.textContent = `${total} event${total === 1 ? "" : "s"}`;
}

/** Only the newest render may touch the DOM; a slow one is abandoned. */
let currentRender = 0;

export async function renderExplore() {
    const app = document.getElementById("app")!;
    const render = ++currentRender;

    // The state outlives one render, so each visit starts from the URL alone.
    clearFilters();
    applyQueryFilters();
    app.innerHTML = pageShell();

    const refine = document.getElementById("exploreRefine")!;
    const results = document.getElementById("exploreResults")!;

    let events: ExploreEvent[];
    try {
        // Closed and cancelled events are dropped once, so the chips, the count
        // and the results all speak about the same set.
        events = (await getAllEvents()).filter(isBrowsable);
    } catch {
        if (render !== currentRender) return;

        refine.innerHTML = "";
        results.innerHTML = renderLoadFailed();
        results.querySelector("[data-reload]")?.addEventListener("click", () => void renderExplore());
        return;
    }

    if (render !== currentRender) return;

    refine.className = "";
    refine.innerHTML = renderRefinements(events);

    const update = () => {
        setCount(renderResults(results, events, update));
        syncFilterBar(app);
    };

    wireFilterBar(app, update);
    update();
}
