import "./login.css";
import { navigate } from "../../router";
import { login } from "../../api/auth.api";

/**
 * A stored redirect must stay on this site. Resolving it against our own origin
 * is what catches "//host" and the whitespace tricks the URL parser strips.
 */
function safeRedirect(stored: string | null): string {
    if (!stored) return "/";

    const url = new URL(stored, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : "/";
}

export function renderLogin() {
    const app = document.getElementById("app")!;

    app.innerHTML = `
        <div class="page login">
            <div class="auth">
                <div class="stack login__stack">
                    <a class="t-brand login__brand" href="/">Event<span class="c-accent">ful</span></a>

                    <form class="auth__card stack login__form" id="login-form">
                        <div class="stack login__head">
                            <h1 class="t-h3">Welcome Back</h1>
                            <p class="t-body c-muted">Login to your account</p>
                        </div>

                        <!-- The API cannot tell a wrong email from a wrong password, and
                             naming one would reveal whether the account exists — so one
                             message covers both fields and neither field is blamed. -->
                        <div class="alert alert--error login__alert" id="login-alert" role="alert" hidden>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2"/>
                                <path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                            <div class="stack login__alert-text">
                                <p class="t-h4">Email or password is incorrect</p>
                                <p class="t-sm c-second">Check both and try again.</p>
                            </div>
                        </div>

                        <div class="field">
                            <label class="field__label" for="login-email">Email</label>
                            <div class="field__control">
                                <input id="login-email" type="email" autocomplete="email" placeholder="you@example.com" required>
                            </div>
                        </div>

                        <div class="field">
                            <label class="field__label" for="login-password">Password</label>
                            <div class="field__control">
                                <input id="login-password" type="password" autocomplete="current-password" placeholder="••••••••" required>
                            </div>
                            <p class="field__error" id="login-error" hidden>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2.2"/>
                                    <path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                                </svg>
                                We can’t match this email and password.
                            </p>
                        </div>

                        <button class="btn btn--lg btn--block" id="login-submit" type="submit">Login</button>

                        <p class="t-body c-second login__switch">Don’t have an account? <a href="/signup">Sign up</a></p>
                    </form>
                </div>
            </div>
        </div>
    `;

    const form = app.querySelector<HTMLFormElement>("#login-form")!;
    const email = app.querySelector<HTMLInputElement>("#login-email")!;
    const password = app.querySelector<HTMLInputElement>("#login-password")!;
    const submit = app.querySelector<HTMLButtonElement>("#login-submit")!;
    const alertBox = app.querySelector<HTMLElement>("#login-alert")!;
    const fieldError = app.querySelector<HTMLElement>("#login-error")!;

    function showError(shown: boolean) {
        alertBox.hidden = !shown;
        fieldError.hidden = !shown;
        for (const input of [email, password]) {
            input.setAttribute("aria-invalid", String(shown));
            input.closest(".field")!.classList.toggle("field--error", shown);
            // A referenced element is read out even while hidden, so point at it only now.
            if (shown) input.setAttribute("aria-describedby", "login-error");
            else input.removeAttribute("aria-describedby");
        }
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        // A second submit while the first is in flight spends another attempt
        // against the API's rate limit.
        if (submit.disabled) return;

        showError(false);
        submit.disabled = true;

        let token: string;
        try {
            token = (await login(email.value, password.value)).access_token;
        } catch {
            // What the person typed stays in the fields, as the approved design shows.
            showError(true);
            return;
        } finally {
            submit.disabled = false;
        }

        // Outside the try: a failure from here on is not a credentials problem
        // and must not be reported as one.
        localStorage.setItem("token", token);

        const redirectTo = safeRedirect(sessionStorage.getItem("redirectAfterLogin"));
        sessionStorage.removeItem("redirectAfterLogin");
        navigate(redirectTo);
    });
}
