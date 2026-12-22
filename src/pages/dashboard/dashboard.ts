import "./dashboard.css";
import { getToken } from "../../utils/auth";
import { deleteEvent } from "../../api/deleteEvent.api";
import { showDeleteModal } from "../../components/confirm-delete/confirmDelete";
import { showMessage } from "../../components/notify/notify";
import { escapeHtml } from "../../utils/escapeHtml";
import { loadDashboard, totalsOf, type EventRow } from "./dashboard-data";
import { overviewViewHtml } from "./overview-view";
import { wireEventsSection, type RowAction } from "./events-table";
import { destroyRevenueChart, renderRevenueChart } from "./revenue-chart";
import { analyticsViewHtml } from "./analytics-panel";

type Pane = "overview" | "analytics";

let rows: EventRow[] = [];

export async function renderDashboard() {
    const app = document.getElementById("app")!;
    app.innerHTML = shellHtml();

    const page = document.getElementById("db-page")!;
    const main = document.getElementById("db-main")!;

    page.addEventListener("click", (e) => handleClick(e, main));

    main.innerHTML = `<div class="db-loading"><span class="spinner spinner--lg"></span></div>`;

    try {
        rows = await loadDashboard();
    } catch {
        main.innerHTML = errorHtml();
        return;
    }

    // The router may have replaced the page while the data was in flight.
    if (!main.isConnected) return;

    showOverview(main);
}

function shellHtml(): string {
    return `
        <div class="row db-page" id="db-page">
            <nav class="side db-side" aria-label="Dashboard">
                <div class="stack db-side__links">
                    <span class="t-table c-muted db-side__title">Dashboard</span>
                    <button type="button" class="side__link side__link--active" data-pane="overview" data-action="overview">Overview</button>
                    <a class="side__link" href="/my-events">My events</a>
                    <button type="button" class="side__link" data-pane="analytics" data-action="analytics-pane">Analytics</button>
                </div>
                <div class="stack db-side__foot">
                    <div class="rule"></div>
                    <a class="btn btn--outline btn--block" href="/explore">Browse events</a>
                    <a class="btn btn--block" href="/create/new">Create event</a>
                </div>
            </nav>
            <div class="grow db-main" id="db-main"></div>
        </div>
    `;
}

function errorHtml(): string {
    return `
        <div class="alert alert--error db-error">
            <div class="stack">
                <p class="t-h4">Your dashboard didn’t load</p>
                <p class="t-sm c-second">Check that you are still signed in and that the server is running, then try again.</p>
            </div>
        </div>
        <div class="row db-error__actions"><button type="button" class="btn" data-action="retry">Try again</button></div>
    `;
}

// ── panes ───────────────────────────────────────────────────────────────────

function showOverview(main: HTMLElement) {
    destroyRevenueChart();
    setPane("overview");

    main.innerHTML = overviewViewHtml(rows, totalsOf(rows));

    const canvas = main.querySelector<HTMLCanvasElement>("#db-revenue-chart");
    if (canvas) renderRevenueChart(canvas, rows);

    const events = main.querySelector<HTMLElement>(".db-events");
    if (events) wireEventsSection(events, rows, { onAction: (action, id) => rowAction(main, action, id) });
}

function showAnalytics(main: HTMLElement, eventId: string) {
    const row = rows.find((r) => r.event.id === eventId);
    if (!row) return;

    destroyRevenueChart();
    setPane("analytics");

    main.innerHTML = row.stats
        ? analyticsViewHtml(row.event, row.stats)
        : `<div class="alert alert--error db-error"><p class="t-h4">Analytics for “${escapeHtml(row.event.title)}” didn’t load.</p></div>
           <div class="row db-error__actions"><button type="button" class="btn" data-action="hide">Back to overview</button></div>`;
}

function setPane(pane: Pane) {
    document.querySelectorAll<HTMLElement>(".db-side [data-pane]").forEach((link) => {
        const active = link.dataset.pane === pane;
        link.classList.toggle("side__link--active", active);

        // An empty aria-current reads as "false", so the attribute has to carry
        // a real token or go away entirely.
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
}

// ── actions ─────────────────────────────────────────────────────────────────

function handleClick(e: Event, main: HTMLElement) {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!target) return;

    switch (target.dataset.action) {
        case "retry":
            renderDashboard();
            break;
        case "overview":
        case "hide":
            showOverview(main);
            break;
        case "analytics-pane":
            openFirstAnalytics(main);
            break;
        case "edit":
            editComingSoon();
            break;
    }
}

/** The sidebar's Analytics item has no event of its own, so it opens the first
   event that has sales — the only one with anything to show. */
function openFirstAnalytics(main: HTMLElement) {
    const first = rows.find((r) => (r.stats?.ticketsSold ?? 0) > 0);

    if (!first) {
        showMessage("No event has sold a ticket yet, so there is nothing to show.", "error");
        return;
    }

    showAnalytics(main, first.event.id);
}

function rowAction(main: HTMLElement, action: RowAction, eventId: string) {
    if (action === "analytics") showAnalytics(main, eventId);
    if (action === "edit") editComingSoon();
    if (action === "delete") askDelete(main, eventId);
}

/** There is no edit route yet. Sending the creator to the blank create form
   would invite a duplicate event, so say so instead — as My events does. */
function editComingSoon() {
    showMessage("Editing an event is coming soon.", "info");
}

/** What the dialog says, and whether it makes the creator type the name. The
   name gate is for events someone holds a ticket to — and for events whose
   figures failed to load, because those could be either. */
function deleteCopy(row: EventRow) {
    const gate = {
        name: row.event.title.trim(),
        detail: "Deleting sends them no message. Tell them yourself before you delete.",
    };

    if (!row.stats) {
        return {
            body: "We could not check how many tickets this event has sold, so anyone holding one would lose it. Deleting also deletes every attendee record attached to the event. It cannot be undone.",
            warning: { ...gate, title: "Ticket holders unknown" },
        };
    }

    // Free events register attendees with no payment behind them, so ticketsSold
    // alone would call a full room empty.
    const holders = Math.max(row.stats.attendees, row.stats.ticketsSold);

    if (holders > 0) {
        return {
            body: `Deleting the event also deletes every attendee record attached to it — all ${holders} tickets, with their QR codes and check-in status. It cannot be undone.`,
            warning: {
                ...gate,
                title: `${holders} ${holders === 1 ? "person holds" : "people hold"} a ticket`,
            },
        };
    }

    return {
        body: "Nobody holds a ticket to this event yet, so no attendee records are affected. Deleting removes the event and everything you have filled in. It cannot be undone.",
    };
}

function askDelete(main: HTMLElement, eventId: string) {
    const row = rows.find((r) => r.event.id === eventId);
    if (!row) return;

    showDeleteModal({
        title: `Delete “${row.event.title}”?`,
        confirmLabel: "Yes, delete",
        ...deleteCopy(row),
        // The dialog closes only when this resolves, so a failed delete has to
        // reject: otherwise it would look as if the event had gone.
        onConfirm: async () => {
            try {
                const token = getToken();
                if (!token) throw new Error("Not signed in");

                await deleteEvent(token, eventId);
            } catch (error) {
                showMessage("That event could not be deleted. Try again.", "error");
                throw error;
            }

            rows = rows.filter((r) => r.event.id !== eventId);
            showOverview(main);
            showMessage("Event deleted.", "success");
        },
    });
}
