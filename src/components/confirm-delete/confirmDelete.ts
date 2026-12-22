import "./confirmDelete.css";
import { escapeHtml } from "../../utils/escapeHtml";

interface DeleteModalOptions {
    /** Already phrased as a question, e.g. `Delete "Moonrise Vol. 1"?` */
    title: string;
    body: string;
    onConfirm: () => Promise<void>;
    confirmLabel?: string;
    /**
     * Pass this when the event has ticket holders. It shows the red callout and
     * gates the confirm button behind typing `name` exactly. `name` is the raw
     * event name, not the question-form title.
     */
    warning?: { name: string; title: string; detail: string };
}

const TRASH_ICON = `
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 7h16M10 11v6M14 11v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>
`;

const WARNING_ICON = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2"/>
        <path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>
`;

/** Closes whichever dialog is open, so a second one never orphans the first. */
let closeCurrent: (() => void) | null = null;

/** The router calls this: the dialog lives on <body>, so clearing #app leaves it. */
export function closeDeleteModal() {
    closeCurrent?.();
}

export function showDeleteModal({
    title,
    body,
    onConfirm,
    confirmLabel = "Delete event",
    warning,
}: DeleteModalOptions) {
    closeCurrent?.();

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const overlay = document.createElement("div");
    overlay.className = "scrim";

    // The warning is part of what the dialog says, so it is announced too.
    const describedBy = warning ? "delete-body delete-warning" : "delete-body";

    overlay.innerHTML = `
        <div class="modal modal--danger" role="alertdialog" aria-modal="true"
             aria-labelledby="delete-title" aria-describedby="${describedBy}">
            <div class="delete-head">
                <span class="delete-head__icon">${TRASH_ICON}</span>
                <div class="stack delete-head__text">
                    <h2 class="t-h3" id="delete-title">${escapeHtml(title)}</h2>
                    <p class="t-body c-second" id="delete-body">${escapeHtml(body)}</p>
                </div>
            </div>

            ${warning ? renderWarning(warning) + renderNameGate(warning.name) : ""}

            <div class="modal-actions">
                <button class="btn btn--outline cancel-btn" type="button">Cancel</button>
                <button class="btn btn--danger confirm-delete-btn" type="button" ${warning ? "disabled" : ""}>
                    ${TRASH_ICON}
                    ${escapeHtml(confirmLabel)}
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const confirmButton = overlay.querySelector<HTMLButtonElement>(".confirm-delete-btn")!;
    const cancelButton = overlay.querySelector<HTMLButtonElement>(".cancel-btn")!;

    function close() {
        overlay.remove();
        document.removeEventListener("keydown", onKeydown);
        closeCurrent = null;
        previouslyFocused?.focus();
    }

    closeCurrent = close;

    function onKeydown(event: KeyboardEvent) {
        if (event.key === "Escape") {
            close();
            return;
        }

        // Keep Tab inside the dialog; it is the only thing on screen.
        if (event.key !== "Tab") return;

        const focusable = [...overlay.querySelectorAll<HTMLElement>("input, button")].filter(
            (el) => !el.hasAttribute("disabled")
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const movingBack = event.shiftKey;

        if (movingBack && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!movingBack && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    document.addEventListener("keydown", onKeydown);
    cancelButton.addEventListener("click", close);

    const nameInput = overlay.querySelector<HTMLInputElement>(".delete-confirm-input");
    nameInput?.addEventListener("input", () => {
        confirmButton.disabled = nameInput.value.trim() !== warning!.name;
    });

    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) close();
    });

    confirmButton.addEventListener("click", async () => {
        confirmButton.disabled = true;
        confirmButton.textContent = "Deleting…";

        try {
            await onConfirm();
            close();
        } catch (error) {
            // The caller reports the failure to the user; the dialog stays open
            // to retry. Logged rather than rethrown: a throw here is an
            // unhandled rejection, not something a caller can catch.
            console.error("Delete failed", error);
            confirmButton.disabled = false;
            confirmButton.innerHTML = `${TRASH_ICON}${escapeHtml(confirmLabel)}`;
        }
    });

    (nameInput ?? cancelButton).focus();
}

function renderNameGate(name: string) {
    return `
        <div class="field delete-gate">
            <label class="field__label" for="delete-confirm-input">
                Type the event name to confirm
            </label>
            <div class="field__control">
                <input id="delete-confirm-input" class="delete-confirm-input" type="text"
                       autocomplete="off" spellcheck="false" placeholder="${escapeHtml(name)}">
            </div>
        </div>
    `;
}

function renderWarning({ title, detail }: { title: string; detail: string }) {
    return `
        <div class="alert alert--error delete-warning" id="delete-warning">
            ${WARNING_ICON}
            <div class="stack delete-warning__text">
                <p class="t-h4">${escapeHtml(title)}</p>
                <p class="t-sm c-second">${escapeHtml(detail)}</p>
            </div>
        </div>
    `;
}
