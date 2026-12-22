/** The rail beside the form: what is filled in, and what is still required. */

import { getTitleData } from "./basicInfoSection";
import { dateProgress } from "./dateLocationSection";
import { hasImage } from "./imageSection";
import { slotCount } from "./agendaSection";
import { ticketCount } from "./pricingSection";

export function renderProgressRail(): string {
    const row = (key: string, label: string): string => `
        <div class="row between center ce-railrow" style="gap:var(--s3)">
            <span class="t-body">${label}</span>
            <span class="t-sm c-muted" data-rail="${key}"></span>
        </div>`;

    return `
        <aside class="panel ce-rail" aria-label="Progress">
            <h2 class="t-table c-muted">Progress</h2>
            <div class="stack" style="gap:0;margin-top:14px">
                ${row("image", "Event image")}
                ${row("basic", "Basic info")}
                ${row("date", "Date &amp; location")}
                ${row("agenda", "Agenda")}
                ${row("pricing", "Pricing")}
            </div>
            <div class="meter" style="margin-top:var(--s4)">
                <div class="meter__legend">
                    <span>Required fields</span>
                    <span class="c-second" data-rail="total"></span>
                </div>
                <div class="meter__track"><div class="meter__fill" data-rail="fill" style="width:0%"></div></div>
            </div>
        </aside>
    `;
}

/** Recomputes the rail and the per-card counts. Safe to call on every keystroke. */
export function updateProgress(): void {
    const basic = basicProgress();
    const date = dateProgress();
    const agenda = document.getElementById("ce-agenda") !== null;
    const pricing = document.getElementById("ce-pricing") !== null;

    const basicLabel = `${basic.done} of ${basic.total} required`;
    const dateLabel = `${date.done} of ${date.total} required`;

    row("image", hasImage() ? "Added" : "Optional");
    row("basic", basicLabel);
    row("date", dateLabel);
    row("agenda", agenda ? countLabel(slotCount(), "slot") : "Not added", !agenda);
    row("pricing", pricing ? countLabel(ticketCount(), "ticket") : "Not added", !pricing);

    // The same counts head the two cards they belong to.
    setText("ce-basic-meta", basicLabel);
    setText("ce-date-meta", dateLabel);

    const done = basic.done + date.done;
    const total = basic.total + date.total;

    row("total", `${done} of ${total}`);
    const fill = document.querySelector<HTMLElement>('[data-rail="fill"]');
    if (fill) fill.style.width = `${Math.round((done / total) * 100)}%`;
}

/** Basic info's required fields, as validateEventForm checks them. */
function basicProgress(): { done: number; total: number } {
    const data = getTitleData();
    const required = [data.title, data.organizer, data.category, data.summary];
    return { done: required.filter(Boolean).length, total: required.length };
}

function countLabel(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function row(key: string, text: string, muted = false): void {
    const el = document.querySelector<HTMLElement>(`[data-rail="${key}"]`);
    if (!el) return;

    el.textContent = text;
    el.closest(".ce-railrow")?.classList.toggle("ce-railrow--off", muted);
}

function setText(id: string, text: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}
