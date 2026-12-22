/** Number and date formatting for the event details page. */

export function formatNaira(amount: number): string {
    return `\u20A6${amount.toLocaleString("en-NG")}`;
}

/** The approved design prints dates day-first ("Saturday, 19 December 2026")
 *  and times in 12-hour form ("8:00 PM"), so each uses the locale that
 *  produces that shape regardless of the visitor's own locale. */
const DATE_LOCALE = "en-GB";
const TIME_LOCALE = "en-US";

function toDate(value: string | undefined | null): Date | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | undefined | null): string {
    const date = toDate(value);
    if (!date) return "";
    return date.toLocaleDateString(DATE_LOCALE, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

export function formatShortDate(value: string | undefined | null): string {
    const date = toDate(value);
    if (!date) return "";
    return date.toLocaleDateString(DATE_LOCALE, {
        weekday: "short",
        day: "numeric",
        month: "short",
    });
}

export function formatTime(value: string | undefined | null): string {
    const date = toDate(value);
    if (!date) return "";
    return date.toLocaleTimeString(TIME_LOCALE, {
        hour: "numeric",
        minute: "2-digit",
    });
}

/** Agenda times arrive as free text. A bare "19:00" is shown in the
 *  12-hour form the design uses; anything else is left as written. */
export function formatClock(value: string): string {
    const text = value.trim();
    const match = /^(\d{1,2}):(\d{2})$/.exec(text);
    if (!match) return text;

    const hours = Number(match[1]);
    if (hours > 23) return text;

    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${match[2]} ${hours < 12 ? "AM" : "PM"}`;
}
