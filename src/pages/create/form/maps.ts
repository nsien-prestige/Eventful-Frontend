/// <reference types="google.maps" />

/**
 * Google Places autocomplete on the venue field, so the address an organizer
 * types resolves to a real place.
 *
 * The key comes from the environment only. A browser Maps key is public once
 * it ships, so a literal here would be an unrotatable key in version control;
 * with no key set the venue field stays a plain address box.
 */
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;

let loading: Promise<void> | null = null;
let autocomplete: google.maps.places.Autocomplete | null = null;

/**
 * Drops the autocomplete from the previous visit. Google hangs its suggestion
 * list off `<body>`, where the router never looks, so one would be left behind
 * on every render.
 */
export function teardownVenueLookup(): void {
    if (autocomplete) {
        window.google?.maps?.event.clearInstanceListeners(autocomplete);
        autocomplete = null;
    }

    document.querySelectorAll(".pac-container").forEach((el) => el.remove());
}

export function setupVenueLookup(): void {
    if (!MAPS_KEY) return;

    if (window.google?.maps?.places) {
        attach();
        return;
    }

    // One script tag however often the page is rendered.
    loading ??= new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places`;
        script.async = true;
        script.addEventListener("load", () => resolve());
        script.addEventListener("error", () => resolve());
        document.head.appendChild(script);
    });

    void loading.then(attach);
}

function attach(): void {
    const input = document.getElementById("locationSearch") as HTMLInputElement | null;
    // The script's error handler resolves too, so the global may never exist.
    if (!input?.isConnected || !window.google?.maps?.places) return;

    // Google appends a suggestion list to <body> per Autocomplete and never
    // takes it away. It appears during or after construction, so take the list
    // of old ones first and drop them once the new one exists.
    const stale = Array.from(document.querySelectorAll(".pac-container"));

    const places = new google.maps.places.Autocomplete(input, {
        fields: ["formatted_address", "name"],
    });
    autocomplete = places;
    stale.forEach((el) => el.remove());

    places.addListener("place_changed", () => {
        const place = places.getPlace();
        const address = place.formatted_address ?? place.name;
        if (address) input.value = address;
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}
