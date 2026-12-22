import { navigate } from "../../router";
import { signup } from "../../api/auth.api";
import { showMessage } from "../../components/notify/notify";

const MIN_PASSWORD_LENGTH = 6;

type FieldName = "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

const WARNING_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2.2"/><path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;

export function renderSignup() {
    const app = document.getElementById("app")!;

    app.innerHTML = `
        <div class="page signup">
            <div class="auth">
                <div class="stack">
                    <a class="t-brand" href="/">Event<span class="c-accent">ful</span></a>

                    <form class="auth__card stack" novalidate>
                        <div class="stack">
                            <h1 class="t-h3">Create Account</h1>
                            <p class="t-body c-muted">Join Eventful today</p>
                        </div>

                        <div class="alert alert--error" id="signup-alert" role="alert" hidden>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 3 1.5 21h21L12 3Z" stroke="currentColor" stroke-width="2"/>
                                <path d="M12 9.5v5M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                            <div class="stack">
                                <p class="t-h4">We couldn&rsquo;t create your account</p>
                                <p class="t-sm c-second" id="signup-alert-detail"></p>
                            </div>
                        </div>

                        <div class="field">
                            <label class="field__label" for="signup-email">Email</label>
                            <div class="field__control">
                                <input id="signup-email" type="email" autocomplete="email"
                                    placeholder="you@example.com" required>
                            </div>
                            <p class="field__error" id="signup-email-error" hidden>
                                ${WARNING_ICON}
                                <span><span data-message></span> <a href="/login" hidden>Log in instead.</a></span>
                            </p>
                        </div>

                        <div class="field">
                            <label class="field__label" for="signup-password">Password</label>
                            <div class="field__control">
                                <input id="signup-password" type="password" autocomplete="new-password"
                                    placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;" required
                                    minlength="${MIN_PASSWORD_LENGTH}" aria-describedby="signup-password-help">
                            </div>
                            <p class="field__error" id="signup-password-error" hidden>
                                ${WARNING_ICON}<span data-message></span>
                            </p>
                            <p class="field__help" id="signup-password-help">At least ${MIN_PASSWORD_LENGTH} characters.</p>
                        </div>

                        <button class="btn btn--lg btn--block" type="submit">Sign Up</button>

                        <p class="t-body c-second">Already have an account? <a href="/login">Log in</a></p>
                    </form>
                </div>
            </div>
        </div>
    `;

    const form = app.querySelector<HTMLFormElement>("form")!;
    const inputs: Record<FieldName, HTMLInputElement> = {
        email: form.querySelector<HTMLInputElement>("#signup-email")!,
        password: form.querySelector<HTMLInputElement>("#signup-password")!,
    };
    const alertBox = form.querySelector<HTMLElement>("#signup-alert")!;
    const alertDetail = form.querySelector<HTMLElement>("#signup-alert-detail")!;
    const loginLink = form.querySelector<HTMLElement>("#signup-email-error a")!;
    const submit = form.querySelector<HTMLButtonElement>("button[type=submit]")!;

    const isMarked = (field: FieldName) => inputs[field].hasAttribute("aria-invalid");

    /** Shows or clears one field's message. `null` clears it. */
    function setFieldError(field: FieldName, message: string | null) {
        const input = inputs[field];
        const errorId = `signup-${field}-error`;
        const error = form.querySelector<HTMLElement>("#" + errorId)!;
        const showing = message !== null;

        input.closest(".field")!.classList.toggle("field--error", showing);
        error.hidden = !showing;
        error.querySelector("[data-message]")!.textContent = message ?? "";
        if (field === "email") loginLink.hidden = true;

        // A hidden message describes nothing, so its id is linked only while it shows.
        // The password help text is always there to describe.
        const describedBy = [
            showing ? errorId : "",
            field === "password" ? "signup-password-help" : "",
        ].filter(Boolean).join(" ");

        if (describedBy) input.setAttribute("aria-describedby", describedBy);
        else input.removeAttribute("aria-describedby");

        if (showing) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
    }

    /**
     * Puts the whole form in the state the given errors describe.
     * `summary` replaces the counted line when the failure belongs to no field.
     */
    function show(errors: FieldErrors, summary?: string) {
        setFieldError("email", errors.email ?? null);
        setFieldError("password", errors.password ?? null);

        const count = Object.keys(errors).length;
        alertBox.hidden = count === 0 && !summary;
        alertDetail.textContent =
            summary ?? (count === 1 ? "One field needs attention." : "Two fields need attention.");
    }

    /** What the form can see for itself. Empty means it is ready to send. */
    function validate(): FieldErrors {
        const errors: FieldErrors = {};
        const { email, password } = inputs;

        if (!email.value.trim()) errors.email = "Enter your email address.";
        else if (!email.checkValidity()) errors.email = "That email address is not valid.";

        const length = password.value.length;
        if (length === 0) {
            errors.password = "Enter a password.";
        } else if (length < MIN_PASSWORD_LENGTH) {
            errors.password = `That password is ${length} ${
                length === 1 ? "character" : "characters"
            }. Use at least ${MIN_PASSWORD_LENGTH}.`;
        }

        return errors;
    }

    // Leaving a field marked invalid while the user fixes it keeps the red
    // state, and a screen reader keeps reading an error that no longer applies.
    for (const field of Object.keys(inputs) as FieldName[]) {
        inputs[field].addEventListener("input", () => {
            if (!isMarked(field)) return;
            setFieldError(field, null);
            alertBox.hidden = !isMarked("email") && !isMarked("password");
        });
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (submit.disabled) return;

        const errors = validate();
        if (Object.keys(errors).length > 0) {
            show(errors);
            inputs[errors.email ? "email" : "password"].focus();
            return;
        }

        show({});
        submit.disabled = true;
        submit.textContent = "Creating account…";

        try {
            const data = await signup(inputs.email.value.trim(), inputs.password.value);
            localStorage.setItem("token", data.access_token);
            showMessage("Account created", "success");
            navigate("/");
        } catch (err) {
            // auth.api throws the response body as the message, so the cases can
            // only be told apart by its text.
            const reason = String(err);

            if (/already in use/i.test(reason)) {
                show({ email: "That email is already registered." });
                loginLink.hidden = false;
                inputs.email.focus();
            } else if (/email/i.test(reason)) {
                // The browser accepts addresses the API's stricter check rejects.
                show({ email: "That email address is not valid." });
                inputs.email.focus();
            } else {
                show({}, "Something went wrong. Please try again.");
            }
        } finally {
            submit.disabled = false;
            submit.textContent = "Sign Up";
        }
    });
}
