(function() {
    const root = document.documentElement;
    try {
        if (window.localStorage.getItem("dvlence-language") === "en") root.lang = "en";
    } catch {
        // Keep the default Polish content when storage is unavailable.
    }

    if (root.dataset.page === "beats") return;

    // Fail open if script.js fails or stalls before starting the intro.
    const reveal = function() {
        root.removeAttribute("data-intro-pending");
    };
    window.setTimeout(reveal, 5000);
    window.addEventListener("DOMContentLoaded", function() {
        if (root.dataset.introPending === "script") reveal();
    }, { once: true });
    root.dataset.introPending = "script";
})();
