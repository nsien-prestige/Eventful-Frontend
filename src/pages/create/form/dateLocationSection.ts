/** Date & location: when the event runs and where people go. */

import { CALENDAR_ICON, CLOCK_ICON, SEARCH_ICON, field } from "./fields";
import { attachTimePicker, getTimeValue } from "./timePicker";

type LocationMode = "in-person" | "online" | "tbd";

const MODES: ReadonlyArray<{ mode: LocationMode; label: string }> = [
    { mode: "in-person", label: "In person" },
    { mode: "online", label: "Online" },
    { mode: "tbd", label: "To be decided" },
];

export function renderDateLocationSection(): string {
    return `
        <section class="formcard" id="ce-date-section" aria-labelledby="ce-date-heading">
            <div class="formcard__head">
                <h2 class="t-h3" id="ce-date-heading">Date &amp; location</h2>
                <span class="t-table c-muted" id="ce-date-meta">0 of 2 required</span>
                <span class="badge badge--cancelled" id="ce-date-badge" hidden></span>
            </div>

            <div class="stack" style="gap:var(--s6)">
                <div class="stack" style="gap:var(--s2)">
                    <span class="field__label" id="ce-mode-label">Location type</span>
                    <div class="row" style="gap:var(--s2)" role="group" aria-labelledby="ce-mode-label">
                        ${MODES.map(
                            ({ mode, label }, i) => `
                            <button class="chip${i === 0 ? " chip--active" : ""}" type="button"
                                    data-mode="${mode}" aria-pressed="${i === 0}">${label}</button>`,
                        ).join("")}
                    </div>
                </div>

                <div class="row ce-row" style="gap:var(--s6);align-items:flex-start">
                    ${field({
                        id: "eventDate",
                        label: "Event date",
                        required: true,
                        modifier: "grow",
                        control: `<input id="eventDate" type="text" autocomplete="off" placeholder="Sat, 19 Dec 2026">${CALENDAR_ICON}`,
                    })}
                    ${field({
                        id: "startTime",
                        label: "Start time",
                        modifier: "grow",
                        control: `<input id="startTime" type="text" placeholder="8:00 PM">${CLOCK_ICON}`,
                    })}
                    ${field({
                        id: "endTime",
                        label: "End time",
                        modifier: "grow",
                        help: "Times run in 15-minute steps, and both must fall on the event date.",
                        control: `<input id="endTime" type="text" placeholder="1:00 AM">${CLOCK_ICON}`,
                    })}
                </div>

                <div id="ce-venue-block">
                    ${field({
                        id: "locationSearch",
                        label: "Event location",
                        required: true,
                        control: `<input id="locationSearch" type="text" autocomplete="off" placeholder="Search for a venue or address">${SEARCH_ICON}`,
                    })}
                </div>

                <div id="ce-online-block" hidden>
                    ${field({
                        id: "onlineUrl",
                        label: "Online event URL",
                        required: true,
                        help: "The joining link attendees get once they have a ticket.",
                        control: `<input id="onlineUrl" type="url" autocomplete="off" placeholder="https://zoom.us/j/…">`,
                    })}
                </div>

                <div id="ce-tbd-block" hidden>
                    <div class="alert alert--info">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                        <p class="t-sm c-second">You can publish without a venue. Attendees are notified as soon as you confirm one.</p>
                    </div>
                </div>
            </div>
        </section>
    `;
}

export function setupDateLocationSection(onChange: () => void): void {
    const section = document.getElementById("ce-date-section")!;
    const chips = section.querySelectorAll<HTMLButtonElement>("[data-mode]");
    const blocks: Record<LocationMode, HTMLElement> = {
        "in-person": document.getElementById("ce-venue-block")!,
        online: document.getElementById("ce-online-block")!,
        tbd: document.getElementById("ce-tbd-block")!,
    };

    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            const mode = chip.dataset.mode as LocationMode;
            if (mode === getLocationMode()) return;

            chips.forEach((other) => {
                const on = other === chip;
                other.classList.toggle("chip--active", on);
                other.setAttribute("aria-pressed", String(on));
            });

            for (const [key, block] of Object.entries(blocks)) {
                block.hidden = key !== mode;
            }

            onChange();
        });
    });

    attachTimePicker(document.getElementById("startTime") as HTMLInputElement, onChange);
    attachTimePicker(document.getElementById("endTime") as HTMLInputElement, onChange);

    for (const id of ["eventDate", "locationSearch", "onlineUrl"]) {
        document.getElementById(id)?.addEventListener("input", onChange);
    }
}

