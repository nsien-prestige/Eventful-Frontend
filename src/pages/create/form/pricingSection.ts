/** Pricing: optional ticket tiers. Leave the section out for a free event. */

import type { ValidationError } from "../../../utils/validation";
import { field, focusFirstControl, readValue } from "./fields";

export interface PricingTicket {
    name: string;
    price: string;
    quantity: string;
}

let nextTicketId = 0;

export function renderPricingSection(): string {
    return `
        <section class="formcard" id="ce-pricing" aria-labelledby="ce-pricing-heading">
            <div class="formcard__head">
                <div class="stack" style="gap:var(--s1)">
                    <h2 class="t-h3" id="ce-pricing-heading">Pricing</h2>
                    <p class="t-sm c-second">Ticket tiers with their own price and quantity.</p>
                </div>
                <button class="link c-error" type="button" data-remove-section="pricing">Delete section</button>
            </div>

            <div class="stack" style="gap:var(--s4)" id="ce-tickets"></div>

            <button class="btn btn--outline" type="button" id="ce-add-ticket" style="margin-top:var(--s4)">+ Add ticket</button>
        </section>
    `;
}

export function setupPricingSection(section: HTMLElement, onChange: () => void): void {
    const list = section.querySelector<HTMLElement>("#ce-tickets")!;

    section.querySelector("#ce-add-ticket")!.addEventListener("click", () => {
        const card = buildTicket(list, onChange);
        list.appendChild(card);
        focusFirstControl(card);
        onChange();
    });

    list.appendChild(buildTicket(list, onChange));
}

function buildTicket(list: HTMLElement, onChange: () => void): HTMLElement {
    const id = nextTicketId++;
    const card = document.createElement("div");
    card.className = "ce-ticket";
    card.dataset.ticket = String(id);

    card.innerHTML = `
        <div class="row between center" style="gap:var(--s4)">
            <div class="row" style="gap:var(--s2)" role="group" aria-label="Price type">
                <button class="chip chip--active" type="button" data-price-type="free" aria-pressed="true">Free</button>
                <button class="chip" type="button" data-price-type="priced" aria-pressed="false">Priced</button>
            </div>
            <button class="link c-error" type="button" data-remove-ticket>Remove ticket</button>
        </div>

        <div class="row ce-row" style="gap:var(--s5);align-items:flex-start;margin-top:var(--s4)">
            ${field({
                id: `ticket-${id}-name`,
                label: "Ticket name",
                required: true,
                modifier: "grow",
                control: `<input id="ticket-${id}-name" class="ce-ticket__name" type="text" autocomplete="off" placeholder="e.g. General admission">`,
            })}
            ${field({
                id: `ticket-${id}-price`,
                label: "Price",
                required: true,
                modifier: "ce-ticket__price-field",
                control: `<span class="t-body c-muted">₦</span><input id="ticket-${id}-price" class="ce-ticket__price" type="number" min="0" step="0.01" placeholder="0.00">`,
            })}
            ${field({
                id: `ticket-${id}-qty`,
                label: "Quantity",
                required: true,
                modifier: "ce-ticket__qty-field",
                control: `<input id="ticket-${id}-qty" class="ce-ticket__qty" type="number" min="1" placeholder="100">`,
            })}
        </div>
    `;

    const free = card.querySelector<HTMLButtonElement>('[data-price-type="free"]')!;
    const priced = card.querySelector<HTMLButtonElement>('[data-price-type="priced"]')!;
    const priceField = card.querySelector<HTMLElement>(".ce-ticket__price-field")!;
    const price = card.querySelector<HTMLInputElement>(".ce-ticket__price")!;

    const setPriceType = (isFree: boolean): void => {
        free.classList.toggle("chip--active", isFree);
        priced.classList.toggle("chip--active", !isFree);
        free.setAttribute("aria-pressed", String(isFree));
        priced.setAttribute("aria-pressed", String(!isFree));

        priceField.hidden = isFree;
        price.value = isFree ? "0" : "";
        if (!isFree) price.focus();

        onChange();
    };

    free.addEventListener("click", () => setPriceType(true));
    priced.addEventListener("click", () => setPriceType(false));

    card.querySelector("[data-remove-ticket]")!.addEventListener("click", () => {
        // The button about to vanish has the keyboard; hand it on before it goes.
        const next = (card.nextElementSibling ?? card.previousElementSibling) as HTMLElement | null;
        card.remove();

        if (!list.querySelector(".ce-ticket")) list.appendChild(buildTicket(list, onChange));
        focusFirstControl(next ?? list.querySelector<HTMLElement>(".ce-ticket"));
        onChange();
    });

    card.addEventListener("input", onChange);

    // A new ticket starts free, with the price field put away and set to zero.
    priceField.hidden = true;
    price.value = "0";

    return card;
}

function isFree(card: HTMLElement): boolean {
    return card.querySelector('[data-price-type="free"]')!.classList.contains("chip--active");
}

/**
 * Every ticket card that has something in it. A new row starts free with its
 * price set to "0", so that counts as empty rather than as a price.
 */
function filledTickets(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>(".ce-ticket")).filter((card) => {
        const price = readValue(card, ".ce-ticket__price");
        return (
            readValue(card, ".ce-ticket__name") !== "" ||
            readValue(card, ".ce-ticket__qty") !== "" ||
            (price !== "" && price !== "0")
        );
    });
}

/** A ticket someone started filling in has to be sellable; a blank row is dropped. */
export function validatePricing(): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const card of filledTickets()) {
        const id = card.dataset.ticket;
        const quantity = Number(readValue(card, ".ce-ticket__qty"));
        const price = Number(readValue(card, ".ce-ticket__price"));

        if (readValue(card, ".ce-ticket__name") === "") {
            errors.push({ field: `ticket-${id}-name`, message: "Name this ticket, or remove it." });
        }

        if (!Number.isFinite(quantity) || quantity < 1) {
            errors.push({ field: `ticket-${id}-qty`, message: "Put at least one ticket on sale." });
        }

        if (!isFree(card) && (!Number.isFinite(price) || price <= 0)) {
            errors.push({ field: `ticket-${id}-price`, message: "Set a price, or mark this ticket free." });
        }
    }

    return errors;
}

export function getPricingData(): PricingTicket[] {
    return filledTickets().map((card) => ({
        name: readValue(card, ".ce-ticket__name"),
        price: readValue(card, ".ce-ticket__price"),
        quantity: readValue(card, ".ce-ticket__qty"),
    }));
}

export function ticketCount(): number {
    return document.querySelectorAll(".ce-ticket").length;
}
