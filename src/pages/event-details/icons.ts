/** Inline icons used across the event details page. They take their colour
 *  from the element they sit in, so no icon carries its own palette. */

const STROKE = `fill="none" stroke="currentColor" stroke-width="1.8"`;

export function bookmarkIcon(filled = false): string {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8">
        <path d="M6 3h12v18l-6-5-6 5V3Z" stroke-linejoin="round"/></svg>`;
}

export function shareIcon(): string {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" ${STROKE}>
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2"/></svg>`;
}

export function bellIcon(size = 16): string {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" ${STROKE}>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>`;
}

export function messageIcon(): string {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" ${STROKE}>
        <path d="M4 5h16v12H8l-4 4V5Z" stroke-linejoin="round"/></svg>`;
}

export function checkIcon(): string {
    return `<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3">
        <path d="M20 6 9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function closeIcon(): string {
    return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round"/></svg>`;
}

export function ticketIcon(): string {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" ${STROKE}>
        <rect x="3" y="7" width="18" height="11"/><path d="M8 7v11M16 7v11"/></svg>`;
}
