import { getEvent } from "../../api/events.api";
import { navigate } from "../../router";
import { showMessage } from "../../components/notify/notify";
import { createBookingModal, renderBookingModal } from "./booking-modal";
import { renderContent } from "./content";
import { normalizeEvent, type EventView } from "./event-model";
import { renderHero, wireHero } from "./hero";
import { renderSidePanels, wireSidePanels } from "./side-panels";
import { renderTicketPanel, wireTicketPanel } from "./ticket-panel";
import "./event-details.css";

function renderLoading(): string {
    return `
    <div class="ed-page">
        <section class="shell ed-loading">
            <span class="spinner spinner--lg" aria-hidden="true"></span>
            <p class="t-body c-muted">Loading event\u2026</p>
        </section>
    </div>`;
}

function renderPage(event: EventView): string {
    return `
    <div class="ed-page">
        ${renderHero(event)}
        <section class="shell ed-main">
            <div class="row ed-columns">
                ${renderContent(event)}
                <aside class="stack ed-aside">
                    ${renderTicketPanel(event)}
                    ${renderSidePanels(event)}
                </aside>
            </div>
        </section>
        ${renderBookingModal(event)}
    </div>`;
}

function wirePage(root: HTMLElement, event: EventView): void {
    const panels = wireSidePanels(root, event);
    const booking = createBookingModal(root, event);

    wireHero(root, event, () => panels.open("share"));

    wireTicketPanel(root, event, {
        onBook: (order) => booking.open(order),
        onTogglePanel: (name) => panels.toggle(name),
    });
}

export async function renderEventDetails(publicId: string) {
    const app = document.getElementById("app")!;
    app.innerHTML = renderLoading();

    // The visitor can leave while the request is in flight; a late answer must
    // not paint over whatever page they are on now, or redirect them off it.
    const requestedPath = window.location.pathname;
    const stillHere = () => window.location.pathname === requestedPath;

    let response: unknown;
    try {
        response = await getEvent(publicId);
    } catch {
        if (!stillHere()) return;
        showMessage("Could not load this event", "error");
        navigate("/explore");
        return;
    }

    if (!stillHere()) return;

    const event = normalizeEvent(response, publicId);
    app.innerHTML = renderPage(event);
    wirePage(app, event);
}
