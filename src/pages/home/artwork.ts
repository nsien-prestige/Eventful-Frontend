// The approved design draws each card's artwork as flat ink-and-vermilion
// geometry. Events carry no image of their own in most cases, so one of these
// stands in.
const ARTWORKS = [
    `<rect width="640" height="190" fill="var(--ink)"/><g fill="none" stroke="var(--accent)" stroke-width="3"><circle cx="320" cy="196" r="60"/><circle cx="320" cy="196" r="105"/><circle cx="320" cy="196" r="150"/></g><circle cx="320" cy="62" r="26" fill="var(--paper)"/>`,
    `<rect width="640" height="190" fill="var(--ink)"/><g fill="var(--accent)"><circle cx="170" cy="58" r="20"/><circle cx="320" cy="58" r="10"/><circle cx="470" cy="58" r="20"/><circle cx="170" cy="140" r="10"/><circle cx="320" cy="140" r="20"/><circle cx="470" cy="140" r="10"/></g><rect y="94" width="640" height="2" fill="var(--paper)"/>`,
    `<rect width="640" height="190" fill="var(--ink)"/><path d="M110 156 200 116 270 130 350 62 530 36" fill="none" stroke="var(--accent)" stroke-width="4"/><g fill="var(--paper)"><circle cx="200" cy="116" r="7"/><circle cx="350" cy="62" r="7"/></g>`,
    `<rect width="640" height="190" fill="var(--ink)"/><path d="M320 18 460 190H180Z" fill="var(--accent)"/><rect x="300" y="0" width="40" height="20" fill="var(--paper)"/>`,
    `<rect width="640" height="190" fill="var(--ink)"/><g fill="var(--paper)"><rect x="203" y="124" width="34" height="42"/><rect x="253" y="98" width="34" height="68"/><rect x="303" y="72" width="34" height="94"/></g><g fill="var(--accent)"><rect x="353" y="44" width="34" height="122"/><rect x="403" y="104" width="34" height="62"/></g><path d="M0 166h640" stroke="var(--paper)" stroke-width="2"/>`,
    `<rect width="640" height="190" fill="var(--ink)"/><g stroke="var(--paper)" stroke-width="4"><path d="M100 210 310 -20"/><path d="M180 210 390 -20"/></g><path d="M250 210 460 -20" stroke="var(--accent)" stroke-width="22"/>`,
];

/** By position, so the six cards on screen each get a different artwork, as in the design. */
export function artworkAt(index: number) {
    return `<svg viewBox="0 0 640 190" width="640" height="190" aria-hidden="true">${ARTWORKS[index % ARTWORKS.length]}</svg>`;
}
