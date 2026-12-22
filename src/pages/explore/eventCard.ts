import { isEventSaved } from "../../utils/event-engagement";
import { escapeHtml } from "../../utils/escapeHtml";
import { FLAG_FILLED, FLAG_OUTLINE } from "./icons";
import type { EventStatus, ExploreEvent } from "./eventFacts";
import {
    formatPrice,
    formatWhen,
    getCategory,
    getCreator,
    getCreatorInitials,
    getEventPrice,
    getEventStatus,
    getTicketProgress,
    getVenue,
    isOnlineEvent,
} from "./eventFacts";

const CALENDAR_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 2.5v4M16 2.5v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const PIN_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" stroke="currentColor" stroke-width="1.8"/></svg>`;
const ARROW_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const STATUS_BADGES: Record<NonNullable<EventStatus>, string> = {
    sold: `<span class="badge badge--sold badge--onart">▪ Sold out</span>`,
    almost: `<span class="badge badge--almost badge--onart">▲ Almost full</span>`,
    today: `<span class="badge badge--today badge--onart">● Today</span>`,
    free: `<span class="badge badge--free badge--onart">◆ Free</span>`,
};

/**
 * Events carry no artwork of their own yet, so each card gets one of the
 * approved cover patterns, picked from the title so it stays put between
 * renders. Colours come from classes, not attributes, so they follow tokens.
 */
const COVER_PATTERNS = [
    `<g class="ex-art__stroke" fill="none" stroke-width="3"><circle cx="320" cy="196" r="60"/><circle cx="320" cy="196" r="105"/><circle cx="320" cy="196" r="150"/></g><circle class="ex-art__paper" cx="320" cy="62" r="26"/>`,
    `<g class="ex-art__fill"><circle cx="170" cy="58" r="20"/><circle cx="320" cy="58" r="10"/><circle cx="470" cy="58" r="20"/><circle cx="170" cy="140" r="10"/><circle cx="320" cy="140" r="20"/><circle cx="470" cy="140" r="10"/></g><rect class="ex-art__paper" y="94" width="640" height="2"/>`,
    `<path class="ex-art__stroke" d="M110 156 200 116 270 130 350 62 530 36" fill="none" stroke-width="4"/><g class="ex-art__paper"><circle cx="200" cy="116" r="7"/><circle cx="350" cy="62" r="7"/></g>`,
    `<g class="ex-art__paper"><rect x="203" y="124" width="34" height="42"/><rect x="253" y="98" width="34" height="68"/><rect x="303" y="72" width="34" height="94"/></g><g class="ex-art__fill"><rect x="353" y="44" width="34" height="122"/><rect x="403" y="104" width="34" height="62"/></g>`,
    `<g class="ex-art__paper-stroke" stroke-width="4"><path d="M100 210 310 -20"/><path d="M180 210 390 -20"/></g><path class="ex-art__stroke" d="M250 210 460 -20" stroke-width="22"/>`,
];

function coverArt(event: ExploreEvent) {
    const title = event.title ?? "";

    if (event.imageUrl) {
        return `<img src="${escapeHtml(String(event.imageUrl))}" alt="" loading="lazy">`;
    }

    const seed = [...title].reduce((total, character) => total + character.charCodeAt(0), 0);
    return `<svg viewBox="0 0 640 190" width="640" height="190" aria-hidden="true">${COVER_PATTERNS[seed % COVER_PATTERNS.length]}</svg>`;
}

function capacityBlock(event: ExploreEvent) {
    const { sold, capacity, ratio } = getTicketProgress(event);
    if (!capacity || sold === null) return "";

    const left = capacity - sold;
    const leftLabel = left > 0 ? `${left.toLocaleString()} left` : "Sold out";

    return `
        <span class="ecard__cap">
            <span class="ecard__cap-row"><span>${leftLabel}</span><span>${sold.toLocaleString()} of ${capacity.toLocaleString()}</span></span>
            <span class="meter__track"><span class="meter__fill ex-card__meter" style="width:${ratio}%"></span></span>
        </span>
    `;
}

export function renderEventCard(event: ExploreEvent) {
    const publicId = String(event.publicId ?? "");
    const eventPath = `/event/${encodeURIComponent(publicId)}`;
    const price = getEventPrice(event);
    const status = getEventStatus(event);
    const saved = isEventSaved(publicId);

    return `
        <div class="ex-card">
            <a class="ecard" href="${eventPath}">
                <span class="ecard__art">${coverArt(event)}</span>
                <span class="ecard__body">
                    <span class="ecard__cat">${escapeHtml(getCategory(event))}</span>
                    <span class="ecard__title">${escapeHtml(event.title || "Untitled event")}</span>
                    <span class="ecard__meta">
                        <span>${CALENDAR_ICON}${escapeHtml(formatWhen(event))}</span>
                        <span>${PIN_ICON}${escapeHtml(isOnlineEvent(event) ? "Online event" : getVenue(event))}</span>
                    </span>
                    <span class="ecard__creator"><span class="avatar avatar--sm">${escapeHtml(getCreatorInitials(event))}</span>${escapeHtml(getCreator(event))}</span>
                    ${capacityBlock(event)}
                </span>
                <span class="ecard__foot">
                    <span class="ecard__price"><span class="t-sm c-muted">${price === 0 ? "Entry" : "From"}</span><span class="t-price">${formatPrice(price)}</span></span>
                    <span class="link">View event${ARROW_ICON}</span>
                </span>
            </a>
            <span class="ecard__art-top">
                ${status ? STATUS_BADGES[status] : "<span></span>"}
                <button class="ecard__save${saved ? " ecard__save--on" : ""}" type="button" data-save-id="${escapeHtml(publicId)}" aria-pressed="${saved}" aria-label="Save event">${saved ? FLAG_FILLED : FLAG_OUTLINE}</button>
            </span>
        </div>
    `;
}

