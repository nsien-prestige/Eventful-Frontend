import { showMessage } from "../../components/notify/notify";
import type { EventView } from "./event-model";
import { escapeHtml } from "../../utils/escapeHtml";
import { bellIcon, checkIcon } from "./icons";
import { getNotification, getReminders, setNotification, setReminders } from "./preferences";

/** The three panels under the ticket card, each opened by its own button. */
export const PANEL_NAMES = ["reminder", "notify", "share"] as const;
export type PanelName = typeof PANEL_NAMES[number];

const REMINDER_TIMINGS = ["1 hour before", "1 day before", "3 days before", "1 week before"];

const NOTIFICATION_OPTIONS = [
    { key: "updates", label: "Event updates &amp; changes" },
    { key: "reminders", label: "Reminder before event" },
];

const SHARE_TARGETS = [
    { key: "x", label: "X" },
    { key: "whatsapp", label: "WhatsApp" },
    { key: "facebook", label: "Facebook" },
    { key: "linkedin", label: "LinkedIn" },
    { key: "telegram", label: "Telegram" },
    { key: "instagram", label: "Instagram" },
];

function reminderChipBody(timing: string, isSet: boolean): string {
    const clear = isSet ? `<span aria-hidden="true" class="ed-chip__clear">\u00D7</span>` : "";
    return `${isSet ? checkIcon() : ""}${timing}${clear}`;
}

function reminderChip(timing: string, isSet: boolean): string {
    return `<button class="chip${isSet ? " chip--set" : ""}" type="button"
        data-ed="reminder" data-timing="${escapeHtml(timing)}" aria-pressed="${isSet}">
        ${reminderChipBody(timing, isSet)}
    </button>`;
}

export function renderSidePanels(event: EventView): string {
    const reminders = getReminders(event.publicId);

    return `
    <section class="panel ed-panel" data-ed="panel-reminder" hidden>
        <div class="row ed-panel__head">
            ${`<span class="c-accent ed-panel__icon">${bellIcon(22)}</span>`}
            <div class="stack ed-panel__headtext">
                <h2 class="t-h4">Set a reminder</h2>
                <p class="t-sm c-muted">Saved on this device.</p>
            </div>
        </div>
        <div class="row row--wrap ed-panel__chips">
            ${REMINDER_TIMINGS.map((timing) => reminderChip(timing, reminders.includes(timing))).join("")}
        </div>
    </section>

    <section class="panel ed-panel" data-ed="panel-notify" hidden>
        <h2 class="t-h4">Notifications</h2>
        <div class="rule ed-panel__rule"></div>
        ${NOTIFICATION_OPTIONS.map((option, index) => {
            const on = getNotification(event.publicId, option.key);
            return `${index > 0 ? `<div class="rule"></div>` : ""}
            <div class="row between center ed-panel__switch">
                <span class="t-body" id="ed-notif-${option.key}">${option.label}</span>
                <button class="toggle${on ? " toggle--on" : ""}" type="button" role="switch"
                    data-ed="notification" data-option="${option.key}" aria-checked="${on}"
                    aria-labelledby="ed-notif-${option.key}"><span class="toggle__knob"></span></button>
            </div>`;
        }).join("")}
        <p class="t-sm c-muted ed-panel__note">Saved on this device.</p>
    </section>

    <section class="panel ed-panel" data-ed="panel-share" hidden>
        <h2 class="t-h4">Share this event</h2>
        <div class="row ed-panel__link">
            <span class="control grow ed-share__url"><span class="t-sm c-second" data-ed="share-url">${escapeHtml(window.location.href)}</span></span>
            <button class="btn" type="button" data-ed="copy-link">Copy</button>
        </div>
        <div class="row row--wrap ed-panel__chips">
            ${SHARE_TARGETS.map((target) => `<button class="chip" type="button" data-ed="share-to" data-target="${target.key}">${target.label}</button>`).join("")}
        </div>
    </section>`;
}

function shareUrlFor(target: string, event: EventView): string | null {
    const pageUrl = encodeURIComponent(window.location.href);
    const message = encodeURIComponent(`${event.title} \u2014 ${window.location.href}`);
    const title = encodeURIComponent(event.title);

    switch (target) {
        case "x": return `https://twitter.com/intent/tweet?text=${message}`;
        case "whatsapp": return `https://wa.me/?text=${message}`;
        case "facebook": return `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
        case "linkedin": return `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
        case "telegram": return `https://t.me/share/url?url=${pageUrl}&text=${title}`;
        // Instagram has no web share endpoint, so the link is copied instead.
        default: return null;
    }
}

async function copyPageLink(): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(window.location.href);
        return true;
    } catch {
        return false;
    }
}

export type SidePanels = { toggle: (name: PanelName) => void; open: (name: PanelName) => void };

export function wireSidePanels(root: HTMLElement, event: EventView): SidePanels {
    root.querySelectorAll<HTMLButtonElement>('[data-ed="reminder"]').forEach((chip) => {
        chip.addEventListener("click", () => {
            const timing = chip.dataset.timing!;
            const reminders = getReminders(event.publicId);
            const isSet = reminders.includes(timing);
            const next = isSet ? reminders.filter((item) => item !== timing) : [...reminders, timing];

            setReminders(event.publicId, next);
            chip.classList.toggle("chip--set", !isSet);
            chip.setAttribute("aria-pressed", String(!isSet));
            chip.innerHTML = reminderChipBody(timing, !isSet);
            showMessage(isSet ? `Reminder removed: ${timing}` : `Reminder set: ${timing}`, "success");
        });
    });

    root.querySelectorAll<HTMLButtonElement>('[data-ed="notification"]').forEach((toggle) => {
        toggle.addEventListener("click", () => {
            const option = toggle.dataset.option!;
            const enabled = toggle.getAttribute("aria-checked") !== "true";

            setNotification(event.publicId, option, enabled);
            toggle.classList.toggle("toggle--on", enabled);
            toggle.setAttribute("aria-checked", String(enabled));
        });
    });

    root.querySelector('[data-ed="copy-link"]')?.addEventListener("click", async (clickEvent) => {
        const button = clickEvent.currentTarget as HTMLButtonElement;
        if (!await copyPageLink()) {
            showMessage("Could not copy the link", "error");
            return;
        }
        button.textContent = "Copied";
        setTimeout(() => (button.textContent = "Copy"), 2000);
    });

    root.querySelectorAll<HTMLButtonElement>('[data-ed="share-to"]').forEach((button) => {
        button.addEventListener("click", async () => {
            const url = shareUrlFor(button.dataset.target!, event);
            if (url) {
                window.open(url, "_blank", "noopener");
                return;
            }
            const copied = await copyPageLink();
            showMessage(
                copied ? "Link copied \u2014 paste it in Instagram" : "Could not copy the link",
                copied ? "success" : "error",
            );
        });
    });

    /** The panel owns both its own visibility and the state of the button
     *  that opens it, so the two can never drift apart. */
    function setOpen(name: PanelName, open: boolean): void {
        const panel = root.querySelector<HTMLElement>(`[data-ed="panel-${name}"]`);
        if (!panel) return;
        panel.hidden = !open;

        const button = root.querySelector<HTMLButtonElement>(`[data-ed="panel"][data-panel="${name}"]`);
        button?.classList.toggle("btn--quiet", !open);
        button?.setAttribute("aria-expanded", String(open));
    }

    return {
        toggle: (name) => setOpen(name, Boolean(root.querySelector<HTMLElement>(`[data-ed="panel-${name}"]`)?.hidden)),
        open: (name) => setOpen(name, true),
    };
}
