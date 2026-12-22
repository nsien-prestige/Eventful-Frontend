import { renderHomePage } from "./pages/home/home";
import { renderLogin } from "./pages/login/login";
import { renderSignup } from "./pages/signup/signup";
import { renderNavbar, teardownNavbar } from "./components/navbar/navbar";
import { renderFooter } from "./components/footer/footer";
import { renderExplore } from "./pages/explore/explore";
import { renderCreateLanding } from "./pages/create/createLanding";
import { isLoggedIn, isTokenValid, logout, requireAuth } from "./utils/auth";
import { closeDeleteModal } from "./components/confirm-delete/confirmDelete";
import { renderMyEvents } from "./pages/my-events/my-events";
import { renderEventDetails } from "./pages/event-details/event-details";
import { renderCreateEventPage } from "./pages/create/createEventPage";
import { renderDashboard } from "./pages/dashboard/dashboard";
import { renderPaymentCallback } from "./pages/payment-callback/paymentCallback";

interface Route {
    render: () => void;
    /** The approved design puts the footer on the browsing pages only. */
    footer?: boolean;
    navbar?: boolean;
    protected?: boolean;
}

const HOME: Route = { render: renderHomePage, footer: true, navbar: true };

const routes: Record<string, Route> = {
    "/": HOME,
    "/login": { render: renderLogin },
    "/signup": { render: renderSignup },
    "/explore": { render: renderExplore, footer: true, navbar: true },
    "/create": { render: renderCreateLanding, footer: true, navbar: true },
    "/my-events": { render: renderMyEvents, navbar: true, protected: true },
    "/dashboard": { render: renderDashboard, navbar: true, protected: true },
    "/create/new": { render: renderCreateEventPage, navbar: true, protected: true },
    "/payment/callback": { render: renderPaymentCallback },
};

const authRoutes = ["/login", "/signup"];

/** Event details is the one route with an id in the path. */
function eventDetailsRoute(path: string): Route | null {
    if (!path.startsWith("/event/")) return null;

    const publicId = path.split("/event/")[1];
    if (!publicId) return null;

    return {
        render: () => renderEventDetails(publicId),
        footer: true,
        navbar: true,
    };
}

export function navigate(path: string) {
    window.history.pushState({}, "", path);
    // Only here, not in router(): popstate keeps the browser's own scroll
    // restoration, so Back returns you to where you were.
    window.scrollTo(0, 0);
    router();
}

export function router() {
    const path = window.location.pathname;

    // An expired token is worse than none: it renders a signed-in navbar for a
    // session every API call rejects. Clear it once, here, before anything reads it.
    if (isLoggedIn() && !isTokenValid()) logout();

    const app = document.getElementById("app")!;
    const navbarRoot = document.getElementById("navbar")!;
    const footerRoot = document.getElementById("footer")!;

    app.innerHTML = "";
    navbarRoot.innerHTML = "";
    footerRoot.innerHTML = "";
    // The delete dialog lives on <body>, so clearing #app does not remove it.
    closeDeleteModal();

    // An unknown path falls back to home, chrome included.
    const route = eventDetailsRoute(path) || routes[path] || HOME;

    if (route.protected && !requireAuth()) return;

    // Validity, not mere presence: an expired token must not lock /login away.
    if (authRoutes.includes(path) && isTokenValid()) {
        const redirectTo = sessionStorage.getItem("redirectAfterLogin") || "/";
        sessionStorage.removeItem("redirectAfterLogin");
        navigate(redirectTo);
        return;
    }

    if (route.navbar) renderNavbar(navbarRoot);
    else teardownNavbar();

    if (route.footer) renderFooter(footerRoot);

    route.render();
}

window.addEventListener("popstate", router);
