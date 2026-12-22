import { navigate } from "../router";

/**
 * One delegated click listener for the whole app, installed once from main.ts.
 * Pages and components only write the markup:
 *
 *   <a href="/explore">          preferred — middle-click and "open in new tab" work
 *   <button data-route="/explore">
 *   <button data-scroll-target="section-id">
 *
 * Because it is delegated, markup rendered at any time is handled, with no
 * per-render wiring and no ordering between the navbar, the footer and the page.
 */
export function installNavigation() {
    document.addEventListener("click", (event) => {
        // A page handled it itself, or it is a new-tab / middle click.
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const target = event.target as HTMLElement | null;
        if (!target) return;

        const scroller = target.closest<HTMLElement>("[data-scroll-target]");
        if (scroller) {
            const section = document.getElementById(scroller.dataset.scrollTarget!);
            if (section) {
                event.preventDefault();
                section.scrollIntoView({ behavior: "smooth", block: "start" });
            }
            return;
        }

        const route =
            target.closest<HTMLElement>("[data-route]")?.dataset.route ??
            target.closest<HTMLAnchorElement>('a[href^="/"]:not([target])')?.getAttribute("href");

        // "//example.com" also starts with a slash, and is another site.
        if (!route || route.startsWith("//")) return;

        event.preventDefault();
        navigate(route);
    });
}