/**
 * flatpickr hides the input it was built on and shows a formatted one beside
 * it, so point the label and the change handler at that visible input.
 */
export function adoptDatePicker(): void {
    const original = document.getElementById("eventDate") as HTMLInputElement | null;
    const shown = original?.nextElementSibling;
    if (!shown || shown.tagName !== "INPUT") return;

    const label = document.querySelector("[data-field='eventDate'] label");
    label?.setAttribute("id", "ce-date-label");
    label?.removeAttribute("for");

    shown.setAttribute("aria-labelledby", "ce-date-label");
}

function getLocationMode(): LocationMode {
    const active = document.querySelector<HTMLButtonElement>("#ce-date-section .chip--active[data-mode]");
    return (active?.dataset.mode as LocationMode) ?? "in-person";
}

/** The 24-hour value of one of the two time fields, or "" when it is empty. */
function timeOf(id: "startTime" | "endTime"): string {
    return getTimeValue(document.getElementById(id) as HTMLInputElement);
}

export function getDateData() {
    const mode = getLocationMode();
    // flatpickr keeps "YYYY-MM-DD" on the input it was built on.
    const date = inputValue("eventDate");
    const end = timeOf("endTime");

    return {
        // Both times are optional. With no start time the event is the whole
        // day, so it starts at midnight; with no end time there is no end at
        // all, and sending one would make the event look finished.
        date: toIso(date, timeOf("startTime") || "00:00"),
        endDate: end ? toIso(date, end) : undefined,

        locationType: mode,
        venueAddress: mode === "in-person" ? inputValue("locationSearch") : undefined,
        meetingLink: mode === "online" ? inputValue("onlineUrl") : undefined,

        latitude: undefined,
        longitude: undefined,
    };
}

function inputValue(id: string): string {
    return (document.getElementById(id) as HTMLInputElement | null)?.value.trim() ?? "";
}

/**
 * Combines the picked day with a "HH:mm" time into an ISO timestamp.
 * The parts are read one by one so the day is local, not UTC — `new Date("2026-12-19")`
 * is midnight UTC, which lands on the day before in western timezones.
 */
function toIso(day: string, time: string): string {
    const [year, month, date] = day.split("-").map(Number);
    if (!year || !month || !date || !time) return "";

    const [hours, minutes] = time.split(":").map(Number);
    const at = new Date(year, month - 1, date, hours, minutes, 0, 0);

    return Number.isNaN(at.getTime()) ? "" : at.toISOString();
}

/**
 * The moment the past-date rule should judge the event by.
 *
 * The payload's `date` is midnight when no start time was given, and midnight
 * today is already past — which would block an event being set up for this
 * evening. So without a start time, judge by when the event could still be
 * running: its end time if there is one, otherwise the end of the day.
 */
export function startForPastCheck(): string {
    const day = inputValue("eventDate");
    const start = timeOf("startTime");

    if (start) return toIso(day, start);
    return toIso(day, timeOf("endTime") || "23:59");
}

/** How many of this section's required fields are filled, and how many there are. */
export function dateProgress(): { done: number; total: number } {
    const mode = getLocationMode();
    const filled = [inputValue("eventDate") !== ""];

    if (mode === "in-person") filled.push(inputValue("locationSearch") !== "");
    if (mode === "online") filled.push(inputValue("onlineUrl") !== "");

    return { done: filled.filter(Boolean).length, total: filled.length };
}
