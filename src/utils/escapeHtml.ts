/**
 * Escapes a value for interpolation into an HTML template string.
 * Pages render HTML as strings, so anything that came from an API response,
 * a JWT claim or a URL goes through here first.
 *
 * Non-strings are coerced rather than rejected: a malformed JWT claim should
 * render as text, not throw in the middle of a render.
 */
export function escapeHtml(value: unknown): string {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
