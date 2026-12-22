import type { EventView, TicketTier } from "./event-model";
import { escapeHtml } from "../../utils/escapeHtml";
import { formatNaira } from "./format";
import { bellIcon, messageIcon, shareIcon } from "./icons";
import { PANEL_NAMES, type PanelName } from "./side-panels";

/** One ticket per order, until an order can hold more than one ticket. */
export type Order = {
    tierName: string;
    total: number;
};

function tierPriceLabel(tier: TicketTier): string {
    if (!tier.name) return "Unavailable";
    if (tier.isSoldOut) return "Sold out";
    return tier.price === 0 ? "Free" : formatNaira(tier.price);
}

/** A sold-out tier can't be bought, so selection starts on the first one
 *  that can. */
function defaultTierIndex(event: EventView): number {
    const index = event.tiers.findIndex((tier) => !tier.isSoldOut);
    return index < 0 ? 0 : index;
}

function renderTiers(event: EventView): string {
    if (!event.hasTierList) return "";

    const selected = defaultTierIndex(event);
    const rows = event.tiers.map((tier, index) => `
        <button class="row between center ed-tier${index === selected ? " ed-tier--on" : ""}" type="button"
            data-ed="tier" data-index="${index}" aria-pressed="${index === selected}"
            ${tier.isSoldOut ? "disabled" : ""}>
            <span class="t-body">${escapeHtml(tier.name || "Unnamed tier")}</span>
            <span class="t-meta">${tierPriceLabel(tier)}</span>
        </button>`).join("");

    return `<div class="stack ed-tiers">${rows}</div>`;
}

function actionButton(name: PanelName, label: string, icon: string): string {
    return `<button class="btn btn--quiet ed-ticket__action" type="button"
        data-ed="panel" data-panel="${name}" aria-expanded="false">${icon}${label}</button>`;
}

function ctaLabel(event: EventView): string {
    switch (event.availability) {
        case "sold-out": return "Sold out";
        case "cancelled": return "Event cancelled";
        case "ended": return "Event ended";
        case "open": return event.isFree ? "Register for free" : "Secure tickets";
    }
}

export function renderTicketPanel(event: EventView): string {
    const closed = event.availability !== "open";

    return `
    <div class="panel ed-ticket">
        <div class="row between ed-ticket__price">
            <!-- priceLabel, not the bare minimum: on a multi-tier event the
                 header has to read "From ..." to match what the rows show. -->
            <span class="t-h2 ed-ticket__amount">${escapeHtml(event.priceLabel)}</span>
            ${event.isFree ? "" : `<span class="t-sm c-muted">/ ticket</span>`}
        </div>

        ${renderTiers(event)}

        <button class="btn btn--lg btn--block ed-ticket__cta" type="button" data-ed="book" ${closed ? "disabled" : ""}>
            ${ctaLabel(event)}
        </button>

        <div class="row ed-ticket__actions">
            ${actionButton("reminder", "Reminder", bellIcon())}
            ${actionButton("notify", "Notify", messageIcon())}
            ${actionButton("share", "Share", shareIcon())}
        </div>

        <p class="t-sm c-muted ed-ticket__note">Your QR ticket appears in your account${event.isFree ? " straight away" : " once payment clears"}.</p>
    </div>`;
}

export function wireTicketPanel(
    root: HTMLElement,
    event: EventView,
    handlers: { onBook: (order: Order) => void; onTogglePanel: (name: PanelName) => void },
): void {
    let tierIndex = defaultTierIndex(event);

    const selectedTier = () => event.tiers[tierIndex];

    root.querySelectorAll<HTMLButtonElement>('[data-ed="tier"]').forEach((button) => {
        button.addEventListener("click", () => {
            root.querySelectorAll('[data-ed="tier"]').forEach((other) => {
                other.classList.remove("ed-tier--on");
                other.setAttribute("aria-pressed", "false");
            });
            button.classList.add("ed-tier--on");
            button.setAttribute("aria-pressed", "true");
            tierIndex = Number(button.dataset.index ?? 0);
        });
    });

    root.querySelector('[data-ed="book"]')?.addEventListener("click", () => {
        const tier = selectedTier();
        handlers.onBook({ tierName: tier.name, total: tier.price });
    });

    PANEL_NAMES.forEach((name) => {
        root.querySelector(`[data-ed="panel"][data-panel="${name}"]`)
            ?.addEventListener("click", () => handlers.onTogglePanel(name));
    });
}
