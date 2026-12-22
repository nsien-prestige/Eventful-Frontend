import "./createEventPage.css";

import { initDatePickers } from "../../components/date-picker/DatePicker";
import { createEvent } from "../../api/createEvent.api";
import { showMessage } from "../../components/notify/notify";
import { navigate } from "../../router";
import { requireAuth } from "../../utils/auth";
import { validateEventForm } from "../../utils/validation";

import { renderImageSection, setupImageSection } from "./form/imageSection";
import { getTitleData, renderBasicInfoSection, setupBasicInfoSection } from "./form/basicInfoSection";
import {
    adoptDatePicker,
    getDateData,
    renderDateLocationSection,
    setupDateLocationSection,
    startForPastCheck,
} from "./form/dateLocationSection";
import { validateAgenda } from "./form/agendaSection";
import { validatePricing } from "./form/pricingSection";
import { renderOptionalSections, setupOptionalSections } from "./form/optionalSections";
import { renderProgressRail, updateProgress } from "./form/progressRail";
import { setupVenueLookup, teardownVenueLookup } from "./form/maps";
import { describeFields } from "./form/fields";
import { clearErrors, showErrors } from "./form/errors";

export { getImageData } from "./form/imageSection";
export { getTitleData } from "./form/basicInfoSection";
export { getDateData } from "./form/dateLocationSection";
export { getAgendaData } from "./form/agendaSection";
export { getPricingData } from "./form/pricingSection";

export function renderCreateEventPage(): void {
    // flatpickr and Places both park their popups on <body>, which the router
    // never clears, so last visit's are still there. The router has no per-page
    // teardown hook, so clear them on the way in.
    teardownVenueLookup();
    document.querySelectorAll(".flatpickr-calendar").forEach((el) => el.remove());

    document.getElementById("app")!.innerHTML = `
        <section class="shell create-page" id="createPageRoot">
            <div class="stack" style="gap:var(--s3);margin-bottom:var(--s7)">
                <span class="t-eyebrow c-accent">New event</span>
                <h1 class="t-h2">Create an event</h1>
                <p class="t-body c-second">Fields marked <span class="req">*</span> are needed before you can create the event.</p>
            </div>

            <div class="row ce-layout" style="gap:var(--s7);align-items:flex-start">
                <form class="grow stack" style="gap:var(--s6)" id="ce-form" novalidate>
                    <div class="alert alert--error" id="ce-summary" role="alert" hidden></div>

                    ${renderImageSection()}
                    ${renderBasicInfoSection()}
                    ${renderDateLocationSection()}
                    ${renderOptionalSections()}

                    <div class="stack" style="gap:var(--s3);align-items:flex-start">
                        <button class="btn btn--lg" type="submit" id="ce-submit">
                            <span>Create event</span>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </button>
                        <p class="t-sm c-muted">Your event will be saved as a draft and you can publish it later.</p>
                    </div>
                </form>

                ${renderProgressRail()}
            </div>
        </section>
    `;

    setupImageSection(updateProgress);
    setupBasicInfoSection(updateProgress);
    setupDateLocationSection(updateProgress);
    setupOptionalSections(updateProgress);

    initDatePickers();
    adoptDatePicker();
    setupVenueLookup();

    describeFields(document);
    updateProgress();
    setupSubmit();
}

function setupSubmit(): void {
    const form = document.getElementById("ce-form") as HTMLFormElement;
    const button = document.getElementById("ce-submit") as HTMLButtonElement;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!requireAuth()) return;

        const title = getTitleData();
        const date = getDateData();

        const validation = validateEventForm({
            title: title.title,
            summary: title.summary,
            description: title.description,
            organizer: title.organizer,
            category: title.category,
            // Not date.date: an all-day event has not passed until the day has.
            date: startForPastCheck(),
            endDate: date.endDate,
            venueAddress: date.venueAddress,
            meetingLink: date.meetingLink,
            locationType: date.locationType,
        });

        // The agenda and ticket rows are built as the organizer adds them, so
        // validateEventForm cannot see them; each section checks its own.
        const errors = [...validation.errors, ...validateAgenda(), ...validatePricing()];

        if (errors.length > 0) {
            showErrors(errors);
            return;
        }

        clearErrors();
        button.disabled = true;

        try {
            const result = await createEvent();

            // A first event promotes the account to CREATOR and reissues the JWT.
            // Without storing it, /my-events and /dashboard 403 until a re-login.
            if (result?.token) localStorage.setItem("token", result.token);

            showMessage("Event created. It is saved as a draft.", "success");

            // Straight away: the toast sits on document.body and outlives the
            // route change, and a delay would yank back a user who moved on.
            // The API has returned the event both nested and flat; take either.
            const publicId = result?.event?.publicId ?? result?.publicId;
            navigate(publicId ? `/event/${publicId}` : "/my-events");
        } catch (error) {
            showMessage(error instanceof Error ? error.message : "Failed to create event", "error");
            button.disabled = false;
        }
    });
}
