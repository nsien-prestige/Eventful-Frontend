import type { AgendaSlot, EventView } from "./event-model";
import { escapeHtml } from "../../utils/escapeHtml";

function renderSection(title: string, heavyRule: boolean, body: string): string {
    return `
    <section class="stack ed-section">
        <h2 class="t-h3">${title}</h2>
        <div class="rule${heavyRule ? " rule--heavy" : ""}"></div>
        ${body}
    </section>`;
}

function renderFacts(event: EventView): string {
    const facts: Array<{ label: string; valueHtml: string }> = [
        { label: "Date", valueHtml: escapeHtml(event.dateLabel) },
        { label: "Time", valueHtml: escapeHtml(event.timeLabel) },
        {
            label: event.isOnline ? "Format" : "Location",
            valueHtml: event.locationUrl
                ? `${escapeHtml(event.locationLabel)}<br>
                   <a class="link ed-fact__link" href="${escapeHtml(event.locationUrl)}" target="_blank" rel="noopener">
                       ${event.isOnline ? "Join link" : "Get directions"} \u2192</a>`
                : escapeHtml(event.locationLabel),
        },
        { label: "Type", valueHtml: escapeHtml(event.typeLabel) },
        { label: "Price", valueHtml: escapeHtml(event.priceLabel) },
    ];

    if (event.capacity > 0) {
        facts.push({ label: "Capacity", valueHtml: `${event.capacity.toLocaleString("en-NG")} spots` });
    }

    const cells = facts.map((fact) => `
        <div class="ed-fact">
            <dt class="t-table c-muted">${fact.label}</dt>
            <dd class="t-body">${fact.valueHtml}</dd>
        </div>`).join("");

    const meter = event.capacity > 0
        ? `<div class="meter ed-meter">
               <div class="meter__legend">
                   <span>${event.sold.toLocaleString("en-NG")} of ${event.capacity.toLocaleString("en-NG")} spots filled</span>
                   <span class="c-second">${Math.max(0, event.capacity - event.sold).toLocaleString("en-NG")} left</span>
               </div>
               <div class="meter__track"><div class="meter__fill" style="width:${event.filledPercent}%"></div></div>
           </div>`
        : "";

    return `<dl class="ed-facts">${cells}</dl>${meter}`;
}

function renderSlot(slot: AgendaSlot): string {
    return `
    <div class="row ed-slot">
        <span class="t-meta c-muted ed-slot__time">${escapeHtml(slot.time)}</span>
        <div class="stack ed-slot__body">
            <h3 class="t-h4">${escapeHtml(slot.title)}</h3>
            ${slot.description ? `<p class="t-sm c-second">${escapeHtml(slot.description)}</p>` : ""}
            ${slot.host ? `<p class="t-sm c-second">Hosted by ${escapeHtml(slot.host)}</p>` : ""}
        </div>
    </div>`;
}

function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? "")
        .join("");
}

export function renderContent(event: EventView): string {
    const about = event.paragraphs.length > 0
        ? renderSection(
            "About this event",
            false,
            event.paragraphs.map((text) => `<p class="t-body c-second">${escapeHtml(text)}</p>`).join(""),
        )
        : "";

    const schedule = event.agenda.length > 0
        ? renderSection("Schedule", true, event.agenda.map(renderSlot).join(""))
        : "";

    const organizer = event.organizer
        ? renderSection("Organizer", false, `
            <div class="row center ed-organizer">
                <span class="avatar ed-organizer__avatar">${escapeHtml(initials(event.organizer))}</span>
                <div class="stack ed-organizer__name">
                    <span class="t-h4">${escapeHtml(event.organizer)}</span>
                    <span class="t-sm c-muted">Event organizer</span>
                </div>
            </div>`)
        : "";

    return `
    <div class="grow stack ed-content">
        ${about}
        ${renderSection("Event details", true, renderFacts(event))}
        ${schedule}
        ${organizer}
    </div>`;
}
