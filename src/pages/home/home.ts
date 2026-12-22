import "./home.css";
import { navigate } from "../../router";
import { citiesOf, loadUpcomingEvents, type HomeEvent } from "./home-data";
import { cityOptions, heroSection } from "./sections/hero";
import { upcomingError, upcomingList, upcomingSection } from "./sections/upcoming";
import { howItWorksSection } from "./sections/how-it-works";
import { creatorsSection, salesPanel } from "./sections/creators";
import { closingSection } from "./sections/closing";

function wireSearch(form: HTMLFormElement) {
    form.addEventListener("submit", (submitEvent) => {
        submitEvent.preventDefault();

        const data = new FormData(form);
        const params = new URLSearchParams();
        for (const key of ["q", "city"]) {
            const value = String(data.get(key) ?? "").trim();
            if (value) params.set(key, value);
        }

        const query = params.toString();
        navigate(query ? `/explore?${query}` : "/explore");
    });
}

function showEvents(root: HTMLElement, events: HomeEvent[]) {
    root.querySelector("#home-upcoming")!.innerHTML = upcomingList(events);
    root.querySelector("#home-sales")!.innerHTML = salesPanel(events);
    root.querySelector<HTMLSelectElement>("#home-city")!.innerHTML = cityOptions(citiesOf(events));
}

export function renderHomePage() {
    const app = document.getElementById("app")!;

    app.innerHTML = `
        <main class="home">
            ${heroSection()}
            ${upcomingSection()}
            ${howItWorksSection()}
            ${creatorsSection()}
            ${closingSection()}
        </main>
    `;

    const root = app.querySelector<HTMLElement>(".home")!;
    wireSearch(root.querySelector<HTMLFormElement>("#home-find")!);

    // Two arguments, not .catch: a failure while rendering is a bug, not an
    // offline user, and must not be reported as one.
    loadUpcomingEvents().then(
        (events) => showEvents(root, events),
        () => {
            root.querySelector("#home-upcoming")!.innerHTML = upcomingError();
        },
    );
}
