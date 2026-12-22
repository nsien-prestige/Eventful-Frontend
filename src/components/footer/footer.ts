import "./footer.css";
import { isCreator, isTokenValid } from "../../utils/auth";

interface FooterLink {
    label: string;
    route: string;
}

interface FooterColumn {
    heading: string;
    links: FooterLink[];
}

/** Only links the visitor can actually follow, so none of them dead-ends. */
function columnsFor(loggedIn: boolean, creator: boolean): FooterColumn[] {
    const discover: FooterLink[] = [{ label: "Explore events", route: "/explore" }];
    if (loggedIn && creator) discover.push({ label: "My events", route: "/my-events" });

    // /dashboard is CREATOR-only on the backend, so a non-creator following
    // this link would land on a 403 rendered as a sign-in error.
    const create: FooterLink[] = loggedIn
        ? [
              { label: "Create an event", route: "/create/new" },
              ...(creator ? [{ label: "Creator dashboard", route: "/dashboard" }] : []),
          ]
        : [{ label: "For creators", route: "/create" }];

    const columns: FooterColumn[] = [
        { heading: "Discover", links: discover },
        { heading: "Create", links: create },
    ];

    if (!loggedIn) {
        columns.push({
            heading: "Account",
            links: [
                { label: "Log in", route: "/login" },
                { label: "Sign up", route: "/signup" },
            ],
        });
    }

    return columns;
}

export function renderFooter(root: HTMLElement) {
    const footer = document.createElement("footer");
    footer.className = "foot";

    footer.innerHTML = `
        <div class="shell">
            <div class="foot__cols">
                <div class="foot__col foot__col--brand">
                    <div class="t-brand"><span>Event</span><span class="c-accent">ful</span></div>
                    <p class="t-body c-muted foot__blurb">Event discovery and ticketing for Nigerian cities.</p>
                </div>
                ${columnsFor(isTokenValid(), isCreator()).map(renderColumn).join("")}
            </div>
            <div class="foot__base">
                <span>© ${new Date().getFullYear()} Eventful</span>
                <span>Lagos · Abuja · Port Harcourt</span>
            </div>
        </div>
    `;

    // The links are real hrefs; utils/navigation.ts keeps them in the app.
    root.appendChild(footer);
}

function renderColumn({ heading, links }: FooterColumn) {
    return `
        <div class="foot__col">
            <h4>${heading}</h4>
            <ul>
                ${links.map((l) => `<li><a href="${l.route}">${l.label}</a></li>`).join("")}
            </ul>
        </div>
    `;
}
