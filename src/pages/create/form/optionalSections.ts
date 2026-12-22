/** The "add more sections" card: agenda and pricing, added and removed on demand. */

import { focusFirstControl } from "./fields";
import { renderAgendaSection, setupAgendaSection } from "./agendaSection";
import { renderPricingSection, setupPricingSection } from "./pricingSection";

type SectionName = "agenda" | "pricing";

const SECTIONS: ReadonlyArray<{ name: SectionName; title: string; blurb: string }> = [
    {
        name: "agenda",
        title: "Agenda",
        blurb: "A running order of the night, with times, hosts and short descriptions.",
    },
    {
        name: "pricing",
        title: "Pricing",
        blurb: "Ticket tiers with their own price and quantity. Leave it out for a free event.",
    },
];

export function renderOptionalSections(): string {
    return `
        <div id="ce-optional"></div>

        <section class="formcard" id="ce-add-sections" aria-labelledby="ce-add-heading">
            <div class="formcard__head">
                <h2 class="t-h3" id="ce-add-heading">Add more sections to your event page</h2>
                <span class="t-table c-muted">Optional</span>
            </div>
            ${SECTIONS.map(
                ({ name, title, blurb }) => `
                <div class="row between center ce-addrow" style="gap:var(--s6)" data-add-row="${name}">
                    <div class="stack" style="gap:var(--s1)">
                        <h3 class="t-h4">${title}</h3>
                        <p class="t-sm c-second">${blurb}</p>
                    </div>
                    <button class="btn btn--outline" type="button" data-add-section="${name}" style="flex:none">Add</button>
                </div>`,
            ).join("")}
        </section>
    `;
}

export function setupOptionalSections(onChange: () => void): void {
    const host = document.getElementById("ce-optional")!;
    const card = document.getElementById("ce-add-sections")!;

    card.addEventListener("click", (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>("[data-add-section]");
        if (button) add(button.dataset.addSection as SectionName);
    });

    function add(name: SectionName): void {
        if (document.getElementById(`ce-${name}`)) return;

        host.insertAdjacentHTML("beforeend", name === "agenda" ? renderAgendaSection() : renderPricingSection());
        const section = document.getElementById(`ce-${name}`)!;

        if (name === "agenda") setupAgendaSection(section, onChange);
        else setupPricingSection(section, onChange);

        section.querySelector("[data-remove-section]")!.addEventListener("click", () => {
            section.remove();
            setRowShown(name, true);
            onChange();
            card.querySelector<HTMLElement>(`[data-add-section="${name}"]`)?.focus();
        });

        setRowShown(name, false);
        onChange();

        // The Add button that was clicked is gone now, so move on to the row
        // it created rather than dropping the keyboard at the top of the page.
        focusFirstControl(section.querySelector(".ce-slot, .ce-ticket"));
    }

    function setRowShown(name: SectionName, shown: boolean): void {
        card.querySelector<HTMLElement>(`[data-add-row="${name}"]`)!.hidden = !shown;
        // With both sections added the card has nothing left to offer.
        card.hidden = SECTIONS.every(({ name: n }) => document.getElementById(`ce-${n}`) !== null);
    }
}
