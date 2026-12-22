import { deleteEvent } from "../../api/deleteEvent.api";
import { showDeleteModal } from "../../components/confirm-delete/confirmDelete";
import { showMessage } from "../../components/notify/notify";
import { navigate } from "../../router";
import { getToken } from "../../utils/auth";
import {
    type MyEvent, type SortKey, type Tab,
    holdersOf, loadMyEvents, selectEvents,
} from "./events-data";
import { renderGrid, renderTable } from "./events-table";
import { RowMenu } from "./row-menu";
import { renderEmpty, renderLoadError, renderNoResults, renderSkeleton } from "./states";
import { type ToolbarState, renderControls, renderHeader, renderStats, renderTabs } from "./toolbar";
import "./my-events.css";

const SEARCH_DEBOUNCE_MS = 200;

export async function renderMyEvents() {
    const storedToken = getToken();
    if (!storedToken) {
        navigate("/login");
        return;
    }
    const token: string = storedToken;

    let searchTimer: ReturnType<typeof setTimeout>;
    const state: ToolbarState = { tab: "all", sort: "date-desc", search: "", view: "list" };
    let events: MyEvent[] = [];

    const app = document.getElementById("app")!;
    app.innerHTML = `
        <div class="page myev">
            <section class="shell myev-shell">
                ${renderHeader()}
                <div class="rule rule--heavy"></div>
                <div id="myev-stats">${renderStats(null)}</div>
                <div class="rule"></div>
                ${renderControls(state)}
                <div id="myev-tabs"></div>
                <div id="myev-body">${renderSkeleton()}</div>
            </section>
        </div>`;

    const root = app.querySelector<HTMLElement>(".myev")!;
    const statsRoot = root.querySelector<HTMLElement>("#myev-stats")!;
    const tabsRoot = root.querySelector<HTMLElement>("#myev-tabs")!;
    const bodyRoot = root.querySelector<HTMLElement>("#myev-body")!;
    const controlsRoot = root.querySelector<HTMLElement>("#myev-controls")!;
    const menu = new RowMenu(root);

    function paint() {
        menu.dismiss();
        statsRoot.innerHTML = renderStats(events);
        tabsRoot.innerHTML = events.length ? renderTabs(events, state.tab) : "";

        // With nothing to filter, the approved empty screen drops the toolbar.
        controlsRoot.hidden = events.length === 0;

        if (!events.length) {
            bodyRoot.innerHTML = renderEmpty();
            return;
        }

        const shown = selectEvents(events, state.tab, state.search, state.sort);
        bodyRoot.innerHTML = shown.length
            ? (state.view === "list" ? renderTable(shown) : renderGrid(shown))
            : renderNoResults(events.length, state.tab, state.search);
    }

    function clearFilters() {
        clearTimeout(searchTimer);
        state.tab = "all";
        state.search = "";
        root.querySelector<HTMLInputElement>("#myev-q")!.value = "";
        paint();
    }

    /** The name gate guards anyone who may hold a ticket: a known holder, or a
        count that never loaded. Only a confirmed zero skips it. */
    function confirmDelete(event: MyEvent) {
        const holders = holdersOf(event);
        const unknown = holders === null;
        const tickets = holders === 1 ? "1 ticket" : `${holders} tickets`;

        let body: string;
        let warning: { name: string; title: string; detail: string } | undefined;
        if (unknown) {
            body = "Deleting the event removes it and everything attached to it, including any attendee records. It cannot be undone.";
            warning = {
                name: event.title.trim(),
                title: "We couldn’t check who holds a ticket",
                detail: "The sales figures didn’t load, so this event may have attendees you would be deleting.",
            };
        } else if (holders > 0) {
            body = `Deleting the event also deletes every attendee record attached to it — all ${tickets}, with their QR codes and check-in status. It cannot be undone.`;
            warning = {
                name: event.title.trim(),
                title: `${holders} ${holders === 1 ? "person holds" : "people hold"} a ticket`,
                detail: "Deleting sends them no message. Tell them yourself before you delete.",
            };
        } else {
            body = "Deleting the event removes it and everything attached to it. Nobody holds a ticket yet. It cannot be undone.";
        }

        showDeleteModal({
            title: `Delete “${event.title}”?`,
            body,
            warning,
            onConfirm: async () => {
                try {
                    await deleteEvent(token, event.id);
                } catch (error) {
                    // The dialog stays open to retry; it expects the caller to report why.
                    showMessage("We couldn’t delete that event. Try again.", "error");
                    throw error;
                }
                events = events.filter(other => other.id !== event.id);
                paint();
                // The row that opened the dialog is gone, so focus returns to the heading.
                root.querySelector<HTMLElement>("h1")?.focus();
                showMessage(`“${event.title}” deleted.`, "success");
            },
        });
    }

    function shareEvent(event: MyEvent) {
        const url = `${window.location.origin}/event/${event.publicId}`;
        if (navigator.share) {
            navigator.share({ title: event.title, url }).catch(() => {});
            return;
        }
        Promise.resolve()
            .then(() => navigator.clipboard.writeText(url))
            .then(() => showMessage("Event link copied.", "success"))
            .catch(() => showMessage("We couldn’t copy the link.", "error"));
    }

    async function load() {
        statsRoot.innerHTML = renderStats(null);
        bodyRoot.innerHTML = renderSkeleton();
        try {
            events = await loadMyEvents(token);
            paint();
        } catch {
            events = [];
            statsRoot.innerHTML = renderStats([]);
            tabsRoot.innerHTML = "";
            controlsRoot.hidden = true;
            bodyRoot.innerHTML = renderLoadError();
        }
    }

    function eventFrom(target: HTMLElement): MyEvent | undefined {
        const id = (target.closest<HTMLElement>("[data-id]") ?? menu.openRow)?.dataset.id;
        return events.find(event => event.id === id);
    }

    root.addEventListener("click", clicked => {
        const target = clicked.target as HTMLElement;

        const tab = target.closest<HTMLElement>("[data-tab]");
        if (tab) {
            state.tab = tab.dataset.tab as Tab;
            paint();
            // The strip was re-rendered, so focus follows the tab to its new element.
            root.querySelector<HTMLElement>(`[data-tab="${state.tab}"]`)?.focus();
            return;
        }

        const view = target.closest<HTMLElement>("[data-view]");
        if (view) {
            state.view = view.dataset.view as ToolbarState["view"];
            root.querySelectorAll<HTMLElement>("[data-view]").forEach(button => {
                const active = button === view;
                button.classList.toggle("control--active", active);
                button.setAttribute("aria-pressed", String(active));
            });
            paint();
            return;
        }

        const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
        if (!action) {
            menu.dismiss();
            return;
        }

        const event = eventFrom(target);
        if (action === "menu" && event) {
            menu.open(target.closest<HTMLElement>("[data-action]")!, event);
            return;
        }

        if (menu.isOpen) menu.close();

        switch (action) {
            case "edit":
                showMessage("Editing an event is coming soon.", "info");
                break;
            case "share":
                if (event) shareEvent(event);
                break;
            case "delete":
                if (event) confirmDelete(event);
                break;
            case "clear":
                clearFilters();
                break;
            case "retry":
                void load();
                break;
        }
    });

    root.querySelector<HTMLInputElement>("#myev-q")!.addEventListener("input", search => {
        clearTimeout(searchTimer);
        const value = (search.target as HTMLInputElement).value;
        searchTimer = setTimeout(() => {
            state.search = value;
            paint();
        }, SEARCH_DEBOUNCE_MS);
    });

    root.querySelector<HTMLSelectElement>("#myev-sort")!.addEventListener("change", sort => {
        state.sort = (sort.target as HTMLSelectElement).value as SortKey;
        paint();
    });

    await load();
}
