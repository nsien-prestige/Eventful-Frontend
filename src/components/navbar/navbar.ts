import "./navbar.css";
import { navigate } from "../../router";
import { getCurrentUserProfile, isCreator, isTokenValid, logout } from "../../utils/auth";
import { escapeHtml } from "../../utils/escapeHtml";

// The navbar re-renders on every route change. Its document-level listeners
// are torn down here so they don't pile up across navigations.
let documentListeners: AbortController | null = null;

/** The router calls this on routes that render no navbar. */
export function teardownNavbar() {
    documentListeners?.abort();
    documentListeners = null;
}

export function renderNavbar(root: HTMLElement) {
    teardownNavbar();
    documentListeners = new AbortController();

    const nav = document.createElement("header");
    const path = window.location.pathname;

    nav.className = "nav";
    nav.innerHTML = isTokenValid() ? renderLoggedInNavbar(path) : renderLoggedOutNavbar(path);

    root.appendChild(nav);

    setupProfileMenu(documentListeners.signal);
    setupLogout();
}

function renderBrand() {
    return `
        <a class="brand t-brand" href="/" aria-label="Eventful home">
            <span>Event</span><span class="c-accent">ful</span>
        </a>
    `;
}

/** `/create` also owns `/create/new`, and the brand owns `/`. */
function isActive(route: string, path: string) {
    return path === route || (route !== "/" && path.startsWith(`${route}/`));
}

function navLink(label: string, route: string, path: string) {
    const active = isActive(route, path) ? " nav__link--active" : "";
    const current = active ? ' aria-current="page"' : "";
    return `<a class="nav__link t-nav${active}" href="${route}"${current}>${label}</a>`;
}

function renderLoggedOutNavbar(path: string) {
    return `
        <div class="nav__inner">
            ${renderBrand()}

            <nav class="nav__links" aria-label="Primary">
                ${navLink("Home", "/", path)}
                ${navLink("Explore", "/explore", path)}
                ${navLink("For creators", "/create", path)}
            </nav>

            <div class="nav__actions">
                <a class="t-nav nav__login" href="/login">Log in</a>
                <a class="btn" href="/create">Create event</a>
            </div>
        </div>
    `;
}

function renderLoggedInNavbar(path: string) {
    const profile = getCurrentUserProfile();
    const displayName = escapeHtml(profile?.displayName || "Eventful User");
    const initials = escapeHtml(profile?.initials || "EU");
    const email = escapeHtml(profile?.email || "");

    return `
        <div class="nav__inner">
            ${renderBrand()}

            <nav class="nav__links" aria-label="Primary">
                ${navLink("Explore", "/explore", path)}
                ${isCreator() ? navLink("My events", "/my-events", path) : ""}
                ${isCreator() ? navLink("Dashboard", "/dashboard", path) : ""}
                ${navLink("Create", "/create", path)}
            </nav>

            <div class="nav__actions">
                <div class="profile-wrap">
                    <button
                        class="profile-trigger"
                        id="profileTrigger"
                        type="button"
                        aria-expanded="false"
                        aria-haspopup="true"
                    >
                        <span class="avatar">${initials}</span>
                        <span class="profile-text t-nav">${displayName}</span>
                        <svg class="profile-chevron" width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
                            <path d="M1 1.5 6 6.5l5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        </svg>
                    </button>

                    <nav class="profile-menu menu" id="profileMenu" aria-label="Account">
                        <div class="profile-menu__head">
                            <p class="t-h4">${displayName}</p>
                            ${email ? `<p class="t-sm c-muted">${email}</p>` : ""}
                        </div>
                        <button class="menu__item menu__item--danger" id="logoutBtn" type="button">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M15 17l5-5-5-5M20 12H9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M12 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                            </svg>
                            Logout
                        </button>
                    </nav>
                </div>
            </div>
        </div>
    `;
}

function setupProfileMenu(signal: AbortSignal) {
    const trigger = document.getElementById("profileTrigger");
    const menu = document.getElementById("profileMenu");
    if (!trigger || !menu) return;

    const wrap = trigger.closest(".profile-wrap")!;

    const setOpen = (open: boolean) => {
        menu.classList.toggle("show", open);
        trigger.setAttribute("aria-expanded", String(open));
    };

    trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        setOpen(!menu.classList.contains("show"));
    });

    document.addEventListener("click", () => setOpen(false), { signal });

    document.addEventListener(
        "keydown",
        (event) => {
            if (event.key !== "Escape" || !menu.classList.contains("show")) return;

            setOpen(false);
            trigger.focus();
        },
        { signal }
    );

    // Tabbing out of the menu closes it, the same as clicking away.
    wrap.addEventListener("focusout", (event) => {
        const next = (event as FocusEvent).relatedTarget as Node | null;
        if (!next || !wrap.contains(next)) setOpen(false);
    });
}

function setupLogout() {
    const logoutButton = document.getElementById("logoutBtn");
    if (!logoutButton) return;

    logoutButton.addEventListener("click", () => {
        logout();
        navigate("/login");
    });
}
