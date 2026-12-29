/* --------------------------------------------------
   LEARNSPHERE THEME SWITCHER
   The selected theme is shared across all pages and saved in localStorage.
-------------------------------------------------- */

(() => {
    "use strict";

    const root = document.documentElement;
    const toggleButton = document.getElementById("theme-toggle");
    const toggleIcon = document.getElementById("theme-toggle-icon");
    const toggleLabel = document.getElementById("theme-toggle-label");
    const storageKey = "learnsphere-theme";

    function getSavedTheme() {
        try {
            return localStorage.getItem(storageKey) === "dark" ? "dark" : "light";
        } catch (error) {
            return root.dataset.theme === "dark" ? "dark" : "light";
        }
    }

    function applyTheme(theme, save = true) {
        const selectedTheme = theme === "dark" ? "dark" : "light";
        root.setAttribute("data-theme", selectedTheme);

        if (save) {
            try {
                localStorage.setItem(storageKey, selectedTheme);
            } catch (error) {
                // The theme still works for the current page if storage is unavailable.
            }
        }

        const darkModeIsActive = selectedTheme === "dark";

        if (toggleButton) {
            toggleButton.setAttribute("aria-pressed", String(darkModeIsActive));
            toggleButton.setAttribute(
                "aria-label",
                darkModeIsActive
                    ? "Theme is dark. Switch to light mode"
                    : "Theme is light. Switch to dark mode"
            );
            toggleButton.setAttribute(
                "title",
                darkModeIsActive ? "Switch to light mode" : "Switch to dark mode"
            );
        }

        if (toggleIcon) {
            toggleIcon.className = darkModeIsActive
                ? "bi bi-sun-fill"
                : "bi bi-moon-stars-fill";
        }

        if (toggleLabel) {
            toggleLabel.textContent = darkModeIsActive ? "Light mode" : "Dark mode";
        }
    }

    // Synchronize the dashboard control with the theme set in the document head.
    applyTheme(getSavedTheme(), false);

    if (toggleButton) {
        toggleButton.addEventListener("click", () => {
            const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
            applyTheme(nextTheme);
        });
    }
})();
