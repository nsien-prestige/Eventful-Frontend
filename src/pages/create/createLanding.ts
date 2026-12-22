import "./createLanding.css";

const STEPS = [
    {
        number: "01",
        title: "Build the page",
        body: "Add your visuals, ticket tiers, schedule, and all the details attendees actually care about.",
    },
    {
        number: "02",
        title: "Open sales",
        body: "Publish, share the link, and watch registrations come in. Live tracking at every step.",
    },
    {
        number: "03",
        title: "Run it smoothly",
        body: "Single-scan QR check-in, live capacity, and a full picture of the night when it\u2019s done.",
    },
];

const FEATURES = ["Ticket tiers", "Live analytics", "QR check-in", "Secure payments"];

function heroSection() {
    return `
        <section class="shell cl-hero">
            <div class="row center cl-hero__row">
                <div class="grow stack cl-hero__copy">
                    <span class="t-eyebrow c-accent">For creators</span>
                    <h1 class="t-hero">Your event.<br><span class="c-accent">Your page.</span><br>Your crowd.</h1>
                    <p class="t-lg c-second cl-hero__lede">
                        Build a polished event page, open ticket sales, and manage everything
                        from one place &mdash; in minutes, not hours.
                    </p>
                    <div class="row cl-hero__actions">
                        <a class="btn btn--lg" href="/create/new">Start creating</a>
                        <a class="btn btn--outline btn--lg" href="/explore">Browse events</a>
                    </div>
                    <ul class="row row--wrap cl-hero__features">
                        ${FEATURES.map((feature) => `<li class="chip">${feature}</li>`).join("")}
                    </ul>
                </div>
                ${sampleFigure()}
            </div>
        </section>
    `;
}

/** An invented event page, labelled as an example so its figures are never read as real results. */
function sampleFigure() {
    return `
        <figure class="cl-sample">
            <div class="panel cl-sample__panel">
                <div class="row between center cl-sample__head">
                    <span class="t-table c-muted">Example event page</span>
                    <span class="badge badge--published"><span aria-hidden="true">&#9679;</span> Published</span>
                </div>
                <div class="cl-sample__art">
                    <svg viewBox="0 0 640 170" width="640" height="170" aria-hidden="true">
                        <rect width="640" height="170" fill="#14110E"/>
                        <g fill="none" stroke="#A62B1A" stroke-width="3">
                            <circle cx="320" cy="180" r="60"/>
                            <circle cx="320" cy="180" r="105"/>
                        </g>
                        <circle cx="320" cy="52" r="24" fill="#F7F4ED"/>
                    </svg>
                </div>
                <div class="cl-sample__body">
                    <p class="t-h4">Moonlight Rooftop Series</p>
                    <p class="t-sm c-muted cl-sample__sub">Limited seats &middot; Premium access &middot; QR check-in</p>
                    <div class="row cl-sample__stats">
                        <div class="stat grow"><span class="stat__value">&#8358;8.4M</span><span class="stat__label">Revenue</span></div>
                        <div class="stat grow"><span class="stat__value">1,284</span><span class="stat__label">Tickets</span></div>
                        <div class="stat grow"><span class="stat__value">92%</span><span class="stat__label">Capacity</span></div>
                    </div>
                </div>
            </div>
            <figcaption class="t-sm c-muted cl-sample__caption">
                Example only &mdash; the figures above are made up to show what a creator sees,
                not results from a real event.
            </figcaption>
        </figure>
    `;
}

function stepsSection() {
    return `
        <section class="section section--subtle">
            <div class="shell">
                <div class="stack cl-steps__head">
                    <span class="t-eyebrow c-accent">How it works</span>
                    <h2 class="t-h2">From idea to <span class="c-accent">doors open.</span></h2>
                </div>
                <div class="rule rule--heavy"></div>
                <ol class="row cl-steps">
                    ${STEPS.map((step) => `
                        <li class="stack grow cl-step">
                            <span class="t-numeral c-accent">${step.number}</span>
                            <h3 class="t-h3">${step.title}</h3>
                            <p class="t-body c-second">${step.body}</p>
                        </li>
                    `).join("")}
                </ol>
            </div>
        </section>
    `;
}

function closingSection() {
    return `
        <section class="shell cl-closing">
            <div class="rule rule--heavy"></div>
            <div class="row end cl-closing__row">
                <h2 class="t-h2 grow">Build something<br><span class="c-accent">worth talking about.</span></h2>
                <div class="stack cl-closing__aside">
                    <p class="t-lg c-second">Free to start. Goes live in minutes. No spreadsheets, no stress.</p>
                    <div class="row cl-closing__actions">
                        <a class="btn btn--lg" href="/create/new">Get started free</a>
                        <a class="btn btn--outline btn--lg" href="/dashboard">See the dashboard</a>
                    </div>
                </div>
            </div>
        </section>
    `;
}

export function renderCreateLanding() {
    const app = document.getElementById("app")!;

    app.innerHTML = `
        <div class="cl">
            ${heroSection()}
            ${stepsSection()}
            ${closingSection()}
        </div>
    `;
}
