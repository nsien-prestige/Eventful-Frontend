import { isEventSaved, toggleSavedEvent } from "../../utils/event-engagement";
import { showMessage } from "../../components/notify/notify";
import type { EventView } from "./event-model";
import { escapeHtml } from "../../utils/escapeHtml";
import { bookmarkIcon, shareIcon } from "./icons";

/** Events without artwork get one of the approved cover patterns, chosen
 *  from the title so a given event always looks the same. */
function renderArtwork(event: EventView): string {
    if (event.imageUrl) {
        return `<img class="ed-hero__art" src="${escapeHtml(event.imageUrl)}" alt="">`;
    }

    const seed = [...event.title].reduce((total, char) => total + char.charCodeAt(0), 0);
    const pattern = seed % 2 === 0
        ? `<g class="ed-art__line" fill="none" stroke-width="4">
               <circle cx="720" cy="360" r="130"/>
               <circle cx="720" cy="360" r="210"/>
               <circle cx="720" cy="360" r="290"/>
           </g>
           <circle class="ed-art__moon" cx="720" cy="120" r="44"/>`
        : `<g class="ed-art__solid">
               <circle cx="420" cy="104" r="36"/><circle cx="720" cy="104" r="18"/>
               <circle cx="1020" cy="104" r="36"/><circle cx="420" cy="246" r="18"/>
               <circle cx="720" cy="246" r="36"/><circle cx="1020" cy="246" r="18"/>
           </g>
           <rect class="ed-art__moon" y="168" width="1440" height="4"/>`;

    return `<svg class="ed-hero__art" viewBox="0 0 1440 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="1440" height="340" class="ed-art__bg"/>
        ${pattern}
    </svg>`;
}

function availabilityBadge(event: EventView): string {
    switch (event.availability) {
        case "sold-out": return `<span class="badge badge--sold badge--onart">\u25CF Sold out</span>`;
        case "cancelled": return `<span class="badge badge--cancelled badge--onart">\u25CF Cancelled</span>`;
        case "ended": return `<span class="badge badge--ended badge--onart">\u25CF Ended</span>`;
        case "open": return "";
    }
}

export function renderHero(event: EventView): string {
    const saved = isEventSaved(event.publicId);

    return `
    <section class="ed-hero">
        ${renderArtwork(event)}
        <div class="ed-hero__veil"></div>
        <div class="shell ed-hero__inner">
            <div class="row between end ed-hero__row">
                <div class="stack ed-hero__title">
                    <div class="row center ed-hero__badges">
                        <span class="badge badge--onart ed-hero__cat">${escapeHtml(event.category)}</span>
                        ${event.isFree ? `<span class="badge badge--free badge--onart">\u25C6 Free</span>` : ""}
                        ${availabilityBadge(event)}
                        ${event.isAlmostFull ? `<span class="badge badge--almost badge--onart">\u25B2 Almost full</span>` : ""}
                    </div>
                    <h1 class="t-h2 c-inverse">${escapeHtml(event.title)}</h1>
                </div>
                <div class="row ed-hero__actions">
                    <button class="ecard__save${saved ? " ecard__save--on" : ""}" type="button"
                        data-ed="save" aria-pressed="${saved}" aria-label="Save event">${bookmarkIcon(saved)}</button>
                    <button class="ecard__save" type="button" data-ed="hero-share" aria-label="Share event">${shareIcon()}</button>
                </div>
            </div>
        </div>
    </section>`;
}

export function wireHero(root: HTMLElement, event: EventView, openSharePanel: () => void): void {
    const saveButton = root.querySelector<HTMLButtonElement>('[data-ed="save"]');
    saveButton?.addEventListener("click", () => {
        const saved = toggleSavedEvent(event.publicId);

        if (saved === null) {
            showMessage("Could not save this event. Your browser is blocking storage.", "error");
            return;
        }

        saveButton.classList.toggle("ecard__save--on", saved);
        saveButton.setAttribute("aria-pressed", String(saved));
        saveButton.innerHTML = bookmarkIcon(saved);
        showMessage(saved ? "Saved to your events" : "Removed from your saved events", "success");
    });

    root.querySelector('[data-ed="hero-share"]')?.addEventListener("click", () => {
        if (navigator.share) {
            navigator.share({ title: event.title, url: window.location.href }).catch(() => {});
            return;
        }
        openSharePanel();
    });
}
