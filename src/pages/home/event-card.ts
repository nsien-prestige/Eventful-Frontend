import { artworkAt } from "./artwork";
import type { HomeEvent } from "./home-data";
import { escapeHtml } from "../../utils/escapeHtml";
import { arrowIcon, calendarIcon, pinIcon } from "./icons";

function artOf(event: HomeEvent, index: number) {
    if (!event.imageUrl) return artworkAt(index);
    return `<img src="${escapeHtml(event.imageUrl)}" alt="" loading="lazy">`;
}

export function eventCard(event: HomeEvent, index: number) {
    const href = `/event/${encodeURIComponent(event.publicId)}`;

    return `
        <a class="ecard" href="${href}">
            <span class="ecard__art">${artOf(event, index)}</span>
            <span class="ecard__body">
                <span class="ecard__cat">${escapeHtml(event.category)}</span>
                <span class="ecard__title">${escapeHtml(event.title)}</span>
                <span class="ecard__meta">
                    <span>${calendarIcon}${escapeHtml(event.when)}</span>
                    <span>${pinIcon}${escapeHtml(event.location ?? "Venue to be announced")}</span>
                </span>
            </span>
            <span class="ecard__foot">
                <span class="ecard__price">
                    <span class="t-sm c-muted">${event.priceLead}</span>
                    <span class="t-price">${escapeHtml(event.priceLabel)}</span>
                </span>
                <span class="link">View event${arrowIcon}</span>
            </span>
        </a>
    `;
}

export function eventCardSkeleton() {
    return `
        <div class="skel" aria-hidden="true">
            <div class="skel__art"></div>
            <div class="home__skelBody">
                <div class="skel__line" style="width:30%"></div>
                <div class="skel__line" style="width:80%"></div>
                <div class="skel__line" style="width:55%"></div>
            </div>
        </div>
    `;
}
