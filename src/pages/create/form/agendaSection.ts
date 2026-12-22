/** Agenda: an optional running order, one slot at a time. */

import type { ValidationError } from "../../../utils/validation";
import { field, focusFirstControl, readValue } from "./fields";
import { attachTimePicker, getTimeValue } from "./timePicker";

export interface AgendaSlot {
    title: string;
    startTime: string;
    endTime: string;
    host: string;
    description: string;
}

let nextSlotId = 0;

export function renderAgendaSection(): string {
    return `
        <section class="formcard" id="ce-agenda" aria-labelledby="ce-agenda-heading">
            <div class="formcard__head">
                <div class="stack" style="gap:var(--s1)">
                    <h2 class="t-h3" id="ce-agenda-heading">Agenda</h2>
                    <p class="t-sm c-second">Set up the running order. Each slot shows on your event page.</p>
                </div>
                <button class="link c-error" type="button" data-remove-section="agenda">Delete section</button>
            </div>

            <div class="stack" style="gap:var(--s3)" id="ce-slots"></div>

            <button class="btn btn--outline" type="button" id="ce-add-slot" style="margin-top:var(--s4)">+ Add slot</button>
        </section>
    `;
}

export function setupAgendaSection(section: HTMLElement, onChange: () => void): void {
    const list = section.querySelector<HTMLElement>("#ce-slots")!;

    section.querySelector("#ce-add-slot")!.addEventListener("click", () => {
        collapseFinishedSlots(list);
        const card = buildSlot(list, onChange);
        list.appendChild(card);
        focusFirstControl(card);
        onChange();
    });

    list.appendChild(buildSlot(list, onChange));
}

function buildSlot(list: HTMLElement, onChange: () => void): HTMLElement {
    const id = nextSlotId++;
    const card = document.createElement("div");
    card.className = "ce-slot";
    card.dataset.slot = String(id);

    card.innerHTML = `
        <div class="ce-slot__preview" hidden>
            <div class="stack" style="gap:var(--s1)">
                <p class="t-table c-muted" data-preview="time"></p>
                <h3 class="t-h4" data-preview="title"></h3>
                <p class="t-sm c-second" data-preview="description"></p>
            </div>
            <button class="btn btn--quiet ce-slot__edit" type="button"
                    aria-expanded="false" aria-controls="slot-${id}-form">Edit</button>
        </div>

        <div class="ce-slot__form stack" style="gap:var(--s5)" id="slot-${id}-form">
            <div class="row between center" style="gap:var(--s4)">
                <span class="t-table c-muted ce-slot__num"></span>
                <button class="link c-error" type="button" data-remove-slot>Remove slot</button>
            </div>

            ${field({
                id: `slot-${id}-title`,
                label: "Title",
                required: true,
                control: `<input id="slot-${id}-title" class="ce-slot__title" type="text" autocomplete="off" placeholder="e.g. Doors open">`,
            })}

            <div class="row ce-row" style="gap:var(--s6);align-items:flex-start">
                ${field({
                    id: `slot-${id}-start`,
                    label: "Start time",
                    modifier: "grow",
                    control: `<input id="slot-${id}-start" class="ce-slot__start" type="text" placeholder="8:00 PM">`,
                })}
                ${field({
                    id: `slot-${id}-end`,
                    label: "End time",
                    modifier: "grow",
                    control: `<input id="slot-${id}-end" class="ce-slot__end" type="text" placeholder="8:30 PM">`,
                })}
                ${field({
                    id: `slot-${id}-host`,
                    label: "Host",
                    modifier: "grow",
                    control: `<input id="slot-${id}-host" class="ce-slot__host" type="text" autocomplete="off" placeholder="Who runs this slot?">`,
                })}
            </div>

            ${field({
                id: `slot-${id}-desc`,
                label: "Description",
                control: `<textarea id="slot-${id}-desc" class="ce-slot__desc textarea" rows="2" placeholder="What happens in this slot?"></textarea>`,
            })}
        </div>
    `;

    card.querySelector("[data-remove-slot]")!.addEventListener("click", () => {
        // The button about to vanish has the keyboard; hand it on before it goes.
        const next = (card.nextElementSibling ?? card.previousElementSibling) as HTMLElement | null;
        card.remove();

        if (!list.querySelector(".ce-slot")) list.appendChild(buildSlot(list, onChange));
        focusFirstControl(next ?? list.querySelector<HTMLElement>(".ce-slot"));
        onChange();
    });

    card.querySelector(".ce-slot__edit")!.addEventListener("click", () => {
        collapseFinishedSlots(list, card);
        setCollapsed(card, false);
        focusFirstControl(card);
    });

    attachTimePicker(card.querySelector<HTMLInputElement>(".ce-slot__start")!, onChange);
    attachTimePicker(card.querySelector<HTMLInputElement>(".ce-slot__end")!, onChange);
    card.addEventListener("input", onChange);

    return card;
}

