const STEPS = [
    ["01", "Find an event", "Search by name or city, or browse by category on the explore page."],
    ["02", "Get your ticket", "Pick a tier, pay securely, and the ticket lands in your account straight away."],
    ["03", "Show your QR code", "Organisers scan it at the entrance. Nothing to print, no queue at the box office."],
];

export function howItWorksSection() {
    const steps = STEPS.map(
        ([numeral, title, body]) => `
            <div class="stack grow home__step">
                <div class="t-numeral c-accent">${numeral}</div>
                <h3 class="t-h3">${title}</h3>
                <p class="t-body c-second">${body}</p>
            </div>
        `,
    ).join("");

    return `
        <section class="section section--subtle">
            <div class="shell">
                <div class="stack home__sectionHead">
                    <span class="t-eyebrow c-accent">How it works</span>
                    <h2 class="t-h2">Three steps to <span class="c-accent">the door.</span></h2>
                </div>
                <div class="rule rule--heavy"></div>
                <div class="row home__steps">${steps}</div>
            </div>
        </section>
    `;
}
