import "./timePicker.css";

/** Times are offered in 15-minute steps, as they always have been. */
const STEP_MINUTES = 15;

interface TimeOption {
    /** 24-hour value, "HH:mm" — what the form submits. */
    value: string;
    /** 12-hour text, "8:00 PM" — what the field shows. */
    display: string;
}

const OPTIONS: TimeOption[] = buildOptions();

function buildOptions(): TimeOption[] {
    const options: TimeOption[] = [];

    for (let minutes = 0; minutes < 24 * 60; minutes += STEP_MINUTES) {
        const hour = Math.floor(minutes / 60);
        const minute = minutes % 60;
        const suffix = hour < 12 ? "AM" : "PM";
        const hour12 = hour % 12 === 0 ? 12 : hour % 12;

        options.push({
            value: `${pad(hour)}:${pad(minute)}`,
            display: `${hour12}:${pad(minute)} ${suffix}`,
        });
    }

    return options;
}

function pad(n: number): string {
    return String(n).padStart(2, "0");
}

/** The 24-hour value a time field holds, or "" when nothing is picked. */
export function getTimeValue(input: HTMLInputElement): string {
    return input.dataset.time ?? "";
}

/**
 * Turns a read-only text input into a combo box of times. The chosen 24-hour
 * value is kept on the input's `data-time`, the 12-hour text in its value.
 * Both times are optional, so Backspace and Delete clear the field.
 */
export function attachTimePicker(input: HTMLInputElement, onChange?: () => void): void {
    const wrap = input.closest<HTMLElement>(".field__control");
    if (!wrap) return;

    wrap.classList.add("timefield");

    const panel = document.createElement("div");
    panel.className = "timepick timefield__panel";
    panel.id = `${input.id}-times`;
    panel.hidden = true;
    panel.setAttribute("role", "listbox");
    panel.innerHTML = OPTIONS.map(
        (opt) =>
            `<button type="button" class="timepick__opt" role="option" tabindex="-1" aria-selected="false" data-time="${opt.value}">${opt.display}</button>`,
    ).join("");
    wrap.appendChild(panel);

    input.readOnly = true;
    input.autocomplete = "off";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-controls", panel.id);
    input.setAttribute("aria-expanded", "false");

    const all = (): HTMLButtonElement[] => Array.from(panel.querySelectorAll(".timepick__opt"));

    /** The option the keyboard is on; falls back to the chosen one. */
    let active: HTMLButtonElement | null = null;

    function highlight(option: HTMLButtonElement | null): void {
        all().forEach((el) => el.classList.remove("timepick__opt--active"));
        active = option;

        if (!option) return;
        option.classList.add("timepick__opt--active");
        option.scrollIntoView({ block: "nearest" });
        input.setAttribute("aria-activedescendant", option.id || (option.id = `${panel.id}-${option.dataset.time}`));
    }

    function open(): void {
        if (!panel.hidden) return;
        panel.hidden = false;
        input.setAttribute("aria-expanded", "true");
        highlight(panel.querySelector<HTMLButtonElement>(".timepick__opt--on") ?? all()[0]);
    }

    function close(): void {
        if (panel.hidden) return;
        panel.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
    }

    function choose(option: HTMLButtonElement): void {
        all().forEach((el) => {
            el.setAttribute("aria-selected", "false");
            el.classList.remove("timepick__opt--on");
        });
        option.setAttribute("aria-selected", "true");
        option.classList.add("timepick__opt--on");

        input.dataset.time = option.dataset.time;
        input.value = option.textContent ?? "";
        close();
        input.focus();
        onChange?.();
    }

    function clear(): void {
        all().forEach((el) => {
            el.setAttribute("aria-selected", "false");
            el.classList.remove("timepick__opt--on");
        });
        delete input.dataset.time;
        input.value = "";
        onChange?.();
    }

    function step(by: number): void {
        const options = all();
        const from = active ? options.indexOf(active) : -1;
        const next = Math.min(options.length - 1, Math.max(0, from + by));
        highlight(options[next]);
    }

    input.addEventListener("click", () => (panel.hidden ? open() : close()));

    input.addEventListener("keydown", (event) => {
        switch (event.key) {
            case "ArrowDown":
            case "ArrowUp":
                event.preventDefault();
                if (panel.hidden) open();
                else step(event.key === "ArrowDown" ? 1 : -1);
                break;
            case "Enter":
            case " ":
                event.preventDefault();
                if (panel.hidden) open();
                else if (active) choose(active);
                break;
            case "Escape":
                close();
                break;
            case "Backspace":
            case "Delete":
                event.preventDefault();
                clear();
                close();
                break;
        }
    });

    // Keeps focus in the input, so picking an option does not fire focusout
    // and close the panel before the click lands.
    panel.addEventListener("mousedown", (event) => event.preventDefault());

    panel.addEventListener("click", (event) => {
        const option = (event.target as HTMLElement).closest<HTMLButtonElement>(".timepick__opt");
        if (option) choose(option);
    });

    // Closes on a click elsewhere and on tabbing away, without a document listener.
    wrap.addEventListener("focusout", (event) => {
        if (!wrap.contains(event.relatedTarget as Node | null)) close();
    });
}
