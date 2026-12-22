/** Field markup and error presentation shared by the create-event sections. */

const WARNING_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2.2"/><path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;

export const CALENDAR_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 2.5v4M16 2.5v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

export const CLOCK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

export const SEARCH_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

interface FieldSpec {
    id: string;
    label: string;
    /** Marks the field with an asterisk. Mirrors what validateEventForm checks. */
    required?: boolean;
    /** Hint under the control. */
    help?: string;
    /** Inner markup of .field__control — an input, select or textarea. */
    control: string;
    /** Extra classes on the .field wrapper, e.g. "grow". */
    modifier?: string;
}

/** One labelled field, with room under it for an error message. */
export function field({ id, label, required, help, control, modifier = "" }: FieldSpec): string {
    return `
        <div class="field ${modifier}" data-field="${id}">
            <label class="field__label" for="${id}">${label}${required ? ' <span class="req">*</span>' : ""}</label>
            <div class="field__control">${control}</div>
            ${help ? `<p class="field__help" id="${id}-help">${help}</p>` : ""}
            <p class="field__error" id="${id}-error" hidden></p>
        </div>
    `;
}

/** `<option>` list for a select, with a non-selectable prompt first. */
export function options(prompt: string, items: readonly string[]): string {
    return [
        `<option value="" disabled selected>${prompt}</option>`,
        ...items.map((item) => `<option value="${item}">${item}</option>`),
    ].join("");
}

/**
 * Points each control at its own help text. The markup cannot do it, because
 * the control is written by the caller and the help by `field`.
 */
export function describeFields(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>("[data-field]").forEach((wrapper) => {
        const control = visibleControl(wrapper);
        const help = wrapper.querySelector(".field__help");

        if (!control) return;
        if (help?.id) control.setAttribute("aria-describedby", help.id);
        else control.removeAttribute("aria-describedby");
    });
}

/** Clears every error mark left by a previous submit. */
export function clearFieldErrors(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>(".field--error").forEach((el) => el.classList.remove("field--error"));
    root.querySelectorAll<HTMLElement>(".field__error").forEach((el) => {
        el.hidden = true;
        el.textContent = "";
    });
    root.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));

    describeFields(root);
}

/** The trimmed value of one control inside a card, or "" when it is not there. */
export function readValue(root: ParentNode, selector: string): string {
    return root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)?.value.trim() ?? "";
}

/** The control a viewer types into — flatpickr hides the input it was built on. */
function visibleControl(wrapper: Element): HTMLElement | null {
    return wrapper.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea');
}

function isHidden(el: Element): boolean {
    return (el as HTMLElement).offsetParent === null;
}

/**
 * Marks one field as invalid: red rule, message under the control, and the
 * aria wiring that ties the two together for screen readers.
 * Returns false when the field is not on the page, e.g. the online URL while
 * the event is in person.
 */
export function markFieldError(fieldId: string, message: string): boolean {
    const wrapper = document.querySelector(`[data-field="${fieldId}"]`);
    const errorEl = document.getElementById(`${fieldId}-error`);
    if (!wrapper || !errorEl || isHidden(wrapper)) return false;

    wrapper.classList.add("field--error");

    const control = visibleControl(wrapper);
    const help = wrapper.querySelector(".field__help");

    control?.setAttribute("aria-invalid", "true");
    control?.setAttribute("aria-describedby", help?.id ? `${help.id} ${errorEl.id}` : errorEl.id);

    errorEl.hidden = false;
    errorEl.innerHTML = `${WARNING_ICON}<span></span>`;
    errorEl.querySelector("span")!.textContent = message;

    return true;
}

/**
 * Puts the keyboard in the first control of a row or section. Adding and
 * removing rows takes away the control that had focus, and without this the
 * keyboard falls back to the top of the document.
 */
export function focusFirstControl(root: Element | null): void {
    if (!root) return;

    const visible = Array.from(
        root.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea, button'),
    ).filter((el) => !isHidden(el));

    // A field to type in first. Buttons only as a fallback, because a row's
    // "Remove" link comes before its inputs in the markup, and a collapsed row
    // has nothing but its Edit button.
    const control = visible.find((el) => el.tagName !== "BUTTON") ?? visible[0];

    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/** Puts the keyboard in the field a viewer should fix first. */
export function focusField(fieldId: string): void {
    const wrapper = document.querySelector(`[data-field="${fieldId}"]`);
    if (!wrapper) return;

    wrapper.scrollIntoView({ behavior: "smooth", block: "center" });
    visibleControl(wrapper)?.focus({ preventScroll: true });
}
