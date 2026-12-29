document.addEventListener("DOMContentLoaded", () => {

    const registerForm = document.querySelector(
        'form[action="/register"]'
    );

    if (!registerForm) {
        return;
    }

    const passwordInput = registerForm.querySelector("#password");
    const confirmationInput = registerForm.querySelector("#confirmation");

    if (!passwordInput || !confirmationInput) {
        console.error("Registration form fields could not be found.");
        return;
    }

    function validatePasswordConfirmation() {
        if (passwordInput.value !== confirmationInput.value) {
            confirmationInput.setCustomValidity("Passwords do not match.");
        } else {
            confirmationInput.setCustomValidity("");
        }
    }

    passwordInput.addEventListener("input", validatePasswordConfirmation);
    confirmationInput.addEventListener("input", validatePasswordConfirmation);

    registerForm.addEventListener("submit", (event) => {

        validatePasswordConfirmation();

        if (!registerForm.checkValidity()) {
            event.preventDefault();
            registerForm.reportValidity();
        }

    });

});
