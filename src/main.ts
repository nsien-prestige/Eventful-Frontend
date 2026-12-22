// Fonts are self-hosted so no visitor data reaches Google.
// opsz builds, to match the optical sizing the design was drawn with.
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource-variable/dm-sans/opsz.css";
import "./styles/global.css";
import { router } from "./router";
import { installNavigation } from "./utils/navigation";

installNavigation();

document.addEventListener("DOMContentLoaded", () => {
    router();
});
