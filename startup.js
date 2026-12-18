(function() {
    const root = document.documentElement;
    try {
        if (window.localStorage.getItem("dvlence-language") === "en") root.lang = "en";
    } catch {
        // Keep the default Polish content when storage is unavailable.
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Fail open if script.js fails or stalls before starting the intro.
    const reveal = function() {
        root.removeAttribute("data-intro-pending");
    };
    const timeout = window.setTimeout(reveal, 5000);
    window.addEventListener("DOMContentLoaded", function() {
        window.clearTimeout(timeout);
        reveal();
    }, { once: true });
    root.setAttribute("data-intro-pending", "");
})();
