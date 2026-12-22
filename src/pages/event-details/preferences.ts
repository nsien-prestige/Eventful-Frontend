/** Per-event reminder and notification choices. They are the visitor's own
 *  settings, kept in this browser; the API has no endpoint for them yet. */

const REMINDERS_KEY = "eventful:reminders";
const NOTIFICATIONS_KEY = "eventful:notifications";

function readStore<T>(key: string): Record<string, T> {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "{}");
        return parsed !== null && typeof parsed === "object" ? parsed as Record<string, T> : {};
    } catch {
        return {};
    }
}

/** Storage is unavailable in private windows and when the quota is full.
 *  The choice is then not kept, but the page must not break over it. */
function writeStore<T>(key: string, store: Record<string, T>): void {
    try {
        localStorage.setItem(key, JSON.stringify(store));
    } catch {
        // Nothing to recover: the setting simply is not remembered.
    }
}

export function getReminders(publicId: string): string[] {
    const stored = readStore<string[]>(REMINDERS_KEY)[publicId];
    return Array.isArray(stored) ? stored : [];
}

export function setReminders(publicId: string, timings: string[]): void {
    const store = readStore<string[]>(REMINDERS_KEY);
    store[publicId] = timings;
    writeStore(REMINDERS_KEY, store);
}

export function getNotification(publicId: string, option: string): boolean {
    return Boolean(readStore<Record<string, boolean>>(NOTIFICATIONS_KEY)[publicId]?.[option]);
}

export function setNotification(publicId: string, option: string, enabled: boolean): void {
    const store = readStore<Record<string, boolean>>(NOTIFICATIONS_KEY);
    store[publicId] = { ...store[publicId], [option]: enabled };
    writeStore(NOTIFICATIONS_KEY, store);
}
