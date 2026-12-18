/* Keep direct links to homepage work and contact and to sections on the beats page. */
try {
    window.history.scrollRestoration = "manual";
} catch (error) {
    console.warn("Unable to disable automatic scroll restoration.", error);
}

window.scrollTo(0, 0);

if (window.location.hash && window.location.hash !== "#contact" && window.location.hash !== "#work" && document.documentElement.dataset.page !== "beats") {
    try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) {
        console.warn("Unable to clear the initial URL fragment.", error);
    }
}

document.addEventListener("DOMContentLoaded", function initializePage() {
    const root = document.documentElement;
    root.dataset.scrollMode = "flow";

    /* Shared elements and section order */

    const isBeatsPage = root.dataset.page === "beats";
    const startId = isBeatsPage ? "top" : "home";
    const contactId = "contact";
    const startHash = "#" + startId;
    const expectedSectionIds = [startId, "about", "services", "work", "testimonials", "faq", contactId];
    const sectionSelector = ".content";
    const layoutSectionSelector = "main > " + sectionSelector;

    // Keep document order for navigation, even when the fullscreen structure is incomplete.
    const sections = Array.from(document.querySelectorAll(sectionSelector));
    const startSection = document.getElementById(startId);

    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    const serviceDialog = document.querySelector("#service-details-dialog");
    const contactEmail = document.querySelector("#contact-email");
    const contactWriteButton = document.querySelector("#contact-write");
    const contactCopyButton = document.querySelector("#contact-copy");
    const naviToggle = document.querySelector(".navi-toggle");
    const languageButtons = document.querySelectorAll(".language-switch button");
    const topButton = document.getElementById("topButton");

    const playbackControls = [];
    const faqItems = [];
    document.querySelectorAll("#faq .faq-item").forEach(function(item) {
        const button = item.querySelector(".faq-question button");
        const answer = item.querySelector(".faq-answer");
        if (!button || !answer) return;
        faqItems.push({ item, button, answer });
    });

    const getHeaderBottom = function() {
        return header ? header.getBoundingClientRect().bottom : 0;
    };
    const getFooterTop = function() {
        return footer ? footer.getBoundingClientRect().top : window.innerHeight;
    };
    const isFullscreen = function() {
        return root.dataset.scrollMode === "fullscreen";
    };

    const motionQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedMotion = function() {
        return motionQuery && motionQuery.matches;
    };

    const isAudioPlaying = function(audio) {
        return !audio.paused && !audio.ended;
    };

    /* Dynamic labels and HTML localization */

    const metaDescription = document.querySelector("meta[name=description]");
    const translations = {
        pl: {
            pageTitle: document.title,
            pageDescription: metaDescription?.content,
            openMenu: "Otwórz menu",
            closeMenu: "Zamknij menu",
            playTrack: "Odtwórz utwór",
            pauseTrack: "Wstrzymaj utwór",
            expandAnswer: "Rozwiń odpowiedź",
            collapseAnswer: "Zwiń odpowiedź",
            showTestimonial: "Pokaż opinię ",
            emailCopied: "Skopiowano adres email: ",
            copyFailed: "Nie udało się skopiować adresu e-mail.",
            contact: {
                required: "Wypełnij to pole.",
                email: "Wpisz poprawny adres e-mail.",
                limit: "Maksymalna liczba znaków: ",
                singleLine: "Wpisz tekst w jednej linii bez znaków sterujących.",
                unavailable: "Wysyłka przez formularz jest tymczasowo niedostępna. Napisz do mnie bezpośrednio przez e-mail.",
                verify: "Poczekaj na zakończenie weryfikacji lub wykonaj wyświetlone zadanie.",
                sending: "Wysyłanie wiadomości…",
                sent: "Wiadomość została wysłana. Dziękuję!",
                failed: "Nie udało się wysłać wiadomości. Spróbuj ponownie lub skontaktuj się ze mną bezpośrednio przez e-mail."
            }
        },
        en: {
            pageTitle: isBeatsPage ? "dvlence | My beats" : "dvlence | Music Production, Mix & Mastering",
            pageDescription: isBeatsPage ? "Listen to my beats." : "Listen to my work and let's collaborate!",
            openMenu: "Open menu",
            closeMenu: "Close menu",
            playTrack: "Play track",
            pauseTrack: "Pause track",
            expandAnswer: "Expand answer",
            collapseAnswer: "Collapse answer",
            showTestimonial: "Show testimonial ",
            emailCopied: "Email address copied: ",
            copyFailed: "Failed to copy email address.",
            contact: {
                required: "Please fill in this field.",
                email: "Enter a valid email address.",
                limit: "Maximum number of characters: ",
                singleLine: "Use a single line without control characters.",
                unavailable: "The contact form is temporarily unavailable. Please email me directly.",
                verify: "Wait for verification to finish or complete the challenge shown.",
                sending: "Sending message…",
                sent: "Your message has been sent. Thank you!",
                failed: "Your message could not be sent. Please try again or contact me directly by email."
            }
        }
    };
    let activeLanguage = "pl";
    let updateContactLanguage;

    const updateNavigationLabel = function() {
        if (!naviToggle) return;

        const isOpen = naviToggle.getAttribute("aria-expanded") === "true";
        const labels = translations[activeLanguage];
        const label = isOpen ? labels.closeMenu : labels.openMenu;

        naviToggle.setAttribute("aria-label", label);
        naviToggle.setAttribute("title", label);
    };

    const updatePlaybackLabel = function(coverButton, isPlaying) {
        const labels = translations[activeLanguage];
        const label = isPlaying ? labels.pauseTrack : labels.playTrack;

        coverButton.setAttribute("aria-label", label);
        coverButton.setAttribute("title", label);
    };

    const updateFaqTitle = function(button, isOpen) {
        const labels = translations[activeLanguage];
        button.setAttribute("title", isOpen ? labels.collapseAnswer : labels.expandAnswer);
    };

    const setLanguage = function(language) {
        if (!["pl", "en"].includes(language)) {
            language = "pl";
        }

        activeLanguage = language;
        updateNavigationLabel();
        faqItems.forEach(function({ button }) {
            updateFaqTitle(button, button.getAttribute("aria-expanded") === "true");
        });
        playbackControls.forEach(function({ audio, coverButton }) {
            updatePlaybackLabel(coverButton, isAudioPlaying(audio));
        });

        root.setAttribute("lang", language);
        if (updateContactLanguage) updateContactLanguage();
        document.title = translations[language].pageTitle;
        if (metaDescription) metaDescription.content = translations[language].pageDescription;

        const prefix = "data-lang-" + language + "-";
        const allowedAttributes = ["title", "aria-label", "alt"];
        const selector = allowedAttributes.map(function(name) {
            return "[" + prefix + name + "]";
        }).join(", ");

        document.querySelectorAll(selector).forEach(function(element) {
            allowedAttributes.forEach(function(attributeName) {
                const value = element.getAttribute(prefix + attributeName);
                if (value !== null) {
                    element.setAttribute(attributeName, value);
                }
            });
        });

        languageButtons.forEach(function(languageButton) {
            const isActive = languageButton.getAttribute("data-language") === language;

            languageButton.classList.toggle("is-active", isActive);
            languageButton.setAttribute("aria-pressed", String(isActive));
        });
    };

    const languageKey = "dvlence-language";
    const restoreLanguage = function() {
        let language;
        try {
            language = window.localStorage.getItem(languageKey);
        } catch {
            // Storage can be blocked by browser privacy settings.
        }
        setLanguage(language || "pl");
    };

    const initializeLanguageSwitch = function() {
        window.addEventListener("pageshow", function(event) {
            if (!event.persisted) return;
            restoreLanguage();
            scheduleScrollMode();
        });

        languageButtons.forEach(function(button) {
            button.addEventListener("click", function() {
                const language = button.getAttribute("data-language");
                if (language === activeLanguage) return;
                setLanguage(language);
                try {
                    window.localStorage.setItem(languageKey, language);
                } catch {
                    // Switching languages still works on the current page.
                }
                scheduleScrollMode();
            });
        });
    };

    /* Media protection */

    const initializeMediaProtection = function() {
        const protectedMediaSelector = "img, svg, audio";
        const preventMediaAction = function(event) {
            const target = event.target;
            if (target && target.closest && target.closest(protectedMediaSelector)) {
                event.preventDefault();
            }
        };
        const preventMediaCopy = function(event) {
            const clipboardTypes = event.clipboardData && event.clipboardData.types;
            if (clipboardTypes) {
                for (let index = 0; index < clipboardTypes.length; index += 1) {
                    if (clipboardTypes[index].indexOf("image/") === 0) {
                        event.preventDefault();
                        return;
                    }
                }
            }

            const selection = window.getSelection();
            const anchorNode = selection && selection.anchorNode;
            const selectionElement = anchorNode && anchorNode.nodeType === 1
                ? anchorNode
                : anchorNode && anchorNode.parentElement;
            if (selectionElement && selectionElement.closest &&
                selectionElement.closest(protectedMediaSelector)) {
                event.preventDefault();
            }
        };

        document.querySelectorAll("img").forEach(function(image) {
            image.draggable = false;
        });
        document.addEventListener("dragstart", preventMediaAction, true);
        document.addEventListener("contextmenu", preventMediaAction, true);
        document.addEventListener("selectstart", preventMediaAction, true);
        document.addEventListener("copy", preventMediaCopy, true);
    };

    /* About photos */

    const initializeAboutPhotos = function() {
        const gallery = document.querySelector(".about-images");
        if (!gallery) return;

        let active = null;
        let tap = null;

        const clearPhoto = function() {
            if (active) active.classList.remove("is-active");
            active = null;
        };

        // Suppress simulated hover after a touch until the mouse is used again.
        const restoreHover = function(event) {
            if (event.pointerType !== "mouse" || !gallery.classList.contains("is-touch")) return;
            gallery.classList.remove("is-touch");
            clearPhoto();
        };

        document.addEventListener("pointerdown", function(event) {
            restoreHover(event);
            if (event.pointerType !== "touch") return;
            gallery.classList.add("is-touch");
            const frame = event.target.closest(".about-image-frame");
            if (frame !== active) clearPhoto();
            tap = frame && event.isPrimary ? { frame, id: event.pointerId, x: event.clientX, y: event.clientY } : null;
        }, true);

        gallery.addEventListener("pointermove", restoreHover);
        gallery.addEventListener("pointercancel", function() {
            tap = null;
        });
        gallery.addEventListener("pointerup", function(event) {
            if (!tap || tap.id !== event.pointerId) return;
            const { frame, x, y } = tap;
            tap = null;
            if (Math.hypot(event.clientX - x, event.clientY - y) > 10) return;
            active = frame;
            active.classList.add("is-active");
        });
    };

    /* FAQ */

    const initializeFaq = function() {
        faqItems.forEach(function(selected) {
            selected.button.addEventListener("click", function() {
                const shouldOpen = !selected.item.classList.contains("is-open");

                faqItems.forEach(function({ item, button, answer }) {
                    const isOpen = shouldOpen && item === selected.item;
                    item.classList.toggle("is-open", isOpen);
                    button.setAttribute("aria-expanded", String(isOpen));
                    answer.hidden = !isOpen;
                    updateFaqTitle(button, isOpen);
                });

                const question = selected.button.getBoundingClientRect();
                if (question.bottom > 0 && question.top < window.innerHeight) {
                    rememberPosition(selected.item.closest(sectionSelector));
                }
                scheduleScrollMode();
            });
        });
    };

    /* Service dialog */

    const initializeServiceDialog = function() {
        const serviceDialogClose = serviceDialog && serviceDialog.querySelector(".service-dialog-close");
        const serviceCards = document.querySelectorAll("#services .service-card button");
        if (!serviceDialog || !serviceDialogClose) {
            if (serviceCards.length) console.warn("Missing service dialog or close button.");
            return;
        }
        const dialogIcon = serviceDialog.querySelector(".service-dialog-icon use");
        const dialogTitle = serviceDialog.querySelector("#service-dialog-title");
        const dialogBody = serviceDialog.querySelector(".service-dialog-body");
        const serviceContents = serviceDialog.querySelectorAll(".service-dialog-content");
        const previousServiceButton = serviceDialog.querySelector(".service-dialog-previous");
        const nextServiceButton = serviceDialog.querySelector(".service-dialog-next");
        let activeServiceCard = null;
        let openingCard = null;
        let previousScrollY = null;
        let previousOverflow = null;
        if (!dialogIcon || !dialogTitle || !dialogBody || !previousServiceButton || !nextServiceButton) {
            console.warn("Incomplete service dialog markup.", serviceDialog);
            return;
        }

        const lockPageScroll = function(scrollY) {
            const rootStyle = root.style;
            previousScrollY = scrollY;
            previousOverflow = {
                value: rootStyle.getPropertyValue("overflow"),
                priority: rootStyle.getPropertyPriority("overflow")
            };
            rootStyle.setProperty("overflow", "clip");
        };

        const restorePageScroll = function() {
            // A queued close event can arrive after another showModal().
            if (serviceDialog.open || !previousOverflow) return;

            const card = openingCard;
            openingCard = null;
            activeServiceCard = null;
            const rootStyle = root.style;
            if (previousOverflow.value) {
                rootStyle.setProperty("overflow", previousOverflow.value, previousOverflow.priority);
            } else {
                rootStyle.removeProperty("overflow");
            }
            previousOverflow = null;
            const resized = viewportChanged();
            if (!resized && previousScrollY !== null) window.scrollTo(0, previousScrollY);
            previousScrollY = null;
            if (card) card.focus({ preventScroll: true });

            if (!resized) {
                scheduleScrollMode();
                return;
            }

            // Reflow can move the focused card within the services grid.
            updateScrollMode();
            if (card && !isFullscreen()) {
                const rect = card.getBoundingClientRect();
                const top = getHeaderBottom();
                const bottom = getFooterTop();
                if (rect.top < top || rect.bottom > bottom) {
                    window.scrollTo(0, window.scrollY + rect.top - top -
                        Math.max(0, (bottom - top - rect.height) / 2));
                    rememberPosition(card.closest(sectionSelector));
                }
            }
        };

        const closeServiceDialog = function() {
            if (serviceDialog.open) serviceDialog.close();
            restorePageScroll();
        };

        const openServiceDialog = function(card) {
            const content = document.getElementById(card.dataset.service);
            const tile = card.closest(".service-card");
            const icon = tile.querySelector("svg use");
            if (!content || !icon) {
                console.error("Missing service dialog content or icon.", card);
                return;
            }

            if (!serviceDialog.open && previousOverflow) restorePageScroll();
            cancelSectionScroll();
            // Opening can precede the scroll event that records the new position.
            if (!serviceDialog.open && !viewportChanged()) rememberPosition(card.closest(sectionSelector));
            activeServiceCard = card;
            const scrollY = window.pageYOffset;
            dialogTitle.replaceChildren(...card.cloneNode(true).childNodes);
            dialogIcon.setAttribute("href", icon.getAttribute("href"));
            serviceDialog.classList.toggle("service-dialog-secondary", tile.classList.contains("service-compact"));
            serviceContents.forEach(function(item) {
                item.hidden = item !== content;
            });
            dialogBody.scrollTop = 0;

            if (!serviceDialog.open) {
                try {
                    serviceDialog.showModal();
                    if (!serviceDialog.open) throw new Error("The service dialog did not open.");
                } catch (error) {
                    if (serviceDialog.open) serviceDialog.close();
                    activeServiceCard = null;
                    card.focus({ preventScroll: true });
                    window.scrollTo(0, scrollY);
                    console.error("Unable to open the service dialog.", error);
                    return;
                }
                openingCard = card;
                lockPageScroll(scrollY);
                window.scrollTo(0, scrollY);
            }
        };

        const navigateServiceDialog = function(direction) {
            const currentIndex = Array.prototype.indexOf.call(serviceCards, activeServiceCard);
            if (currentIndex < 0) return;
            const nextIndex = (currentIndex + direction + serviceCards.length) % serviceCards.length;
            openServiceDialog(serviceCards[nextIndex]);
        };

        serviceCards.forEach(function(card) {
            card.addEventListener("click", function() {
                openServiceDialog(card);
            });
        });

        serviceDialogClose.addEventListener("click", function() {
            closeServiceDialog();
        });
        previousServiceButton.addEventListener("click", function() {
            navigateServiceDialog(-1);
        });
        nextServiceButton.addEventListener("click", function() {
            navigateServiceDialog(1);
        });
        serviceDialog.addEventListener("click", function(event) {
            if (event.target === serviceDialog) closeServiceDialog();
        });
        serviceDialog.addEventListener("cancel", function(event) {
            event.preventDefault();
            closeServiceDialog();
        });
        serviceDialog.addEventListener("close", restorePageScroll);
        serviceDialog.addEventListener("keydown", function(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeServiceDialog();
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                navigateServiceDialog(-1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                navigateServiceDialog(1);
            }
        });
        return closeServiceDialog;
    };

    /* Contact and footer */

    const initializeContact = function() {
        if (!contactEmail || !contactWriteButton || !contactCopyButton) return;

        const emailAddress = contactEmail.textContent.trim();
        const showCopyMessage = function(copied) {
            const labels = translations[activeLanguage];
            window.alert(copied ? labels.emailCopied + emailAddress : labels.copyFailed);
        };

        let copyInProgress = false;

        contactWriteButton.addEventListener("click", function() {
            window.location.href = "mailto:" + emailAddress;
        });

        contactCopyButton.addEventListener("click", async function() {
            if (copyInProgress) return;
            copyInProgress = true;
            let copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(emailAddress);
                    copied = true;
                }
            } catch (error) {
                console.error(translations.pl.copyFailed, error);
            } finally {
                copyInProgress = false;
            }
            showCopyMessage(copied);
        });
    };

    const initializeContactForm = function() {
        const form = document.getElementById("contact-form");
        if (!form) return;

        const fields = Array.from(form.querySelectorAll("[required]"));
        const submit = form.querySelector('button[type="submit"]');
        const status = document.getElementById("contact-status");
        const challenge = document.getElementById("contact-turnstile");
        const sitekey = (form.dataset.turnstileSitekey || "").trim();
        const enabled = sitekey && window.location.origin === "https://dvlencemusic.com";
        let widgetId;
        let sending = false;

        const showStatus = function(state) {
            status.dataset.state = state;
            status.textContent = state ? translations[activeLanguage].contact[state] : "";
        };

        const validate = function(field) {
            const labels = translations[activeLanguage].contact;
            const value = field.value;
            let error = "";
            if (field.validity.valueMissing || !value.trim()) {
                error = labels.required;
            } else if (field.validity.tooLong || value.length > field.maxLength) {
                error = labels.limit + field.maxLength;
            } else if (field.type === "email" && (field.validity.typeMismatch ||
                !/^[^@\s]{1,64}@[^@\s]+\.[^@\s]+$/.test(value) || /^\.|\.@|\.\./.test(value))) {
                error = labels.email;
            } else if (field.tagName === "INPUT" && /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(value)) {
                error = labels.singleLine;
            }
            field.setAttribute("aria-invalid", String(Boolean(error)));
            document.getElementById(field.id + "-error").textContent = error;
            return !error;
        };

        const renderChallenge = function() {
            if (widgetId !== undefined) {
                window.turnstile.remove(widgetId);
                widgetId = undefined;
            }
            challenge.hidden = false;
            widgetId = window.turnstile.render(challenge, {
                sitekey: sitekey,
                action: "contact",
                language: activeLanguage,
                size: form.clientWidth < 300 ? "compact" : "flexible",
                theme: "dark",
                callback: function() {
                    if (status.dataset.state === "verify") showStatus("");
                },
                "error-callback": function() {
                    if (!sending) showStatus("failed");
                }
            });
        };

        updateContactLanguage = function() {
            showStatus(status.dataset.state);
            fields.forEach(function(field) {
                if (field.getAttribute("aria-invalid") === "true") validate(field);
            });
            if (widgetId !== undefined) renderChallenge();
        };

        fields.forEach(function(field) {
            field.addEventListener("input", function() {
                if (field.getAttribute("aria-invalid") === "true") validate(field);
                if (status.dataset.state === "sent") showStatus("");
            });
        });

        // Keep wheel input inside a long message while it can scroll.
        form.elements.message.addEventListener("wheel", function(event) {
            const area = event.currentTarget;
            if ((event.deltaY < 0 && area.scrollTop > 0) ||
                (event.deltaY > 0 && area.scrollTop + area.clientHeight < area.scrollHeight - 1)) {
                event.stopPropagation();
            }
        }, { passive: true });

        form.addEventListener("submit", async function(event) {
            event.preventDefault();
            if (sending) return;

            const invalid = fields.filter(function(field) { return !validate(field); });
            if (invalid.length) {
                invalid[0].focus();
                return;
            }
            if (!enabled) {
                showStatus("unavailable");
                return;
            }
            const token = widgetId !== undefined && window.turnstile.getResponse(widgetId);
            if (!token) {
                showStatus("verify");
                return;
            }

            const payload = { token: token };
            fields.forEach(function(field) {
                payload[field.name] = field.value;
                field.readOnly = true;
            });
            sending = true;
            submit.disabled = true;
            showStatus("sending");
            const controller = new AbortController();
            const timeout = window.setTimeout(function() { controller.abort(); }, 15000);
            try {
                const response = await fetch("/api/contact", {
                    method: "POST",
                    mode: "same-origin",
                    redirect: "error",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });
                if (!response.ok || !/^application\/json\s*(;|$)/i.test(response.headers.get("Content-Type") || "") ||
                    (await response.json()).accepted !== true) {
                    throw new Error("Missing delivery confirmation.");
                }
                form.reset();
                showStatus("sent");
            } catch {
                showStatus("failed");
            } finally {
                window.clearTimeout(timeout);
                fields.forEach(function(field) { field.readOnly = false; });
                submit.disabled = false;
                sending = false;
                window.turnstile.reset(widgetId);
            }
        });

        // Use the browser's constraints with inline errors in the page language.
        form.noValidate = true;
        submit.disabled = false;
        showStatus(enabled ? "" : "unavailable");
        if (!enabled) return;

        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.onload = function() { window.turnstile.ready(renderChallenge); };
        script.onerror = function() { showStatus("failed"); };
        document.head.appendChild(script);
    };

    const initializeFooterYear = function() {
        const yearElement = document.querySelector("#currentYear");
        if (yearElement) {
            const now = new Date();
            const currentYear = now.getFullYear();
            yearElement.textContent = currentYear;
        }
    };

    /* Volume panel and content masks */

    let openVolumeDropdown = null;
    const positionVolumePanel = function(dropdown) {
        const panel = dropdown.querySelector(".track-player-dropdown-content");
        const gap = parseFloat(window.getComputedStyle(dropdown).getPropertyValue("--volume-gap"));
        const panelTop = dropdown.getBoundingClientRect().top - panel.offsetHeight - gap;
        const previous = dropdown.closest(".servSq").previousElementSibling;
        const previousPlayer = previous && previous.querySelector(".track-player");
        const limit = Math.max(getHeaderBottom(), previousPlayer ? previousPlayer.getBoundingClientRect().bottom : 0);
        dropdown.classList.toggle("is-inline", panelTop < limit);
    };

    const setVolumeDropdown = function(dropdown) {
        if (openVolumeDropdown) {
            openVolumeDropdown.classList.remove("is-open", "is-inline");
            const button = openVolumeDropdown.querySelector(".track-player-dropdown-button");
            if (button) button.setAttribute("aria-expanded", "false");
        }
        openVolumeDropdown = dropdown;
        if (dropdown) {
            dropdown.classList.add("is-open");
            dropdown.querySelector(".track-player-dropdown-button").setAttribute("aria-expanded", "true");
        }
        updateContentFade();
    };

    // Match --edge-fade in style.css.
    const maxFadeHeight = 144;
    const fadeHeightRatio = 0.2;
    const fadeTargets = document.querySelectorAll(sectionSelector + " > *");
    let fadeFrame = null;
    let layoutPending = false;

    const updateContentFade = function() {
        if (fadeFrame !== null) {
            window.cancelAnimationFrame(fadeFrame);
            fadeFrame = null;
        }
        if (openVolumeDropdown) positionVolumePanel(openVolumeDropdown);
        const fullscreen = isFullscreen();
        const viewportHeight = window.innerHeight;
        const fadeSize = Math.min(maxFadeHeight, viewportHeight * fadeHeightRatio);
        const atStart = window.scrollY <= 1;
        const atEnd = window.scrollY + viewportHeight >= root.scrollHeight - 1;

        const rects = [];
        for (const element of fadeTargets) {
            const skipMask = fullscreen || element.contains(document.activeElement) ||
                (openVolumeDropdown && element.contains(openVolumeDropdown));
            rects.push(skipMask ? null : element.getBoundingClientRect());
        }

        for (let index = 0; index < fadeTargets.length; index += 1) {
            const style = fadeTargets[index].style;
            const rect = rects[index];
            // Prepare masks just before elements enter the viewport.
            if (!rect || !rect.height || rect.bottom <= -fadeSize || rect.top >= viewportHeight + fadeSize) {
                if (style.length) {
                    style.removeProperty("-webkit-mask-image");
                    style.removeProperty("mask-image");
                }
                continue;
            }

            const stops = [
                (atStart ? "#000 " : "transparent ") + -rect.top + "px",
                "#000 " + (fadeSize - rect.top) + "px",
                "#000 " + (viewportHeight - fadeSize - rect.top) + "px",
                (atEnd ? "#000 " : "transparent ") + (viewportHeight - rect.top) + "px"
            ].join(", ");
            const webkitMask = "-webkit-linear-gradient(top, " + stops + ")";
            const standardMask = "linear-gradient(to bottom, " + stops + ")";

            if (style.getPropertyValue("-webkit-mask-image") !== webkitMask) {
                style.setProperty("-webkit-mask-image", webkitMask);
            }
            if (style.getPropertyValue("mask-image") !== standardMask) {
                style.setProperty("mask-image", standardMask);
            }
        }
    };

    const scheduleContentFadeUpdate = function() {
        if (fadeFrame !== null || isFullscreen()) return;
        fadeFrame = window.requestAnimationFrame(function() {
            fadeFrame = null;
            // A pending layout refresh also updates masks, unless the dialog blocks it.
            if (layoutPending && !(serviceDialog && serviceDialog.open)) return;
            updateContentFade();
        });
    };

    const initializeContentFade = function() {
        window.addEventListener("scroll", scheduleContentFadeUpdate);
        window.addEventListener("resize", scheduleContentFadeUpdate);
        document.addEventListener("focusin", scheduleContentFadeUpdate);
        document.addEventListener("focusout", scheduleContentFadeUpdate);
        updateContentFade();
    };

    /* Audio players */

    const isValidDuration = function(seconds) {
        return Number.isFinite(seconds) && seconds > 0;
    };

    const formatTrackTime = function(seconds) {
        if (!isFinite(seconds)) return "0:00";

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return minutes + ":" + String(remainingSeconds).padStart(2, "0");
    };

    let activePlayback = null;
    const stopPlayback = function() {
        if (!activePlayback) return;
        const previous = activePlayback;
        activePlayback = null;
        previous.audio.pause();
        previous.sync();
    };

    const canSetVolume = function(audio) {
        try {
            const previous = audio.volume;
            const probe = previous > 0.5 ? 0.25 : 0.75;
            try {
                audio.volume = probe;
                return Math.abs(audio.volume - probe) < 0.001;
            } finally {
                audio.volume = previous;
            }
        } catch (error) {
            return false;
        }
    };

    const initializeTrackPlayer = function(player) {
        const audio = player.querySelector(".track-player-audio");
        const seek = player.querySelector(".track-player-seek");
        const currentTime = player.querySelector(".track-player-current");
        const duration = player.querySelector(".track-player-duration");
        const volume = player.querySelector(".track-player-volume");
        const trackCard = player.closest(".servSq");
        const coverButton = trackCard && trackCard.querySelector(".servSq-cover-play");

        if (!audio || !seek || !currentTime || !duration || !coverButton) {
            console.error("Incomplete custom audio player markup.", player);
            return;
        }

        const coverIcon = coverButton.querySelector("use");
        playbackControls.push({ audio, coverButton });

        const updatePlaybackVisuals = function() {
            // A delayed play event must never stop the newly selected track.
            const selected = activePlayback && activePlayback.audio === audio;
            if (!selected && !audio.paused) audio.pause();
            const isPlaying = isAudioPlaying(audio);
            trackCard.classList.toggle("is-playing", isPlaying);

            if (coverIcon) {
                coverIcon.setAttribute("href", isPlaying ? "#player-pause-icon" : "#track-play-icon");
            }
            coverButton.setAttribute("aria-pressed", String(isPlaying));
            return isPlaying;
        };

        const syncPlaybackState = function() {
            const isPlaying = updatePlaybackVisuals();
            updatePlaybackLabel(coverButton, isPlaying);
        };

        const togglePlayback = async function() {
            const pauseRequested = activePlayback && activePlayback.audio === audio &&
                (activePlayback.pending || isAudioPlaying(audio));
            stopPlayback();
            if (pauseRequested) return;

            // Each start has its own identity, including a rapid A → B → A switch.
            const request = { audio, sync: syncPlaybackState, pending: true };
            activePlayback = request;
            try {
                // Keep source assignment and play() in the same user gesture.
                if (!audio.hasAttribute("src") || audio.error) audio.src = audio.dataset.src;
                await audio.play();
            } catch (error) {
                if (activePlayback !== request) return;
                stopPlayback();
                if (isBeatsPage && audio.error) return;
                if (!error || error.name !== "AbortError") {
                    console.error("Unable to play audio track.", error);
                }
                return;
            }
            request.pending = false;
            syncPlaybackState();
        };

        const updateDuration = function() {
            duration.textContent = formatTrackTime(audio.duration);
        };

        // The initial language pass sets labels after all players have been registered.
        updatePlaybackVisuals();
        coverButton.addEventListener("click", togglePlayback);
        audio.addEventListener("play", syncPlaybackState);
        audio.addEventListener("pause", syncPlaybackState);
        audio.addEventListener("ended", syncPlaybackState);
        audio.addEventListener("loadedmetadata", updateDuration);
        audio.addEventListener("error", function() {
            if (isBeatsPage) {
                if (activePlayback && activePlayback.audio === audio) stopPlayback();
                return;
            }
            console.error("Unable to load audio track.", audio.error);
        });
        audio.addEventListener("timeupdate", function() {
            const durationSeconds = audio.duration;
            if (!isValidDuration(durationSeconds)) return;
            seek.value = audio.currentTime / durationSeconds * 100;
            const time = formatTrackTime(audio.currentTime);
            if (currentTime.textContent !== time) currentTime.textContent = time;
        });
        seek.addEventListener("keydown", function(event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            if (!isValidDuration(audio.duration)) return;
            const offset = event.key === "ArrowLeft" ? -10 : 10;
            audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + offset));
        });
        seek.addEventListener("input", function() {
            const durationSeconds = audio.duration;
            if (!isValidDuration(durationSeconds)) return;
            audio.currentTime = Number(seek.value) / 100 * durationSeconds;
        });

        const volumeSupported = volume && canSetVolume(audio);
        if (volumeSupported) {
            const updateVolume = function() {
                audio.volume = Number(volume.value);
            };
            updateVolume();
            volume.addEventListener("input", updateVolume);
        }

        player.querySelectorAll(".track-player-dropdown-button").forEach(function(button) {
            const dropdown = button.closest(".track-player-dropdown");
            const content = dropdown && dropdown.querySelector(".track-player-dropdown-content");
            if (!content || !volume || !content.contains(volume)) {
                console.warn("Incomplete volume panel.", player);
                return;
            }
            if (!volumeSupported) {
                dropdown.hidden = true;
                return;
            }
            button.addEventListener("click", function(event) {
                event.stopPropagation();
                setVolumeDropdown(openVolumeDropdown === dropdown ? null : dropdown);
            });
        });
        player.querySelectorAll(".track-player-dropdown-content").forEach(function(content) {
            content.addEventListener("click", function(event) {
                event.stopPropagation();
            });
        });

        if (audio.readyState >= 1) updateDuration();
    };

    const initializeAudioPlayers = function() {
        const trackPlayers = document.querySelectorAll(".track-player");
        if (!trackPlayers.length) return;
        trackPlayers.forEach(initializeTrackPlayer);

        document.addEventListener("click", function() {
            if (openVolumeDropdown) setVolumeDropdown(null);
        });
    };

    /* Testimonials */

    let checkCarouselVisibility = null;
    const initializeCarousel = function() {
        const autoplayInterval = 5000;
        // Allow the 500 ms transform transition in style.css to finish before the fallback reset.
        const cloneResetDelay = 600;

        const carousel = document.querySelector(".testimonial-carousel");
        if (!carousel) return;

        const track = carousel.querySelector(".testimonial-track");
        const originalCards = track ? Array.from(track.children) : [];
        const dotsContainer = carousel.querySelector(".testimonial-dots");
        const previousButton = carousel.querySelector(".testimonial-previous");
        const nextButton = carousel.querySelector(".testimonial-next");
        const cardCount = originalCards.length;
        let activeIndex = 0;
        let trackIndex = cardCount;
        let pendingSteps = 0;
        let resetTimer;
        let resizePending = false;
        let autoplay = null;
        let visible = false;

        const makeClones = function(cards) {
            const fragment = document.createDocumentFragment();
            cards.forEach(function(card) {
                const clone = card.cloneNode(true);
                clone.setAttribute("aria-hidden", "true");
                fragment.appendChild(clone);
            });
            return fragment;
        };

        const viewport = carousel.querySelector(".testimonial-viewport");
        if (!track || !viewport || !viewport.contains(track) || !dotsContainer ||
            !previousButton || !nextButton || !cardCount ||
            !originalCards.every(function(card) { return card.matches(".testimonial-card"); })) {
            console.warn("Incomplete or empty testimonial carousel.", carousel);
            return;
        }

        track.insertBefore(makeClones(originalCards), track.firstChild);
        track.appendChild(makeClones(originalCards));
        const cards = Array.from(track.children);

        const dots = originalCards.map(function(card, index) {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "testimonial-dot";
            const labelPl = translations.pl.showTestimonial + (index + 1);
            const labelEn = translations.en.showTestimonial + (index + 1);
            dot.setAttribute("data-lang-pl-aria-label", labelPl);
            dot.setAttribute("data-lang-en-aria-label", labelEn);
            dot.setAttribute("data-lang-pl-title", labelPl);
            dot.setAttribute("data-lang-en-title", labelEn);
            dotsContainer.appendChild(dot);
            return dot;
        });

        const updateCarousel = function() {
            const centeredCard = cards[trackIndex];
            const offset = viewport.clientWidth / 2 - centeredCard.offsetLeft - centeredCard.offsetWidth / 2;
            track.style.transform = "translateX(" + offset + "px)";

            cards.forEach(function(card, index) {
                card.classList.toggle("is-active", index === trackIndex);
            });
            dots.forEach(function(dot, index) {
                dot.setAttribute("aria-current", index === activeIndex ? "true" : "false");
            });
        };

        const isOnClone = function() {
            return trackIndex !== cardCount + activeIndex;
        };

        const resetToOriginal = function() {
            if (!isOnClone()) return;
            window.clearTimeout(resetTimer);
            if (reducedMotion()) {
                activeIndex = (activeIndex + (pendingSteps % cardCount) + cardCount) % cardCount;
                pendingSteps = 0;
            }
            trackIndex = cardCount + activeIndex;
            track.classList.add("is-resetting");
            updateCarousel();
            track.offsetHeight;
            track.classList.remove("is-resetting");

            if (pendingSteps) {
                const direction = Math.max(-activeIndex - 1, Math.min(pendingSteps, cardCount - activeIndex));
                pendingSteps -= direction;
                moveCarousel(direction);
            }
        };

        const moveCarousel = function(direction) {
            if (isOnClone()) {
                pendingSteps += direction;
                return;
            }

            trackIndex = cardCount + activeIndex + direction;
            activeIndex = (activeIndex + direction + cardCount) % cardCount;
            if (reducedMotion()) trackIndex = cardCount + activeIndex;
            updateCarousel();

            if (isOnClone()) {
                resetTimer = window.setTimeout(resetToOriginal, cloneResetDelay);
            }
        };

        const syncAutoplay = function() {
            window.clearInterval(autoplay);
            autoplay = null;
            if (reducedMotion()) {
                resetToOriginal();
                return;
            }
            if (!visible || document.hidden) return;
            autoplay = window.setInterval(function() {
                if (document.hidden || reducedMotion()) return;
                moveCarousel(1);
            }, autoplayInterval);
        };
        const setVisible = function(value) {
            if (visible === value) return;
            visible = value;
            syncAutoplay();
        };

        dots.forEach(function(dot, index) {
            dot.addEventListener("click", function() {
                pendingSteps = 0;
                window.clearTimeout(resetTimer);
                activeIndex = index;
                trackIndex = cardCount + index;
                updateCarousel();
                syncAutoplay();
            });
        });
        previousButton.addEventListener("click", function() {
            moveCarousel(-1);
            syncAutoplay();
        });
        nextButton.addEventListener("click", function() {
            moveCarousel(1);
            syncAutoplay();
        });

        track.addEventListener("transitionend", function(event) {
            if (event.target === track && event.propertyName === "transform") {
                resetToOriginal();
            }
        });

        window.addEventListener("resize", function() {
            if (resizePending) return;
            resizePending = true;
            window.requestAnimationFrame(function() {
                resizePending = false;
                updateCarousel();
            });
        });
        updateCarousel();

        if (typeof window.IntersectionObserver === "function") {
            const observer = new IntersectionObserver(function(entries) {
                entries.forEach(function(entry) {
                    setVisible(entry.isIntersecting && entry.intersectionRatio > 0);
                });
            }, { threshold: [0, Number.EPSILON] });
            observer.observe(carousel);
        } else {
            checkCarouselVisibility = function() {
                const rect = carousel.getBoundingClientRect();
                setVisible(!document.hidden && rect.width > 0 && rect.height > 0 &&
                    rect.bottom > 0 && rect.top < window.innerHeight &&
                    rect.right > 0 && rect.left < window.innerWidth);
            };
            window.addEventListener("scroll", checkCarouselVisibility, { passive: true });
            window.addEventListener("resize", checkCarouselVisibility);
            checkCarouselVisibility();
        }
        document.addEventListener("visibilitychange", checkCarouselVisibility || syncAutoplay);
        return syncAutoplay;
    };

    /* Intro, section visibility and motion preferences */

    const introDuration = 3000;
    const minimumFadeDuration = 600;
    const layoutWaitLimit = 1000;
    const container = document.querySelector(".container");
    let introTimer;
    const finishIntro = function() {
        window.clearTimeout(introTimer);
        root.removeAttribute("data-intro-pending");
        document.body.style.removeProperty("--intro-duration");
        document.body.classList.remove("initial-fade-in");
        if (container) {
            container.inert = false;
            container.classList.remove("initial-fade-in");
        }
    };

    const startIntro = function() {
        if (!root.hasAttribute("data-intro-pending")) return;
        if (!reducedMotion()) {
            // Count navigation and layout time towards the intro, leaving a short fade on slow loads.
            const remaining = Math.max(minimumFadeDuration, introDuration - performance.now());
            document.body.style.setProperty("--intro-duration", remaining + "ms");
            document.body.classList.add("initial-fade-in");
            if (container) container.classList.add("initial-fade-in");
            introTimer = window.setTimeout(finishIntro, remaining);

            // Opacity alone does not prevent clicks or keyboard focus on the first frame.
            if (container && startSection) {
                container.inert = true;
                window.requestAnimationFrame(function enableVisibleContent() {
                    if (!container.inert) return;
                    if (window.getComputedStyle(startSection).opacity === "0") {
                        window.requestAnimationFrame(enableVisibleContent);
                    } else {
                        container.inert = false;
                    }
                });
            }
        }
        root.removeAttribute("data-intro-pending");
    };

    const initializeSectionVisibility = function() {
        // A late script must not replay a fade on sections already on screen.
        const alreadyVisible = new Set();
        if (!document.body.classList.contains("initial-fade-in") && !reducedMotion()) {
            sections.forEach(function(section) {
                const rect = section.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) alreadyVisible.add(section);
            });
        }
        const playSectionFadeIn = function(section) {
            if (alreadyVisible.has(section) || reducedMotion() || section.classList.contains("section-fade-in")) return;
            section.classList.add("section-fade-in");
        };

        // Use scroll and resize checks when IntersectionObserver is unavailable.
        if ("IntersectionObserver" in window) {
            const sectionObserver = new IntersectionObserver(function(entries) {
                entries.forEach(function(entry) {
                    if (entry.isIntersecting) playSectionFadeIn(entry.target);
                    else {
                        alreadyVisible.delete(entry.target);
                        entry.target.classList.remove("section-fade-in");
                    }
                });
            }, {
                threshold: 0.15
            });

            sections.forEach(function(section) {
                if (section !== startSection) sectionObserver.observe(section);
            });
        } else {
            const checkVisibleSections = function() {
                sections.forEach(function(section) {
                    if (section === startSection) return;
                    const rect = section.getBoundingClientRect();
                    if (rect.top < window.innerHeight * 0.85 && rect.bottom > 0) {
                        playSectionFadeIn(section);
                    } else {
                        alreadyVisible.delete(section);
                        section.classList.remove("section-fade-in");
                    }
                });
            };
            window.addEventListener("scroll", checkVisibleSections);
            window.addEventListener("resize", checkVisibleSections);
            checkVisibleSections();
        }
    };

    const initializeMotionPreferences = function(syncCarouselMotion) {
        const updateMotion = function() {
            if (reducedMotion()) {
                if (document.body.classList.contains("initial-fade-in")) finishIntro();
                sections.forEach(function(section) {
                    section.classList.remove("section-fade-in");
                });
                if (navigationTarget) navigateToSection(navigationTarget);
            }
            if (syncCarouselMotion) syncCarouselMotion();
        };
        if (motionQuery) {
            motionQuery.addEventListener("change", updateMotion);
        }
    };

    /* Active navigation and reading position */

    const navigationLinks = document.querySelectorAll(".navi a[href^='#']");
    let activeSection = null;
    const updateActiveNavigation = function(currentSection) {
        if (currentSection === activeSection) return;
        activeSection = currentSection;

        const sectionId = isBeatsPage && currentSection === startSection ? "beats" : currentSection?.id;
        navigationLinks.forEach(function(link) {
            const isCurrent = link.getAttribute("href") === "#" + sectionId;
            const isActive = isCurrent && sectionId !== startId;
            link.classList.toggle("is-current", Boolean(isCurrent));
            link.classList.toggle("is-active", Boolean(isActive));
            if (isCurrent) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
    };

    let navigationTarget = null;
    let nativeScrollTimer = null;
    let nativeDestination = 0;

    let sectionScrollLocked = false;
    let sectionScrollAnimationFrame = null;
    let wheelGesture = null;

    // Keep the last reading position before a resize reflows the document.
    let readingPosition = null;
    const rememberPosition = function(restoredSection) {
        if (!sections.length) return;
        const height = window.innerHeight;
        const atStart = window.scrollY <= 1;
        const atEnd = window.scrollY + height >= root.scrollHeight - 1;

        // FAQ and Contact can share the same clamped scroll position on a tall screen.
        let current = restoredSection;
        if (!current) {
            if (atStart) current = sections[0];
            else if (atEnd) current = sections[sections.length - 1];
            else {
                const marker = height * (isFullscreen() ? 0.5 : 0.35);
                current = sections[0];
                let distance = Infinity;
                sections.forEach(function(section) {
                    const rect = section.getBoundingClientRect();
                    const gap = Math.max(rect.top - marker, marker - rect.bottom, 0);
                    if (gap < distance) {
                        current = section;
                        distance = gap;
                    }
                });
            }
        }

        const headerBottom = getHeaderBottom();
        let offset = 0;
        const content = Array.from(current.children).find(function(element) {
            const rect = element.getBoundingClientRect();
            if (rect.height > 0 && rect.bottom > headerBottom && rect.top < height) {
                offset = rect.top - headerBottom;
                return true;
            }
            return false;
        });
        readingPosition = {
            width: window.innerWidth,
            height: height,
            y: window.scrollY,
            section: current,
            content: content,
            offset: offset,
            atStart: atStart,
            atEnd: atEnd
        };
        updateActiveNavigation(navigationTarget || current);
    };

    const viewportChanged = function() {
        return readingPosition && (readingPosition.width !== window.innerWidth ||
            readingPosition.height !== window.innerHeight);
    };

    const restorePosition = function(position) {
        if (position.atStart) {
            window.scrollTo(0, 0);
        } else if (isFullscreen()) {
            window.scrollTo(0, window.scrollY + position.section.getBoundingClientRect().top);
        } else if (position.atEnd) {
            window.scrollTo(0, root.scrollHeight);
        } else {
            const element = position.content || position.section;
            const top = getHeaderBottom();
            const offset = Math.max(0, Math.min(position.offset, window.innerHeight * 0.2));
            window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - top - offset);
        }
    };

    /* Section scrolling and wheel gestures */

    const sectionScrollDuration = 500;
    const nativeScrollEndDelay = 150;
    const pixelGestureGap = 180;
    const wheelGestureGap = 90;
    const pixelSnapThreshold = 12;
    const horizontalDominanceRatio = 2;

    const cancelSectionScroll = function() {
        if (wheelGesture && wheelGesture.pendingDirection) wheelGesture = null;
        if (nativeScrollTimer !== null) {
            window.clearTimeout(nativeScrollTimer);
            nativeScrollTimer = null;
            window.scrollTo(0, window.scrollY);
        }
        navigationTarget = null;
        if (sectionScrollAnimationFrame !== null) {
            window.cancelAnimationFrame(sectionScrollAnimationFrame);
        }
        sectionScrollAnimationFrame = null;
        sectionScrollLocked = false;
    };

    const scrollToSection = function(section) {
        cancelSectionScroll();
        if (reducedMotion()) {
            window.scrollTo(0, window.scrollY + section.getBoundingClientRect().top);
            rememberPosition(section);
            return;
        }
        navigationTarget = section;
        updateActiveNavigation(section);
        sectionScrollLocked = true;
        const startY = window.pageYOffset;
        const targetY = startY + section.getBoundingClientRect().top;
        const startTime = window.performance.now();
        const animateSectionScroll = function(currentTime) {
            const progress = Math.min((currentTime - startTime) / sectionScrollDuration, 1);
            const easedProgress = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;
            window.scrollTo(0, startY + (targetY - startY) * easedProgress);

            if (progress < 1) {
                sectionScrollAnimationFrame = window.requestAnimationFrame(animateSectionScroll);
            } else {
                sectionScrollAnimationFrame = null;
                sectionScrollLocked = false;
                navigationTarget = null;
                rememberPosition(section);
                applyPendingWheel();
            }
        };
        sectionScrollAnimationFrame = window.requestAnimationFrame(animateSectionScroll);
    };

    // Use pairs of samples so a single dip cannot establish a false momentum low.
    const trackPixelMomentum = function(magnitude) {
        const level = Math.max(wheelGesture.lastMagnitude, magnitude);
        wheelGesture.lastMagnitude = magnitude;
        wheelGesture.peak = Math.max(wheelGesture.peak, magnitude);
        if (level <= wheelGesture.peak / 2) {
            wheelGesture.low = Math.min(wheelGesture.low, level);
        }
        return magnitude >= 1 && magnitude > wheelGesture.low * 2;
    };

    // Keep tracking momentum after the section animation has finished.
    const handleSectionWheel = function(event) {
        if (serviceDialog && serviceDialog.open) return;
        if (!sections.length || !isFullscreen() || event.ctrlKey || !event.cancelable || event.deltaY === 0) return;

        const pixelMode = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL;
        const idleGap = pixelMode ? pixelGestureGap : wheelGestureGap;
        const direction = Math.sign(event.deltaY);
        const faqList = event.target instanceof Element && event.target.closest(".faq-list");
        let canScrollFaq = false;
        if (faqList) {
            const maxScroll = faqList.scrollHeight - faqList.clientHeight;
            // scrollTop can be fractional while scrollHeight and clientHeight are rounded.
            const tolerance = Math.min(1, maxScroll / 2);
            canScrollFaq = direction < 0 ? faqList.scrollTop > tolerance :
                faqList.scrollTop < maxScroll - tolerance;
        }

        if (!wheelGesture || wheelGesture.pixelMode !== pixelMode || event.timeStamp - wheelGesture.lastTime >= idleGap) {
            wheelGesture = {
                faqList: canScrollFaq ? faqList : null,
                pixelMode: pixelMode,
                usedDirection: 0,
                pendingDirection: 0,
                delta: 0
            };
        }
        wheelGesture.lastTime = event.timeStamp;

        // A gesture started inside the FAQ stays there even at the list boundary.
        if (wheelGesture.faqList && wheelGesture.faqList === faqList && canScrollFaq) return;
        const magnitude = Math.abs(event.deltaY);
        const horizontal = pixelMode && Math.abs(event.deltaX) > horizontalDominanceRatio * magnitude;
        if (wheelGesture.faqList || horizontal) {
            event.preventDefault();
            return;
        }

        // Ignore small reversals, but allow a deliberate change of direction.
        if (Math.sign(wheelGesture.delta) !== direction) wheelGesture.delta = 0;
        const sameDirection = (wheelGesture.pendingDirection || wheelGesture.usedDirection) === direction;
        if (sameDirection && (!pixelMode || !trackPixelMomentum(magnitude))) {
            wheelGesture.delta = 0;
            event.preventDefault();
            return;
        }

        const repeated = wheelGesture.delta !== 0;
        if (sameDirection && repeated && canScrollFaq) {
            wheelGesture.faqList = faqList;
            return;
        }
        event.preventDefault();

        // Do not queue discrete mouse steps during an animation.
        if (sectionScrollLocked && (!pixelMode ||
            (magnitude >= pixelSnapThreshold && wheelGesture.delta === event.deltaY))) return;
        wheelGesture.delta += event.deltaY;
        if (pixelMode && Math.abs(wheelGesture.delta) < pixelSnapThreshold) return;

        // A single spike cannot restart momentum or queue a second transition.
        if ((sameDirection || sectionScrollLocked) && !repeated) return;
        wheelGesture.delta = 0;
        wheelGesture.peak = magnitude;
        wheelGesture.lastMagnitude = wheelGesture.peak;
        wheelGesture.low = Infinity;
        wheelGesture.pendingDirection = direction;
        applyPendingWheel();
    };

    const applyPendingWheel = function() {
        if (sectionScrollLocked || !wheelGesture || !wheelGesture.pendingDirection) return;
        const direction = wheelGesture.pendingDirection;
        wheelGesture.pendingDirection = 0;
        wheelGesture.usedDirection = direction;

        let currentIndex = 0;
        let nearestDistance = Number.POSITIVE_INFINITY;

        sections.forEach(function(section, index) {
            const distance = Math.abs(section.getBoundingClientRect().top);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                currentIndex = index;
            }
        });

        const targetIndex = Math.max(0, Math.min(sections.length - 1, currentIndex + direction));
        if (targetIndex === currentIndex) return;

        scrollToSection(sections[targetIndex]);
    };

    // A native smooth scroll may be interrupted before reaching its destination.
    const scheduleScrollEnd = function() {
        window.clearTimeout(nativeScrollTimer);
        // Two links may already be at the same document boundary.
        if (window.scrollY === nativeDestination) {
            nativeScrollTimer = null;
            rememberPosition(navigationTarget);
            navigationTarget = null;
            return;
        }
        nativeScrollTimer = window.setTimeout(function() {
            nativeScrollTimer = null;
            const reached = Math.abs(window.scrollY - nativeDestination) <= 1;
            const target = navigationTarget;
            navigationTarget = null;
            rememberPosition(reached ? target : null);
        }, nativeScrollEndDelay);
    };

    const getNaturalScrollDestination = function(target) {
        const margin = parseFloat(window.getComputedStyle(target).scrollMarginTop) ||
            getHeaderBottom();
        const top = target === startSection ? 0 : window.scrollY + target.getBoundingClientRect().top - margin;
        return Math.max(0, Math.min(top, root.scrollHeight - window.innerHeight));
    };

    const scrollNaturally = function(target) {
        cancelSectionScroll();
        nativeDestination = getNaturalScrollDestination(target);
        navigationTarget = target;
        updateActiveNavigation(target);
        window.scrollTo({ top: nativeDestination, behavior: reducedMotion() ? "instant" : "smooth" });
        scheduleScrollEnd();
    };

    const navigateToSection = function(target) {
        if (isFullscreen()) scrollToSection(target);
        else scrollNaturally(target);
    };

    const handlePageScroll = function() {
        if (viewportChanged() || (serviceDialog && serviceDialog.open)) return;
        if (nativeScrollTimer !== null) scheduleScrollEnd();
        if (!readingPosition || readingPosition.y !== window.scrollY) rememberPosition();
    };

    /* History, anchor links and back-to-top button */

    const returnToStart = function() {
        cancelSectionScroll();
        window.scrollTo(0, 0);
    };

    const pushNavigationHash = function(hash) {
        try {
            window.history.pushState(null, "", hash);
        } catch (error) {
            console.warn("Unable to update navigation history.", error);
        }
    };

    const topButtonThreshold = 80;
    const getScrollTop = function() {
        return window.pageYOffset || root.scrollTop || document.body.scrollTop || 0;
    };

    const updateTopButton = function() {
        if (!topButton) return;
        const display = getScrollTop() > topButtonThreshold ? "block" : "none";
        if (topButton.style.display !== display) topButton.style.display = display;
    };

    const scrollToTop = function() {
        if (window.location.hash !== startHash) pushNavigationHash(startHash);
        if (!startSection) {
            returnToStart();
            return;
        }
        scrollNaturally(startSection);
    };

    const initializeTopButton = function() {
        if (!topButton) return;
        topButton.addEventListener("click", scrollToTop);
        window.addEventListener("scroll", updateTopButton);
    };

    const initializeNavigation = function(closeServiceDialog) {
        window.addEventListener("popstate", function() {
            if (closeServiceDialog) closeServiceDialog();
            if (!startSection && (!window.location.hash || window.location.hash === startHash)) {
                returnToStart();
                return;
            }
            const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : startSection;
            if (target && target.matches(sectionSelector)) navigateToSection(target);
        });

        document.querySelectorAll('a[href^="#"]').forEach(function(link) {
            link.addEventListener("click", function(event) {
                const hash = link.getAttribute("href");
                if (!hash || hash === "#") return;
                const target = document.getElementById(hash.slice(1));
                if (!target && hash === startHash) {
                    event.preventDefault();
                    returnToStart();
                    return;
                }
                if (!target) return;

                event.preventDefault();
                navigateToSection(target);
                pushNavigationHash(hash);
            });
        });
    };

    /* Library shortcuts */

    const initializeLibraryShortcuts = function() {
        const shortcuts = document.querySelector(".library-shortcuts");
        if (!shortcuts) return;

        const toggle = shortcuts.querySelector(".library-toggle");
        const panel = shortcuts.querySelector(".library-panel");
        const backing = panel.querySelector("button");
        const badge = panel.querySelector(".library-badge");
        const compact = window.matchMedia(mobileMenuQuery + ", (any-pointer: coarse), (hover: none), (max-height: 510px)");

        const setBadgeOpen = function(open) {
            backing.setAttribute("aria-expanded", String(open));
            badge.hidden = !open;
        };

        const setPanelOpen = function(open) {
            toggle.setAttribute("aria-expanded", String(open));
            panel.hidden = compact.matches && !open;
            if (!open) setBadgeOpen(false);
        };

        const updateLayout = function() {
            const hadFocus = shortcuts.contains(document.activeElement);
            toggle.hidden = !compact.matches;
            setPanelOpen(false);
            if (hadFocus) {
                const target = compact.matches ? toggle : panel.querySelector("a");
                target.focus({ preventScroll: true });
            }
        };
        updateLayout();
        compact.addEventListener("change", updateLayout);

        toggle.addEventListener("click", function() {
            if (naviToggle && naviToggle.getAttribute("aria-expanded") === "true") naviToggle.click();
            setPanelOpen(panel.hidden);
        });
        backing.addEventListener("click", function() {
            setBadgeOpen(badge.hidden);
        });
        backing.addEventListener("pointerenter", function(event) {
            if (!compact.matches && event.pointerType === "mouse") setBadgeOpen(true);
        });
        panel.addEventListener("pointerleave", function() {
            if (!compact.matches && document.activeElement !== badge) setBadgeOpen(false);
        });

        const closeOutside = function(event) {
            if (badge.hidden && (panel.hidden || !compact.matches)) return;
            if (!shortcuts.contains(event.target) && !event.target.closest(".language-switch")) {
                setPanelOpen(false);
            }
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("focusin", closeOutside);
        document.addEventListener("keydown", function(event) {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            if (!badge.hidden) {
                setBadgeOpen(false);
                backing.focus({ preventScroll: true });
            } else if (compact.matches && !panel.hidden) {
                setPanelOpen(false);
                toggle.focus({ preventScroll: true });
            } else {
                return;
            }
            event.preventDefault();
        });
    };

    /* Mobile menu */

    const mobileMenuQuery = "(max-width: 1080px)"; // Match the navigation breakpoint in style.css.
    const initializeMobileMenu = function() {
        const navi = document.querySelector(".navi");
        if (!naviToggle || !navi) return;

        const updateMenuHeight = function() {
            navi.style.setProperty("--menu-viewport-height", window.visualViewport.height + "px");
        };
        const setMenuOpen = function(isOpen) {
            naviToggle.setAttribute("aria-expanded", String(isOpen));
            updateNavigationLabel();
            navi.classList.toggle("is-open", isOpen);
            if (window.visualViewport) {
                if (isOpen) {
                    updateMenuHeight();
                    window.visualViewport.addEventListener("resize", updateMenuHeight);
                } else {
                    window.visualViewport.removeEventListener("resize", updateMenuHeight);
                    navi.style.removeProperty("--menu-viewport-height");
                }
            }
        };

        naviToggle.addEventListener("click", function() {
            setMenuOpen(naviToggle.getAttribute("aria-expanded") !== "true");
        });

        document.addEventListener("keydown", function(event) {
            if (event.key !== "Escape" || event.defaultPrevented ||
                naviToggle.getAttribute("aria-expanded") !== "true") return;
            event.preventDefault();
            setMenuOpen(false);
            naviToggle.focus({ preventScroll: true });
        });

        navi.querySelectorAll("a").forEach(function(link) {
            link.addEventListener("click", function() {
                setMenuOpen(false);
            });
        });

        if (window.matchMedia) {
            const mobileMenu = window.matchMedia(mobileMenuQuery);
            mobileMenu.addEventListener("change", function(event) {
                if (!event.matches && naviToggle.getAttribute("aria-expanded") === "true") {
                    setMenuOpen(false);
                }
            });
        }
    };

    /* Fullscreen eligibility and geometry */

    const layoutTolerance = 1;
    const fullscreenEnterMargin = 16;
    const wideViewportQuery = "(width > 1000px)"; // Complement the flow breakpoint in style.css.
    const inputQueries = typeof window.matchMedia === "function" ? [
        window.matchMedia(wideViewportQuery),
        window.matchMedia("(pointer: fine)"),
        window.matchMedia("(hover: hover)"),
        window.matchMedia("(any-pointer: fine)"),
        window.matchMedia("(any-pointer: coarse)")
    ] : [];
    const fontSet = document.fonts;
    const hasFontLoading = fontSet && fontSet.ready && typeof fontSet.ready.then === "function";

    const canUseFullscreen = function() {
        const [wide, fine, hover, anyFine, coarse] = inputQueries;
        return (!window.visualViewport || window.visualViewport.scale <= 1.01) &&
            inputQueries.length > 0 && wide.matches && fine.matches && hover.matches &&
            anyFine.matches && !coarse.matches && navigator.maxTouchPoints === 0;
    };

    const fontsLoaded = function() {
        if (!hasFontLoading || fontSet.status !== "loaded") return false;
        const fonts = Array.from(fontSet);
        const styles = getComputedStyle(root);
        return ["--font-display", "--font-body"].every(function(variable) {
            const family = styles.getPropertyValue(variable).split(",")[0].trim().replace(/"/g, "");
            return fonts.some(function(font) {
                return font.family === family && font.status === "loaded";
            });
        });
    };

    const sectionFits = function(section, bounds) {
        const rect = section.getBoundingClientRect();
        if (Math.abs(rect.height - window.innerHeight) > layoutTolerance ||
            section.scrollHeight > section.clientHeight + layoutTolerance) return false;

        // Measure the FAQ and carousel viewports, not their scrollable or cloned contents.
        const elements = section.querySelectorAll(
            ":scope > *, .servSq, .servSq-cover-play, .track-player, .youtube-embed, " +
            ".testimonial-viewport, .testimonial-arrow, .testimonial-dots, #contact-email, .contact-actions button"
        );
        const isContact = section.id === contactId;
        const headingElement = isContact && section.querySelector("h2");
        const detailsElement = isContact && section.querySelector(".contact-details");
        let heading;
        let details;
        let hasContent = false;
        for (const element of elements) {
            if (element.matches("[hidden]")) continue;
            const box = element.getBoundingClientRect();
            if (element === headingElement) heading = box;
            if (element === detailsElement) details = box;
            if (!box.width || !box.height) continue;
            hasContent = true;
            if (box.top - rect.top < bounds.top || box.bottom - rect.top > bounds.bottom ||
                box.left < -layoutTolerance || box.right > window.innerWidth + layoutTolerance) return false;
        }

        if (isContact) {
            if (!headingElement || !detailsElement || !contactEmail ||
                !contactWriteButton || !contactCopyButton) return false;
            if (!heading) heading = headingElement.getBoundingClientRect();
            if (!details) details = detailsElement.getBoundingClientRect();
            return details.height > 0 && details.top >= heading.bottom + bounds.margin &&
                details.left >= rect.left - layoutTolerance && details.right <= rect.right + layoutTolerance;
        }
        return hasContent;
    };

    const measureFullscreen = function(headerHeight, footerHeight) {
        // Recheck the live DOM before probing the required direct children of main.
        const layoutSections = Array.from(document.querySelectorAll(layoutSectionSelector));
        if (layoutSections.length !== expectedSectionIds.length ||
            layoutSections.some(function(section, index) { return section.id !== expectedSectionIds[index]; })) return false;

        const x = window.scrollX;
        const y = window.scrollY;
        const needsProbe = !isFullscreen();
        const margin = needsProbe ? fullscreenEnterMargin : -layoutTolerance;
        const bounds = {
            top: headerHeight + margin,
            bottom: window.innerHeight - footerHeight - margin,
            margin: margin
        };

        // Keep the entire probe in one frame, including restoration after document shrinkage.
        try {
            if (needsProbe) root.dataset.layoutProbe = "fullscreen";
            return layoutSections.every(function(section) {
                return sectionFits(section, bounds);
            });
        } finally {
            if (needsProbe) delete root.dataset.layoutProbe;
            if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
        }
    };

    /* Layout updates and position restoration */

    // Compare delayed notifications with the committed layout, never with the probe.
    const observedSizes = new Map();
    const saveLayoutSizes = function() {
        for (const element of observedSizes.keys()) {
            observedSizes.set(element, element.getBoundingClientRect());
        }
    };

    const determineScrollMode = function() {
        let mode = "flow";
        try {
            const headerHeight = getHeaderBottom();
            const footerHeight = window.innerHeight - getFooterTop();
            if (headerHeight > 0 && footerHeight > 0) {
                root.style.setProperty("--header-height", headerHeight + "px");
                root.style.setProperty("--footer-height", footerHeight + "px");

                if (!isBeatsPage && canUseFullscreen() && fontsLoaded() &&
                    measureFullscreen(headerHeight, footerHeight)) {
                    mode = "fullscreen";
                }
            }
        } catch (error) {
            console.warn("Unable to measure the fullscreen layout.", error);
        }
        return mode;
    };

    const updatePositionAfterLayout = function(changed, resized) {
        if (!changed && navigationTarget) {
            if (nativeScrollTimer !== null && Math.abs(getNaturalScrollDestination(navigationTarget) - nativeDestination) > 1) {
                scrollNaturally(navigationTarget);
            }
            if (resized) rememberPosition();
        } else if (readingPosition && (changed || (resized && isFullscreen()))) {
            restorePosition(readingPosition);
            rememberPosition(readingPosition.section);
        } else if (readingPosition && !isFullscreen()) {
            const position = readingPosition;
            if (position.atEnd && position.section.id === contactId) {
                if (window.scrollY + window.innerHeight < root.scrollHeight - 1) window.scrollTo(0, root.scrollHeight);
            } else if (!position.atStart && position.content) {
                const offset = position.content.getBoundingClientRect().top - getHeaderBottom();
                const shift = offset - position.offset;
                if (Math.abs(shift) > 1) window.scrollTo(0, window.scrollY + shift);
            }
            rememberPosition(position.section);
        } else if (!readingPosition) {
            rememberPosition();
        }
    };

    let keepInitialFlow = false;
    const updateScrollMode = function() {
        if (serviceDialog && serviceDialog.open) return;
        keepInitialFlow = false;
        const mode = determineScrollMode();
        const changed = root.dataset.scrollMode !== mode;
        const resized = viewportChanged();
        const heightChanged = resized && readingPosition.height !== window.innerHeight;
        if (changed || (heightChanged && sectionScrollLocked)) cancelSectionScroll();
        if (changed) {
            wheelGesture = null;
            root.dataset.scrollMode = mode;
            if (isFullscreen()) {
                window.addEventListener("wheel", handleSectionWheel, { passive: false });
            } else {
                window.removeEventListener("wheel", handleSectionWheel);
            }
        }
        updatePositionAfterLayout(changed, resized);
        saveLayoutSizes();
        updateContentFade();
        if (checkCarouselVisibility) checkCarouselVisibility();
        updateTopButton();
    };

    const scheduleScrollMode = function() {
        if (layoutPending || (serviceDialog && serviceDialog.open)) return;
        layoutPending = true;
        window.requestAnimationFrame(function() {
            layoutPending = false;
            updateScrollMode();
        });
    };

    /* Layout observers and viewport events */

    const scheduleContentLayout = function() {
        // After the font deadline keep the visible flow layout until a new explicit measurement.
        if (keepInitialFlow) {
            scheduleContentFadeUpdate();
            return;
        }
        scheduleScrollMode();
    };

    const observeLayoutSizes = function() {
        let observer;
        try {
            if (typeof window.ResizeObserver === "function") {
                observer = new ResizeObserver(function(entries) {
                    const changed = entries.some(function(entry) {
                        const previous = observedSizes.get(entry.target);
                        const rect = entry.target.getBoundingClientRect();
                        return !previous || previous.width !== rect.width || previous.height !== rect.height;
                    });
                    if (changed) scheduleContentLayout();
                });
                const targets = document.querySelectorAll(
                    "header, footer, " + layoutSectionSelector + " > :not(dialog), #services .servSq, #work .servSq, #beats .servSq, " +
                    ".testimonial-viewport, .testimonial-card:not([aria-hidden]), .faq-item, " +
                    "#contact-email, .contact-actions"
                );
                targets.forEach(function(element) {
                    observedSizes.set(element, null);
                    observer.observe(element, { box: "border-box" });
                });
            }
        } catch (error) {
            observedSizes.clear();
            if (observer) observer.disconnect();
            console.warn("Unable to initialize ResizeObserver.", error);
        }
    };

    const watchLayout = function() {
        window.addEventListener("resize", scheduleScrollMode);
        if (window.visualViewport) {
            let scale = window.visualViewport.scale;
            window.visualViewport.addEventListener("resize", function() {
                // Initial scrollbar changes can fire resize without a new viewport or zoom.
                if (keepInitialFlow && !viewportChanged() && scale === window.visualViewport.scale) return;
                scale = window.visualViewport.scale;
                scheduleScrollMode();
            });
        }
        if (window.screen.orientation && window.screen.orientation.addEventListener) {
            window.screen.orientation.addEventListener("change", scheduleScrollMode);
        } else {
            window.addEventListener("orientationchange", scheduleScrollMode);
        }

        inputQueries.forEach(function(query) {
            query.addEventListener("change", scheduleScrollMode);
        });

        // maxTouchPoints has no dedicated change event.
        let touchPoints = navigator.maxTouchPoints;
        window.addEventListener("focus", function() {
            if (touchPoints !== navigator.maxTouchPoints) {
                touchPoints = navigator.maxTouchPoints;
                scheduleScrollMode();
            }
        });

        if (fontSet && fontSet.addEventListener) {
            fontSet.addEventListener("loadingdone", scheduleContentLayout);
            fontSet.addEventListener("loadingerror", scheduleContentLayout);
        }
        observeLayoutSizes();
        // Fixed-size media can finish loading without changing any measured boxes.
        if (!observedSizes.size) {
            document.addEventListener("load", function(event) {
                if (event.target.matches && event.target.matches("main img, main iframe")) {
                    scheduleContentLayout();
                }
            }, true);
        }
    };

    const positionInitialSection = function() {
        const hash = window.location.hash;
        if (!hash || (!isBeatsPage && hash !== "#" + contactId && hash !== "#work")) return;
        const target = document.getElementById(hash.slice(1));
        if (!target || !target.matches(sectionSelector)) return;

        const top = isFullscreen() ? window.scrollY + target.getBoundingClientRect().top :
            getNaturalScrollDestination(target);
        window.scrollTo(0, top);
        rememberPosition(target);
        updateContentFade();
        updateTopButton();
    };

    const initializeWorkVideo = function() {
        const work = document.getElementById("work");
        const frame = work && work.querySelector("iframe.youtube-embed[data-src]");
        if (!frame) return;

        const loadVideo = function() {
            frame.src = frame.dataset.src;
            frame.removeAttribute("data-src");
        };

        if (typeof window.IntersectionObserver !== "function") {
            loadVideo();
            return;
        }

        const observer = new IntersectionObserver(function(entries) {
            if (!entries.some(function(entry) { return entry.isIntersecting; })) return;
            observer.disconnect();
            loadVideo();
        }, { rootMargin: "400px 0px" });
        observer.observe(work);
    };

    const initializeLayout = async function() {
        if (!header || !footer || !sections.length) {
            console.warn("Missing header, footer or sections. Using flow layout.");
        }
        // The embedded player does not dispatch focusin in the parent document.
        window.addEventListener("blur", function() {
            if (!header || !footer) return;
            window.requestAnimationFrame(function() {
                const frame = document.activeElement;
                if (!frame || !frame.matches("iframe.youtube-embed")) return;

                const rect = frame.getBoundingClientRect();
                if (rect.top < getHeaderBottom() || rect.bottom > getFooterTop()) {
                    frame.scrollIntoView({ block: "nearest", inline: "nearest" });
                }
            });
        });

        window.addEventListener("scroll", handlePageScroll, { passive: true });
        const deadline = performance.now() + layoutWaitLimit;
        if (root.hasAttribute("data-intro-pending")) {
            root.dataset.introPending = "layout";
            window.addEventListener("pagehide", finishIntro, { once: true });
            if (hasFontLoading) {
                const timeout = new Promise(function(resolve) {
                    window.setTimeout(resolve, layoutWaitLimit);
                });
                await Promise.race([fontSet.ready, timeout]);
            }
        }

        watchLayout();
        const pending = root.hasAttribute("data-intro-pending");
        if (!isBeatsPage && !pending) {
            // The fallback has already exposed flow. Do not move the page under the reader.
            keepInitialFlow = true;
            saveLayoutSizes();
            rememberPosition();
        } else {
            updateScrollMode();
            keepInitialFlow = pending && hasFontLoading && fontSet.status === "loading";
        }
        positionInitialSection();
        if (isBeatsPage) return;

        if (pending) {
            // Paint the final geometry while hidden, including any initial fragment jump.
            const nextFrame = function() {
                return new Promise(function(resolve) { window.requestAnimationFrame(resolve); });
            };
            await nextFrame();
            do {
                await nextFrame();
            } while (layoutPending && performance.now() < deadline);
            startIntro();
        }
        initializeSectionVisibility();
    };

    /* Page startup */

    initializeTopButton();
    initializeMediaProtection();
    initializeAboutPhotos();
    const closeServiceDialog = initializeServiceDialog();
    initializeLanguageSwitch();
    initializeFaq();
    initializeContentFade();
    updateActiveNavigation(sections[0]);
    initializeContact();
    initializeContactForm();
    initializeNavigation(closeServiceDialog);
    initializeMobileMenu();
    initializeLibraryShortcuts();
    initializeAudioPlayers();
    initializeFooterYear();
    const syncCarouselMotion = initializeCarousel();
    initializeMotionPreferences(syncCarouselMotion);

    // Localize generated controls before measuring the translated page.
    restoreLanguage();
    initializeLayout().catch(function(error) {
        finishIntro();
        console.error("Unable to initialize the page layout.", error);
    });
    initializeWorkVideo();
});