/** A slot folds into its preview once it has the three things the preview shows. */
function isFinished(card: HTMLElement): boolean {
    return [".ce-slot__title", ".ce-slot__start", ".ce-slot__end"].every(
        (sel) => readValue(card, sel) !== "",
    );
}

function collapseFinishedSlots(list: HTMLElement, except?: HTMLElement): void {
    list.querySelectorAll<HTMLElement>(".ce-slot").forEach((card) => {
        if (card !== except && isFinished(card)) setCollapsed(card, true);
    });
}

function setCollapsed(card: HTMLElement, collapsed: boolean): void {
    const preview = card.querySelector<HTMLElement>(".ce-slot__preview")!;
    const form = card.querySelector<HTMLElement>(".ce-slot__form")!;

    if (collapsed) {
        const description = readValue(card, ".ce-slot__desc");
        text(preview, "time", `${readValue(card, ".ce-slot__start")} — ${readValue(card, ".ce-slot__end")}`);
        text(preview, "title", readValue(card, ".ce-slot__title"));
        text(preview, "description", description);
        preview.querySelector<HTMLElement>('[data-preview="description"]')!.hidden = description === "";
    }

    card.classList.toggle("ce-slot--collapsed", collapsed);
    preview.hidden = !collapsed;
    form.hidden = collapsed;
    card.querySelector(".ce-slot__edit")!.setAttribute("aria-expanded", String(!collapsed));
}

/** Writes with textContent, never innerHTML: these are the organizer's own words. */
function text(preview: HTMLElement, name: string, value: string): void {
    preview.querySelector<HTMLElement>(`[data-preview="${name}"]`)!.textContent = value;
}

/** Every slot card that has something in it. A section always holds one row. */
function filledSlots(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>(".ce-slot")).filter(
        (card) =>
            [".ce-slot__title", ".ce-slot__start", ".ce-slot__end", ".ce-slot__host", ".ce-slot__desc"].some(
                (sel) => readValue(card, sel) !== "",
            ),
    );
}

/** A slot someone started filling in needs a title; a blank row is just dropped. */
export function validateAgenda(): ValidationError[] {
    return filledSlots()
        .filter((card) => readValue(card, ".ce-slot__title") === "")
        .map((card) => ({
            field: `slot-${card.dataset.slot}-title`,
            message: "Give this slot a title, or remove it.",
        }));
}

export function getAgendaData(): AgendaSlot[] {
    return filledSlots().map((card) => ({
        title: readValue(card, ".ce-slot__title"),
        startTime: getTimeValue(card.querySelector<HTMLInputElement>(".ce-slot__start")!),
        endTime: getTimeValue(card.querySelector<HTMLInputElement>(".ce-slot__end")!),
        host: readValue(card, ".ce-slot__host"),
        description: readValue(card, ".ce-slot__desc"),
    }));
}

export function slotCount(): number {
    return document.querySelectorAll(".ce-slot").length;
}
