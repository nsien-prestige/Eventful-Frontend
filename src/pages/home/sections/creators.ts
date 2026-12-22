import type { HomeEvent } from "../home-data";
import { escapeHtml } from "../../../utils/escapeHtml";
import { arrowIcon } from "../icons";

const PROMISES = [
    "Event page editor with images, schedule and ticket tiers",
    "Ticket sales with secure checkout",
    "QR check-in on event day",
    "Sales and attendance in your dashboard",
];

export function creatorsSection() {
    const promises = PROMISES.map(
        (promise) => `<li class="row center home__promise"><span class="home__dash"></span><span class="t-body c-inverse">${promise}</span></li>`,
    ).join("");

    return `
        <section class="section section--dark">
            <div class="shell row center home__creators">
                <div class="grow stack home__creatorsLead">
                    <span class="t-eyebrow c-accent-inverse">For creators</span>
                    <h2 class="t-h2 c-inverse">Publish an event, sell the tickets, <span class="c-accent-inverse">see the numbers.</span></h2>
                    <p class="t-lg c-inverse-muted">Build your event page with images, a schedule and as many ticket tiers as you need — then watch sales and check-ins while the event is live.</p>
                    <ul class="stack home__promises">${promises}</ul>
                    <div class="row center home__creatorsActions">
                        <a class="btn btn--inverse btn--lg" href="/create">Create an event</a>
                        <a class="link c-accent-inverse" href="/dashboard">See your dashboard${arrowIcon}</a>
                    </div>
                </div>
                <div class="home__salesSlot" id="home-sales"></div>
            </div>
        </section>
    `;
}

/** The first upcoming event with ticket tiers stands in for "your dashboard". */
export function salesPanel(events: HomeEvent[]) {
    const event = events.find((candidate) => candidate.tiers.length > 0);
    if (!event) return "";

    const rows = event.tiers
        .map(
            (tier) =>
                `<tr><td class="strong">${escapeHtml(tier.name)}</td><td class="num">${escapeHtml(tier.price)}</td><td class="num">${escapeHtml(tier.sold)}</td></tr>`,
        )
        .join("");

    return `
        <div class="panel panel--paper">
            <div class="row between center home__salesHead">
                <h3 class="t-h4">${escapeHtml(event.title)}</h3>
                <span class="t-table c-muted">Ticket sales</span>
            </div>
            <table class="table">
                <thead><tr><th scope="col">Ticket tier</th><th scope="col" class="num">Price</th><th scope="col" class="num">Sold</th></tr></thead>
                <tbody>${rows}</tbody>
            </table>
            ${capacityMeter(event)}
        </div>
    `;
}

function capacityMeter(event: HomeEvent) {
    if (event.capacity <= 0) return "";

    const filled = Math.min(100, Math.round((event.ticketsSold / event.capacity) * 100));

    return `
        <div class="meter home__meter">
            <div class="meter__legend"><span>Capacity filled</span><span class="c-second">${event.ticketsSold} of ${event.capacity}</span></div>
            <div class="meter__track"><div class="meter__fill" style="width:${filled}%"></div></div>
        </div>
    `;
}
