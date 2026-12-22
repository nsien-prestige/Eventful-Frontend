import { initPayment } from "../../api/payment.api";
import { isLoggedIn } from "../../utils/auth";
import { navigate } from "../../router";
import { showMessage } from "../../components/notify/notify";
import type { EventView } from "./event-model";
import { escapeHtml } from "../../utils/escapeHtml";
import { formatNaira } from "./format";
import { closeIcon, ticketIcon } from "./icons";
import type { Order } from "./ticket-panel";

export function renderBookingModal(event: EventView): string {
    const summaryParts = [event.shortDateLabel, event.timeLabel, event.locationLabel].filter(Boolean);

    return `
    <div class="scrim" data-ed="booking" hidden>
        <div class="modal ed-booking" role="dialog" aria-modal="true" aria-labelledby="ed-booking-title">
            <div class="modal__head">
                <div class="stack ed-booking__head">
                    <h2 class="t-h3" id="ed-booking-title">${event.isFree ? "Register" : "Confirm booking"}</h2>
                    <p class="t-sm c-muted">Review your order before confirming.</p>
                </div>
                <button class="iconbtn" type="button" data-ed="booking-close" aria-label="Close">${closeIcon()}</button>
            </div>

            <div class="panel ed-booking__event">
                <p class="t-h4">${escapeHtml(event.title)}</p>
                <p class="t-meta c-second ed-booking__meta">${escapeHtml(summaryParts.join(" \u00B7 "))}</p>
            </div>

            <table class="table ed-booking__lines">
                <tbody><tr>
                    <td class="strong" data-ed="booking-line"></td>
                    <td class="num" data-ed="booking-line-amount"></td>
                </tr></tbody>
            </table>

            <div class="row between center ed-booking__total">
                <span class="t-field c-muted" data-ed="booking-count"></span>
                <span class="t-h3" data-ed="booking-total"></span>
            </div>

            <button class="btn btn--lg btn--block ed-booking__confirm" type="button" data-ed="booking-confirm">
                ${event.isFree ? "Confirm registration" : "Proceed to payment"}
            </button>

            <div class="row ed-booking__note">
                <span class="c-muted ed-booking__note-icon">${ticketIcon()}</span>
                <p class="t-sm c-muted">${event.isFree
                    ? "No payment needed. Your QR ticket appears in your account straight away."
                    : "Your QR ticket appears in your account once payment clears."}</p>
            </div>
        </div>
    </div>`;
}

function amountLabel(total: number): string {
    return total === 0 ? "Free" : formatNaira(total);
}

export function createBookingModal(root: HTMLElement, event: EventView): { open: (order: Order) => void } {
    const scrim = root.querySelector<HTMLElement>('[data-ed="booking"]')!;
    const line = root.querySelector<HTMLElement>('[data-ed="booking-line"]')!;
    const lineAmount = root.querySelector<HTMLElement>('[data-ed="booking-line-amount"]')!;
    const count = root.querySelector<HTMLElement>('[data-ed="booking-count"]')!;
    const total = root.querySelector<HTMLElement>('[data-ed="booking-total"]')!;
    const confirm = root.querySelector<HTMLButtonElement>('[data-ed="booking-confirm"]')!;
    const closeButton = root.querySelector<HTMLButtonElement>('[data-ed="booking-close"]')!;

    const confirmLabel = confirm.textContent?.trim() || "Confirm";
    let lastFocused: HTMLElement | null = null;
    let currentOrder: Order | null = null;

    function close(): void {
        scrim.hidden = true;
        lastFocused?.focus();
    }

    function open(order: Order): void {
        if (!isLoggedIn()) {
            // Without a token the payment request is rejected by the server and
            // the visitor only sees "Unauthorized".
            showMessage("Log in to book this event", "error");
            navigate("/login");
            return;
        }

        currentOrder = order;
        lastFocused = document.activeElement as HTMLElement | null;
        line.textContent = `${order.tierName} \u00D7 1`;
        lineAmount.textContent = amountLabel(order.total);
        count.textContent = "1 ticket \u00B7 total";
        total.textContent = amountLabel(order.total);
        scrim.hidden = false;
        closeButton.focus();
    }

    closeButton.addEventListener("click", close);
    scrim.addEventListener("click", (clickEvent) => {
        if (clickEvent.target === scrim) close();
    });
    // Escape has to be caught on the document, so the listener retires itself
    // once the page it belongs to has been replaced by another route.
    function onKeydown(keyEvent: KeyboardEvent): void {
        if (!scrim.isConnected) {
            document.removeEventListener("keydown", onKeydown);
            return;
        }
        if (scrim.hidden) return;

        if (keyEvent.key === "Escape") {
            close();
            return;
        }

        // A dialog keeps the keyboard inside itself while it is open.
        if (keyEvent.key !== "Tab") return;

        const focusable = [...scrim.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")];
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (keyEvent.shiftKey && (active === first || !scrim.contains(active))) {
            keyEvent.preventDefault();
            last.focus();
        } else if (!keyEvent.shiftKey && (active === last || !scrim.contains(active))) {
            keyEvent.preventDefault();
            first.focus();
        }
    }
    document.addEventListener("keydown", onKeydown);

    confirm.addEventListener("click", async () => {
        if (!currentOrder) return;

        // The chosen tier decides this, not the event: a paid event can still
        // hold a free tier, which the payment endpoint refuses to charge.
        if (currentOrder.total === 0) {
            // The backend has POST /events/:id/attend, but src/api exposes no
            // function for it yet, so nothing is recorded. Say so rather than
            // claim a ticket the visitor does not have.
            close();
            showMessage("Free registration isn't available yet", "error");
            return;
        }

        confirm.disabled = true;
        confirm.textContent = "Connecting to payment\u2026";

        try {
            const { authorizationUrl } = await initPayment(event.paymentId, currentOrder.tierName);
            window.location.href = authorizationUrl;
        } catch (error) {
            confirm.disabled = false;
            confirm.textContent = confirmLabel;
            close();

            // The server's own message is already fit to show, and it is the
            // only one that knows which tier rule was broken.
            const reason = error instanceof Error ? error.message : "Could not start the payment";
            showMessage(reason, "error");
        }
    });

    return { open };
}
