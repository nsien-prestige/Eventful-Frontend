import "./paymentCallback.css";
import { verifyPayment } from "../../api/payment.api";

/**
 * Payment result page (/payment/callback). Paystack sends the browser back here
 * with ?reference=; we verify it once and show one of six results.
 */

type ResultKind =
    | "checking"
    | "success"
    | "processing"
    | "failed"
    | "noReference"
    | "verifyFailed";

interface ResultAction {
    label: string;
    href: string;
    /** Secondary action; drawn as the outline button, as in the design. */
    outline?: boolean;
    arrow?: boolean;
}

interface ResultView {
    /** Colour utility for the icon ring and glyph. */
    tone: "c-success" | "c-error" | "c-warning" | "c-muted";
    /** The inside of the 24x24 icon; show() supplies the <svg> around it. */
    icon: string;
    title: string;
    body: string;
    /** Second paragraph, under the body. */
    aside?: string;
    /** Ruled row at the foot of the card. */
    footnote?: string;
    actions: ResultAction[];
}

const EXPLORE: ResultAction = { label: "Back to explore", href: "/explore", arrow: true };

const ICON_CHECK = `<path d="M20 6 9 17l-5-5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICON_CROSS = `<path d="M18 6 6 18M6 6l12 12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`;
const ICON_CLOCK = `<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
const ICON_QUESTION = `<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2.2"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.2 2.4c-.5.2-.7.6-.7 1.1v.5M12 17h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
const ICON_WARNING = `<path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2.2"/><path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
const ICON_SPINNER = `<g class="payment-result__spin"><circle cx="12" cy="12" r="9" stroke="var(--rule)" stroke-width="2.6"/><path d="M21 12a9 9 0 0 0-9-9" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round"/></g>`;

const RESULTS: Record<ResultKind, ResultView> = {
    checking: {
        tone: "c-muted",
        icon: ICON_SPINNER,
        title: "Verifying your payment…",
        body: "This takes a few seconds. Don’t close this page or press back.",
        actions: [],
    },
    success: {
        tone: "c-success",
        icon: ICON_CHECK,
        title: "Payment confirmed!",
        body: "Your ticket has been secured. You’ll receive a confirmation shortly.",
        footnote: "Your QR ticket will be available in your dashboard.",
        actions: [
            { label: "Browse more events", href: "/explore", arrow: true },
            { label: "Go to dashboard", href: "/dashboard", outline: true },
        ],
    },
    processing: {
        tone: "c-warning",
        icon: ICON_CLOCK,
        title: "Payment received — processing…",
        body: "Your payment went through but is still being confirmed. Check back in a moment.",
        actions: [
            { label: "Go to dashboard", href: "/dashboard" },
            { label: "Back to explore", href: "/explore", outline: true },
        ],
    },
    failed: {
        tone: "c-error",
        icon: ICON_CROSS,
        title: "Payment not completed.",
        body: "Your payment did not go through. No charge was made.",
        aside: "Your tickets were not reserved. Start again from the event page when you’re ready.",
        actions: [EXPLORE],
    },
    noReference: {
        tone: "c-muted",
        icon: ICON_QUESTION,
        title: "No payment reference found.",
        body: "This page was opened without a payment to check. If you have just paid, open the link from your confirmation email.",
        actions: [EXPLORE],
    },
    verifyFailed: {
        tone: "c-error",
        icon: ICON_WARNING,
        title: "Verification failed.",
        body: "We couldn’t verify your payment. Contact support if money was deducted.",
        actions: [EXPLORE],
    },
};

/**
 * Paystack allows alphanumerics plus - . = in a reference. Anything else is rejected here,
 * because payment.api.ts drops the reference straight into the request path unencoded:
 * / ? # % would redirect the authenticated request, and a leading dot makes "." or ".."
 * resolve to a different endpoint.
 */
const SAFE_REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._=-]{0,99}$/;

/**
 * Paystack reports these while a bank transfer or USSD payment is still moving. The money
 * may yet arrive, so never tell the user it did not go through.
 */
const IN_FLIGHT_GATEWAY_STATUSES = ["ongoing", "pending", "processing", "queued"];

/** Give the webhook a moment to land before the first verify. */
const VERIFY_DELAY_MS = 1800;

export async function renderPaymentCallback() {
    const app = document.getElementById("app")!;

    app.innerHTML = `
        <div class="page payment-page">
            <div class="auth">
                <div class="stack">
                    <span class="t-brand"><span>Event</span><span class="c-accent">ful</span></span>
                    <div class="result" id="payment-result" role="status" aria-live="polite"></div>
                </div>
            </div>
        </div>
    `;

    const region = document.getElementById("payment-result")!;

    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref") || "";

    if (!SAFE_REFERENCE.test(reference)) {
        show(region, "noReference");
        return;
    }

    region.setAttribute("aria-busy", "true");
    show(region, "checking");

    const result = await resolve(reference);

    region.removeAttribute("aria-busy");
    show(region, result);
}

async function resolve(reference: string): Promise<ResultKind> {
    await new Promise((done) => setTimeout(done, VERIFY_DELAY_MS));

    try {
        const { gatewayStatus, paymentStatus } = await verifyPayment(reference);

        if (IN_FLIGHT_GATEWAY_STATUSES.includes(gatewayStatus)) return "processing";
        if (gatewayStatus !== "success") return "failed";

        // Gateway says paid but our record has not caught up: the webhook is still in flight.
        return paymentStatus === "SUCCESS" ? "success" : "processing";
    } catch {
        return "verifyFailed";
    }
}

/**
 * Every string in RESULTS is a literal in this file, so nothing here needs escaping.
 * If a field ever carries API or URL data, put it through utils/escapeHtml first.
 */
function show(region: HTMLElement, kind: ResultKind) {
    const view = RESULTS[kind];

    region.innerHTML = `
        <div class="result__icon ${view.tone}">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">${view.icon}</svg>
        </div>
        <h1 class="t-h2 payment-result__title">${view.title}</h1>
        <p class="t-lg c-second payment-result__body">${view.body}</p>
        ${view.aside ? `<p class="t-body c-second payment-result__aside">${view.aside}</p>` : ""}
        ${view.actions.length ? `<div class="result__actions">${view.actions.map(action).join("")}</div>` : ""}
        ${view.footnote ? footnote(view.footnote) : ""}
    `;
}

const ARROW_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function action({ label, href, outline, arrow }: ResultAction) {
    return `<a class="btn${outline ? " btn--outline" : ""}" href="${href}">
        ${label}${arrow ? ARROW_SVG : ""}
    </a>`;
}

function footnote(text: string) {
    return `<div class="row center payment-result__footnote">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5A2.5 2.5 0 0 1 17.5 18h-11A2.5 2.5 0 0 1 4 15.5V14a2 2 0 1 0 0-4V8.5Z" stroke="currentColor" stroke-width="1.8"/><path d="M9 8v8M15 8v8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <span class="t-sm c-muted">${text}</span>
    </div>`;
}
