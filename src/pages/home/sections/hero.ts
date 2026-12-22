import { formatToday } from "../home-data";
import { escapeHtml } from "../../../utils/escapeHtml";

/** The city names come from event locations, so they are escaped like any API text. */
export function cityOptions(cities: string[]) {
    const options = cities.map((city) => `<option>${escapeHtml(city)}</option>`);
    return ['<option value="">All cities</option>', ...options].join("");
}

export function heroSection() {
    return `
        <section class="shell home__hero">
            <div class="row end home__heroTop">
                <div class="grow stack home__heroLead">
                    <div class="row center home__eyebrows">
                        <span class="t-eyebrow c-accent">Events across Nigeria</span>
                        <span class="t-eyebrow c-muted">${formatToday(new Date())}</span>
                    </div>
                    <h1 class="t-hero">Find what’s on,<br>and <span class="c-accent">get your ticket.</span></h1>
                </div>
                <div class="stack home__heroAside">
                    <div class="rule rule--heavy"></div>
                    <p class="t-lg c-second">Music, tech, food, fashion and comedy in Lagos and Abuja. Book in a minute and show the QR code at the door — nothing to print, no box-office queue.</p>
                </div>
            </div>

            <form class="stack home__find" id="home-find">
                <div class="rule"></div>
                <div class="row end home__findRow">
                    <div class="field grow">
                        <label class="field__label" for="home-q">Search events</label>
                        <div class="field__control"><input id="home-q" name="q" type="search" placeholder="Event name or keyword"></div>
                    </div>
                    <div class="field home__findCity">
                        <label class="field__label" for="home-city">City</label>
                        <div class="field__control">
                            <select class="select" id="home-city" name="city"><option value="">All cities</option></select>
                        </div>
                    </div>
                    <button class="btn btn--lg" type="submit">Find events</button>
                </div>
                <div class="rule rule--heavy"></div>
                <p class="t-body c-muted">Running something yourself? <a href="/create">Publish an event on Eventful.</a></p>
            </form>
        </section>
    `;
}
