import { eventCard, eventCardSkeleton } from "../event-card";
import type { HomeEvent } from "../home-data";
import { arrowIcon } from "../icons";

const UPCOMING_COUNT = 6;

export function upcomingSection() {
    return `
        <section class="shell section">
            <div class="row between end home__upcomingHead">
                <div class="stack home__sectionHead home__sectionHead--flush">
                    <span class="t-eyebrow c-accent">Upcoming</span>
                    <h2 class="t-h2">Happening in the <span class="c-accent">next few weeks.</span></h2>
                </div>
                <a class="link" href="/explore">Explore all events${arrowIcon}</a>
            </div>
            <div class="home__grid" id="home-upcoming">${eventCardSkeleton().repeat(UPCOMING_COUNT)}</div>
        </section>
    `;
}

export function upcomingList(events: HomeEvent[]) {
    if (events.length === 0) return upcomingEmpty();
    return events.slice(0, UPCOMING_COUNT).map((event, index) => eventCard(event, index)).join("");
}

function upcomingEmpty() {
    return `
        <div class="empty home__wide">
            <h3 class="t-h3">No events on sale yet</h3>
            <p class="t-body c-second">Nothing is published for the weeks ahead. Be the first — publish your own event and it will show up here.</p>
            <a class="btn" href="/create">Create an event</a>
        </div>
    `;
}

export function upcomingError() {
    return `
        <div class="alert alert--error home__wide" role="alert">
            <p class="t-body">We couldn’t load events just now. Check your connection and reload the page.</p>
        </div>
    `;
}
