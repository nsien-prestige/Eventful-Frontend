/** Turns validateEventForm's result into the summary and the field marks. */

import type { ValidationError } from "../../../utils/validation";
import { escapeHtml } from "../../../utils/escapeHtml";
import { clearFieldErrors, focusField, markFieldError } from "./fields";

interface Target {
    /** The id of the field on this page. */
    field: string;
    /** How the summary names it. */
    label: string;
    /** The card whose "N to fix" badge counts it, for the two fixed cards. */
    card?: "basic" | "date";
}

/** Which field on this page each value validateEventForm checks belongs to. */
const FIELDS: Record<string, { field: string; label: string; card: "basic" | "date" }> = {
    title: { field: "title", label: "Event title", card: "basic" },
    organizer: { field: "organizer", label: "Organizer", card: "basic" },
    category: { field: "category", label: "Category", card: "basic" },
    summary: { field: "summary", label: "Summary", card: "basic" },
    date: { field: "eventDate", label: "Event date", card: "date" },
    endDate: { field: "endTime", label: "End time", card: "date" },
    venueAddress: { field: "locationSearch", label: "Event location", card: "date" },
    meetingLink: { field: "onlineUrl", label: "Online event URL", card: "date" },
};

export function clearErrors(): void {
    const summary = document.getElementById("ce-summary")!;
    summary.hidden = true;
    summary.innerHTML = "";

    clearFieldErrors(document);
    for (const card of ["basic", "date"]) {
        document.getElementById(`ce-${card}-badge`)!.hidden = true;
        document.getElementById(`ce-${card}-meta`)!.hidden = false;
    }
}

/**
 * Where an error belongs. Agenda and ticket rows are built as the organizer
 * adds them, so their errors arrive carrying their own field id and are named
 * from the field's own label and the row's position.
 */
function targetFor(error: ValidationError): Target | null {
    const known = FIELDS[error.field];
    if (known) return known;

    const wrapper = document.querySelector(`[data-field="${error.field}"]`);
    if (!wrapper) return null;

    return { field: error.field, label: rowLabel(wrapper) };
}

function rowLabel(wrapper: Element): string {
    const name = wrapper.querySelector("label")?.textContent?.replace("*", "").trim() ?? "Field";
    const row = wrapper.closest(".ce-slot, .ce-ticket");
    if (!row) return name;

    const siblings = Array.from(document.querySelectorAll(row.className.includes("ce-slot") ? ".ce-slot" : ".ce-ticket"));
    const noun = row.classList.contains("ce-slot") ? "Slot" : "Ticket";

    return `${noun} ${siblings.indexOf(row) + 1} — ${name}`;
}

/** Marks every invalid field, lists them above the form, and focuses the first. */
export function showErrors(errors: readonly ValidationError[]): void {
    clearErrors();

    const shown: Array<{ error: ValidationError; target: Target }> = [];

    for (const error of errors) {
        const target = targetFor(error);
        if (target && markFieldError(target.field, error.message)) shown.push({ error, target });
    }

    if (shown.length === 0) return;

    // Listed in the order they appear on the page, which is also the order to
    // work through them. Read from the DOM, so new rows need no bookkeeping.
    shown.sort((a, b) => {
        const first = document.querySelector(`[data-field="${a.target.field}"]`)!;
        const second = document.querySelector(`[data-field="${b.target.field}"]`)!;
        return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    renderSummary(shown.map(({ target }) => target));
    countPerCard(shown.map(({ target }) => target));
    focusField(shown[0].target.field);
}

function renderSummary(targets: readonly Target[]): void {
    const summary = document.getElementById("ce-summary")!;

    summary.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2"/><path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <div class="stack" style="gap:6px">
            <p class="t-h4">This event can’t be created yet</p>
            <p class="t-sm c-second">${sentence(targets.length)} Each one is marked below with what to do.</p>
            <ul class="stack ce-summary__list" style="gap:4px;margin-top:4px">
                ${targets
                    .map(
                        (target) =>
                            `<li class="t-sm"><button class="ce-jump" type="button" data-jump="${target.field}">${escapeHtml(target.label)}</button></li>`,
                    )
                    .join("")}
            </ul>
        </div>
    `;

    summary.hidden = false;

    // Assigned, not added: showErrors runs again on every failed submit.
    summary.onclick = (event) => {
        const jump = (event.target as HTMLElement).closest<HTMLElement>("[data-jump]");
        if (jump) focusField(jump.dataset.jump!);
    };
}

function sentence(count: number): string {
    return count === 1
        ? "One required field is empty or invalid."
        : `${count} required fields are empty or invalid.`;
}

function countPerCard(targets: readonly Target[]): void {
    for (const card of ["basic", "date"] as const) {
        const count = targets.filter((target) => target.card === card).length;
        const badge = document.getElementById(`ce-${card}-badge`)!;

        badge.hidden = count === 0;
        badge.textContent = `✕ ${count} to fix`;
        document.getElementById(`ce-${card}-meta`)!.hidden = count > 0;
    }
}
