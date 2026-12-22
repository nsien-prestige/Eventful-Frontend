/** Basic info: what the event is called, who runs it and how it is filed. */

import { field, options } from "./fields";

const SUMMARY_LIMIT = 140;
const TITLE_LIMIT = 75;

const EVENT_TYPES = [
    "Appearance or Signing",
    "Attraction",
    "Camp, Trip or Retreat",
    "Class, Training or Workshop",
    "Concert or Performance",
    "Conference",
    "Convention",
    "Dinner or Gala",
    "Festival or Fair",
    "Game or Competition",
    "Meetup or Networking",
    "Other",
    "Party or Social Gathering",
    "Race or Endurance Event",
    "Rally",
    "Screening",
    "Seminar or Talk",
    "Tour",
    "Tournament",
    "Tradeshow, Consumer Show or Expo",
] as const;

const EVENT_CATEGORIES = [
    "Auto, Boat & Air",
    "Business & Professional",
    "Charity & Causes",
    "Community & Culture",
    "Family & Education",
    "Fashion & Beauty",
    "Film, Media & Entertainment",
    "Food & Drink",
    "Government & Politics",
    "Health & Wellness",
    "Hobbies & Special Interest",
    "Home & Lifestyle",
    "Music",
    "Other",
    "Performing & Visual Arts",
    "Religion & Spirituality",
    "School Activities",
    "Science & Technology",
    "Seasonal & Holiday",
    "Sports & Fitness",
    "Travel & Outdoor",
] as const;

export function renderBasicInfoSection(): string {
    return `
        <section class="formcard" aria-labelledby="ce-basic-heading">
            <div class="formcard__head">
                <h2 class="t-h3" id="ce-basic-heading">Basic info</h2>
                <span class="t-table c-muted" id="ce-basic-meta">0 of 4 required</span>
                <span class="badge badge--cancelled" id="ce-basic-badge" hidden></span>
            </div>

            <div class="stack" style="gap:var(--s6)">
                ${field({
                    id: "title",
                    label: "Event title",
                    required: true,
                    control: `<input id="title" type="text" maxlength="${TITLE_LIMIT}" autocomplete="off" placeholder="e.g. Winter Music Festival 2026">`,
                })}

                ${field({
                    id: "organizer",
                    label: "Organizer",
                    required: true,
                    control: `<input id="organizer" type="text" autocomplete="off" placeholder="Who’s hosting this event?">`,
                })}

                <div class="row ce-row" style="gap:var(--s6)">
                    ${field({
                        id: "eventType",
                        label: "Type",
                        modifier: "grow",
                        control: `<select id="eventType" class="select">${options("Select a type", EVENT_TYPES)}</select>`,
                    })}
                    ${field({
                        id: "category",
                        label: "Category",
                        required: true,
                        modifier: "grow",
                        control: `<select id="category" class="select">${options("Select a category", EVENT_CATEGORIES)}</select>`,
                    })}
                </div>

                ${field({
                    id: "summary",
                    label: "Summary",
                    required: true,
                    control: `<input id="summary" type="text" maxlength="${SUMMARY_LIMIT}" autocomplete="off" placeholder="Describe your event in one sentence…">`,
                })}

                ${field({
                    id: "description",
                    label: "Description",
                    help: "Lineup, schedule, what to bring — anything that helps people decide.",
                    control: `<textarea id="description" class="textarea" rows="4" placeholder="Tell people what to expect…"></textarea>`,
                })}
            </div>
        </section>
    `;
}

export function setupBasicInfoSection(onChange: () => void): void {
    const summary = document.getElementById("summary") as HTMLInputElement;

    // The summary field has a hard limit, so show how much of it is left.
    const counter = document.createElement("p");
    counter.className = "field__help ce-count";
    counter.id = "summary-help";
    summary.closest(".field")!.appendChild(counter);

    const showCount = (): void => {
        counter.textContent = `${summary.value.length} of ${SUMMARY_LIMIT} characters. Shown under the title on your event page and in search results.`;
    };
    showCount();
    summary.addEventListener("input", showCount);

    for (const id of ["title", "organizer", "eventType", "category", "summary", "description"]) {
        document.getElementById(id)?.addEventListener("input", onChange);
    }
}

export function getTitleData() {
    return {
        title: value("title"),
        organizer: value("organizer"),
        eventType: value("eventType"),
        category: value("category"),
        summary: value("summary"),
        description: value("description"),
    };
}

function value(id: string): string {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    return el?.value.trim() ?? "";
}
