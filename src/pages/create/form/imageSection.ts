/** Event image: an optional banner, read as a data URL and sent as imageUrl. */

const MAX_BYTES = 5 * 1024 * 1024;

export function renderImageSection(): string {
    return `
        <section class="formcard" aria-labelledby="ce-image-heading">
            <div class="formcard__head">
                <h2 class="t-h3" id="ce-image-heading">Event image</h2>
                <span class="t-table c-muted">Optional</span>
            </div>

            <button class="upload" type="button" id="ce-image-drop">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" stroke="currentColor" stroke-width="1.8"/></svg>
                <p class="t-body">Drop an image here, or <span class="c-accent">browse your files</span></p>
                <p class="t-sm c-muted">JPG or PNG up to 5MB. Landscape works best.</p>
            </button>

            <input type="file" id="ce-image" accept="image/png,image/jpeg" class="visually-hidden">

            <figure class="imgpreview" id="ce-image-preview" hidden>
                <img alt="" id="ce-image-thumb">
                <figcaption class="row between center">
                    <span class="t-sm c-muted" id="ce-image-name"></span>
                    <button class="link c-error" type="button" id="ce-image-remove">Remove image</button>
                </figcaption>
            </figure>

            <p class="field__error" id="ce-image-error" role="alert" hidden></p>
        </section>
    `;
}

export function setupImageSection(onChange: () => void): void {
    const drop = document.getElementById("ce-image-drop")!;
    const input = document.getElementById("ce-image") as HTMLInputElement;
    const preview = document.getElementById("ce-image-preview") as HTMLElement;
    const thumb = document.getElementById("ce-image-thumb") as HTMLImageElement;
    const name = document.getElementById("ce-image-name")!;
    const error = document.getElementById("ce-image-error")!;

    drop.addEventListener("click", () => input.click());
    input.addEventListener("change", () => accept(input.files?.[0]));

    drop.addEventListener("dragover", (event) => {
        event.preventDefault();
        drop.classList.add("upload--over");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("upload--over"));
    drop.addEventListener("drop", (event) => {
        event.preventDefault();
        drop.classList.remove("upload--over");
        accept(event.dataTransfer?.files?.[0]);
    });

    document.getElementById("ce-image-remove")!.addEventListener("click", () => {
        input.value = "";
        thumb.removeAttribute("src");
        preview.hidden = true;
        drop.hidden = false;
        drop.focus();
        onChange();
    });

    function accept(file: File | undefined): void {
        if (!file) return;

        const problem = check(file);
        if (problem) {
            error.hidden = false;
            error.textContent = problem;
            input.value = "";
            return;
        }

        error.hidden = true;
        error.textContent = "";

        const reader = new FileReader();
        reader.onload = () => {
            thumb.src = String(reader.result);
            name.textContent = file.name;
            preview.hidden = false;
            drop.hidden = true;
            // The drop button had the keyboard and is now hidden.
            document.getElementById("ce-image-remove")!.focus();
            onChange();
        };
        reader.onerror = () => {
            error.hidden = false;
            error.textContent = "That image could not be read. Try another file.";
            input.value = "";
        };
        reader.readAsDataURL(file);
    }
}

/** The copy promises JPG or PNG up to 5MB, so hold the picker to it. */
function check(file: File): string | null {
    if (file.type !== "image/png" && file.type !== "image/jpeg") {
        return "That file is not a JPG or PNG. Pick an image in one of those formats.";
    }
    if (file.size > MAX_BYTES) {
        return "That image is over 5MB. Pick a smaller one, or save it at a lower quality.";
    }
    return null;
}

export function getImageData(): string {
    const thumb = document.getElementById("ce-image-thumb") as HTMLImageElement | null;
    return thumb?.getAttribute("src") ?? "";
}

export function hasImage(): boolean {
    return getImageData() !== "";
}
