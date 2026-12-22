import { type MyEvent } from "./events-data";
import { barsIcon, copyIcon, eyeIcon, pencilIcon, shareIcon, trashIcon } from "./icons";

/** One menu element is reused by every row; `open` fills and places it. */
export class RowMenu {
    private readonly element = document.createElement("div");
    private trigger: HTMLElement | null = null;
    private readonly host: HTMLElement;

    constructor(host: HTMLElement) {
        this.host = host;
        this.element.className = "menu myev-menu";
        this.element.setAttribute("role", "menu");
        this.element.hidden = true;
        this.element.addEventListener("keydown", event => this.onKeydown(event));
        host.appendChild(this.element);
    }

    get isOpen(): boolean {
        return !this.element.hidden;
    }

    /** The row the open menu belongs to, so the host can act on it. */
    get openRow(): HTMLElement | null {
        return this.trigger?.closest<HTMLElement>("[data-id]") ?? null;
    }

    open(trigger: HTMLElement, event: MyEvent) {
        if (this.trigger === trigger && this.isOpen) {
            this.close();
            return;
        }

        this.dismiss();
        this.element.innerHTML = this.itemsFor(event);
        this.element.setAttribute("aria-label", `Actions for ${event.title}`);
        this.element.hidden = false;
        this.element.style.left = "0";

        const button = trigger.getBoundingClientRect();
        const host = this.host.getBoundingClientRect();
        this.element.style.top = `${button.bottom - host.top + 4}px`;
        this.element.style.left = `${Math.max(0, button.right - host.left - this.element.offsetWidth)}px`;

        this.trigger = trigger;
        trigger.setAttribute("aria-expanded", "true");
        // Only while open, so the page can be replaced without leaving a listener behind.
        document.addEventListener("pointerdown", this.onPointerDown, true);
        this.items()[0]?.focus();
    }

    /** Close and hand focus back to the button that opened it. */
    close() {
        const trigger = this.trigger;
        this.dismiss();
        trigger?.focus();
    }

    /** Close without pulling focus back — for a click elsewhere on the page. */
    dismiss() {
        if (!this.isOpen) return;
        document.removeEventListener("pointerdown", this.onPointerDown, true);
        this.element.hidden = true;
        this.trigger?.setAttribute("aria-expanded", "false");
        this.trigger = null;
    }

    private readonly onPointerDown = (event: PointerEvent) => {
        if (!this.isOpen) return;
        const target = event.target as Node;
        if (!this.element.contains(target) && !this.trigger?.contains(target)) this.dismiss();
    };

    private items(): HTMLElement[] {
        return [...this.element.querySelectorAll<HTMLElement>(".menu__item:not(.menu__item--off)")];
    }

    private onKeydown(event: KeyboardEvent) {
        if (event.key === "Escape") {
            event.stopPropagation();
            this.close();
            return;
        }

        // Tab moves on through the page, so the menu must not stay open behind it.
        if (event.key === "Tab") {
            this.dismiss();
            return;
        }

        const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        if (!step) return;

        event.preventDefault();
        const items = this.items();
        const current = items.indexOf(document.activeElement as HTMLElement);
        items[(current + step + items.length) % items.length]?.focus();
    }

    private itemsFor(event: MyEvent): string {
        const href = `/event/${encodeURIComponent(event.publicId)}`;

        return `<a class="menu__item" role="menuitem" href="${href}">${eyeIcon}View event page</a>
            <button class="menu__item" type="button" role="menuitem" data-action="edit">${pencilIcon}Edit</button>
            <span class="menu__item menu__item--off">${copyIcon}Duplicate<span class="menu__soon">Coming soon</span></span>
            <button class="menu__item" type="button" role="menuitem" data-action="share">${shareIcon}Share</button>
            <a class="menu__item" role="menuitem" href="/dashboard">${barsIcon}Stats</a>
            <button class="menu__item menu__item--danger" type="button" role="menuitem" data-action="delete">${trashIcon}Delete</button>`;
    }
}
