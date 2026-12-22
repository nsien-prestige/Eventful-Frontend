export function closingSection() {
    return `
        <section class="shell home__closing">
            <div class="rule rule--heavy"></div>
            <div class="row end home__closingRow">
                <h2 class="t-h2 grow">Ready when <span class="c-accent">you are.</span></h2>
                <div class="stack home__closingAside">
                    <p class="t-lg c-second">Create a free account to save events, keep every ticket in one place, and publish events of your own.</p>
                    <div class="row home__closingActions">
                        <a class="btn btn--lg" href="/signup">Sign up</a>
                        <a class="btn btn--outline btn--lg" href="/explore">Browse events</a>
                    </div>
                </div>
            </div>
        </section>
    `;
}
