/* Start at the top of the page and clear the initial URL fragment. */
if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
}

window.scrollTo(0, 0);

if (window.location.hash) {
    if ("replaceState" in window.history) {
        try {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch (error) {
            console.warn("Unable to clear the initial URL fragment.", error);
        }
    } else {
        window.location.hash = "";
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const root = document.documentElement;
    root.dataset.scrollMode = "flow";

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

    const languageButtons = document.querySelectorAll(".language-switch button");
    let activeLanguage = "pl";

    const naviToggle = document.querySelector(".navi-toggle");

    const updateNavigationLabel = function() {
        if (!naviToggle) return;

        const isOpen = naviToggle.getAttribute("aria-expanded") === "true";
        const label = activeLanguage === "en"
            ? (isOpen ? "Close menu" : "Open menu")
            : (isOpen ? "Zamknij menu" : "Otwórz menu");

        naviToggle.setAttribute("aria-label", label);
        naviToggle.setAttribute("title", label);
    };

    const playbackControls = [];
    const isAudioPlaying = function(audio) {
        return !audio.paused && !audio.ended;
    };
    const isValidDuration = function(seconds) {
        return Number.isFinite(seconds) && seconds > 0;
    };
    const updatePlaybackLabel = function(coverButton, isPlaying) {
        const label = activeLanguage === "en"
            ? (isPlaying ? "Pause track" : "Play track")
            : (isPlaying ? "Wstrzymaj utwór" : "Odtwórz utwór");

        coverButton.setAttribute("aria-label", label);
        coverButton.setAttribute("title", label);
    };

    const faqItems = [];
    document.querySelectorAll("#faq .faq-item").forEach(function(item) {
        const button = item.querySelector(".faq-question button");
        const answer = item.querySelector(".faq-answer");
        if (!button || !answer) return;
        faqItems.push({ item, button, answer });
    });

    const updateFaqTitle = function(button, isOpen) {
        const title = activeLanguage === "en"
            ? (isOpen ? "Collapse answer" : "Expand answer")
            : (isOpen ? "Zwiń odpowiedź" : "Rozwiń odpowiedź");

        button.setAttribute("title", title);
    };

const setLanguage = function(language) {

    // Dopuszczalne języki: PL i EN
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

    // Aktualizacja języka dokumentu
    root.setAttribute("lang", language);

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

    const serviceDialog = document.querySelector("#service-details-dialog");
    const serviceDialogClose = serviceDialog && serviceDialog.querySelector(".service-dialog-close");
    const serviceCards = document.querySelectorAll("#services .squares .servSq");

    const initializeServiceDialog = function() {
        if (!serviceDialog || !serviceDialogClose) {
            if (serviceCards.length) console.warn("Missing service dialog or close button.");
            return;
        }
        let dialogIcon = serviceDialog.querySelector(".service-dialog-icon");
        let activeServiceCard = null;
        let previousScrollY = null;
        let previousOverflow = null;
        const serviceDialogContent = serviceDialog.querySelector(".service-dialog-content");
        const sharedServiceDialogList = serviceDialog.querySelector(".service-dialog-shared-list");
        const customServiceDialogList = serviceDialog.querySelector(".service-dialog-custom-list");
        const previousServiceButton = serviceDialog.querySelector(".service-dialog-previous");
        const nextServiceButton = serviceDialog.querySelector(".service-dialog-next");
        if (!dialogIcon || !serviceDialogContent || !sharedServiceDialogList ||
            !customServiceDialogList || !previousServiceButton || !nextServiceButton) {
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

            const card = activeServiceCard;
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
                    rememberPosition(card.closest(".content"));
                }
            }
        };

        const closeServiceDialog = function() {
            if (serviceDialog.open) serviceDialog.close();
            restorePageScroll();
        };

        const openServiceDialog = function(card) {
            const contentTemplate = card.querySelector("template.service-dialog-content");
            if (!contentTemplate) {
                console.error("Missing service dialog content template.", card);
                return;
            }

            const cardTitle = card.querySelector("p");
            if (!cardTitle) {
                console.error("Missing service dialog title.", card);
                return;
            }

            if (!serviceDialog.open && previousOverflow) restorePageScroll();
            cancelSectionScroll();
            // Opening can precede the scroll event that records the new position.
            if (!serviceDialog.open && !viewportChanged()) rememberPosition(card.closest(".content"));
            activeServiceCard = card;
            const content = contentTemplate.content.cloneNode(true);
            const dialogTitle = document.createElement("h2");
            dialogTitle.id = "service-dialog-title";
            Array.prototype.forEach.call(cardTitle.childNodes, function(node) {
                dialogTitle.appendChild(node.cloneNode(true));
            });
            content.insertBefore(dialogTitle, content.firstChild);

            const serviceListTemplate = content.querySelector(".service-dialog-service-list");
            while (customServiceDialogList.firstChild) {
                customServiceDialogList.removeChild(customServiceDialogList.firstChild);
            }
            if (serviceListTemplate) {
                while (serviceListTemplate.firstChild) {
                    customServiceDialogList.appendChild(serviceListTemplate.firstChild);
                }
                serviceListTemplate.parentNode.removeChild(serviceListTemplate);
                sharedServiceDialogList.hidden = true;
                customServiceDialogList.hidden = false;
            } else {
                sharedServiceDialogList.hidden = false;
                customServiceDialogList.hidden = true;
            }
            while (serviceDialogContent.firstChild) {
                serviceDialogContent.removeChild(serviceDialogContent.firstChild);
            }
            serviceDialogContent.appendChild(content);

            const scrollY = window.pageYOffset;
            const serviceIcon = card.querySelector("svg");
            if (serviceIcon) {
                const clonedIcon = serviceIcon.cloneNode(true);
                clonedIcon.setAttribute("class", "service-dialog-icon");
                clonedIcon.setAttribute("aria-hidden", "true");
                dialogIcon.replaceWith(clonedIcon);
                dialogIcon = clonedIcon;
            }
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
            card.classList.add("service-card");
            card.setAttribute("role", "button");
            card.setAttribute("tabindex", "0");
            card.setAttribute("aria-haspopup", "dialog");
            card.setAttribute("aria-controls", "service-details-dialog");

            card.addEventListener("click", function() {
                openServiceDialog(card);
            });
            card.addEventListener("keydown", function(event) {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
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
    const closeServiceDialog = initializeServiceDialog();

    languageButtons.forEach(function(button) {
        button.addEventListener("click", function() {
            const language = button.getAttribute("data-language");
            if (language === activeLanguage) return;
            setLanguage(language);
            scheduleScrollMode();
        });
    });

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
                rememberPosition(selected.item.closest(".content"));
            }
            scheduleScrollMode();
        });
    });

    const isFullscreen = function() {
        return root.dataset.scrollMode === "fullscreen";
    };

    let openVolumeDropdown = null;
    const positionVolumePanel = function(dropdown) {
        const panel = dropdown.querySelector(".track-player-dropdown-content");
        const previous = dropdown.closest(".servSq").previousElementSibling;
        const previousPlayer = previous && previous.querySelector(".track-player");
        const limit = Math.max(getHeaderBottom(), previousPlayer ? previousPlayer.getBoundingClientRect().bottom : 0);
        const gap = parseFloat(window.getComputedStyle(dropdown).getPropertyValue("--volume-gap"));
        const spaceAbove = dropdown.getBoundingClientRect().top - limit;
        dropdown.classList.toggle("is-inline", spaceAbove < panel.offsetHeight + gap);
    };

    const fadeTargets = document.querySelectorAll(".content > *");
    let fadeFrame = null;
    let layoutPending = false;
    const updateContentFade = function() {
        if (fadeFrame !== null) {
            if (window.cancelAnimationFrame) window.cancelAnimationFrame(fadeFrame);
            fadeFrame = null;
        }
        if (openVolumeDropdown) positionVolumePanel(openVolumeDropdown);
        const fullscreen = isFullscreen();
        const viewportHeight = window.innerHeight;
        const fadeSize = Math.min(144, viewportHeight * 0.2);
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

    window.addEventListener("scroll", scheduleContentFadeUpdate);
    window.addEventListener("resize", scheduleContentFadeUpdate);
    document.addEventListener("focusin", scheduleContentFadeUpdate);
    document.addEventListener("focusout", scheduleContentFadeUpdate);
    updateContentFade();

    const motionQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedMotion = function() {
        return motionQuery && motionQuery.matches;
    };
    const container = document.querySelector(".container");
    const finishIntro = function() {
        document.body.classList.remove("initial-fade-in");
        if (container) container.classList.remove("initial-fade-in");
    };
    let introTimer;
    if (!reducedMotion()) {
        document.body.classList.add("initial-fade-in");
        if (container) {
            container.classList.remove("initial-fade-in");
            void container.offsetWidth;
            container.classList.add("initial-fade-in");
        }
        introTimer = window.setTimeout(finishIntro, 3000);
    }

    const sections = document.querySelectorAll(".content");
    const navigationLinks = document.querySelectorAll(".navi a[href^='#']");
    let activeSection = null;
    const updateActiveNavigation = function(currentSection) {
        if (currentSection === activeSection) return;
        activeSection = currentSection;

        navigationLinks.forEach(function(link) {
            const isCurrent = currentSection &&
                link.getAttribute("href") === "#" + currentSection.id;
            const isActive = isCurrent && currentSection.id !== "home";
            link.classList.toggle("is-current", Boolean(isCurrent));
            link.classList.toggle("is-active", Boolean(isActive));
            if (isCurrent) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
    };

    updateActiveNavigation(sections[0]);

    let navigationTarget = null;
    let nativeScrollTimer = null;
    let nativeDestination = 0;

    let sectionSnapLocked = false;
    let sectionScrollAnimationFrame = null;

    const cancelSectionScroll = function() {
        if (nativeScrollTimer !== null) {
            window.clearTimeout(nativeScrollTimer);
            nativeScrollTimer = null;
            window.scrollTo(0, window.scrollY);
        }
        navigationTarget = null;
        if (sectionScrollAnimationFrame !== null) {
            if (window.cancelAnimationFrame) window.cancelAnimationFrame(sectionScrollAnimationFrame);
            else window.clearTimeout(sectionScrollAnimationFrame);
        }
        sectionScrollAnimationFrame = null;
        sectionSnapLocked = false;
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
        sectionSnapLocked = true;
        const startY = window.pageYOffset;
        const targetY = startY + section.getBoundingClientRect().top;
        const startTime = window.performance.now();
        const duration = 500;
        const animateSectionScroll = function(currentTime) {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;
            window.scrollTo(0, startY + (targetY - startY) * easedProgress);

            if (progress < 1) {
                sectionScrollAnimationFrame = window.requestAnimationFrame(animateSectionScroll);
            } else {
                sectionScrollAnimationFrame = null;
                sectionSnapLocked = false;
                navigationTarget = null;
                rememberPosition(section);
            }
        };
        sectionScrollAnimationFrame = window.requestAnimationFrame(animateSectionScroll);
    };

    // Keep tracking momentum after the section animation has finished.
    let wheelGesture = null;
    const handleSectionWheel = function(event) {
        if (serviceDialog && serviceDialog.open) return;
        if (!sections.length || !isFullscreen() || event.ctrlKey || !event.cancelable || event.deltaY === 0) return;

        const pixelMode = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL;
        const idleGap = pixelMode ? 180 : 90;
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

        if (!wheelGesture || event.timeStamp - wheelGesture.lastTime >= idleGap) {
            wheelGesture = {
                faqList: canScrollFaq ? faqList : null,
                usedDirection: 0,
                delta: 0
            };
        }
        wheelGesture.lastTime = event.timeStamp;

        // A gesture started inside the FAQ stays there even at the list boundary.
        if (wheelGesture.faqList && wheelGesture.faqList === faqList && canScrollFaq) return;
        event.preventDefault();
        if (wheelGesture.faqList) return;

        // Ignore small reversals, but allow a deliberate change of direction.
        if (Math.sign(wheelGesture.delta) !== direction) wheelGesture.delta = 0;
        if (wheelGesture.usedDirection === direction) return;
        wheelGesture.delta += event.deltaY;
        if (pixelMode && Math.abs(wheelGesture.delta) < 12) return;

        wheelGesture.usedDirection = direction;
        wheelGesture.delta = 0;
        if (sectionSnapLocked) return;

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

    const playSectionFadeIn = function(section) {
        if (reducedMotion() || section.classList.contains("section-fade-in")) return;
        section.classList.add("section-fade-in");
    };

    const home = document.querySelector("#home");
    const returnToStart = function() {
        cancelSectionScroll();
        window.scrollTo(0, 0);
    };

    /* Check section visibility on scroll and resize if IntersectionObserver is unavailable. */
    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) playSectionFadeIn(entry.target);
                else entry.target.classList.remove("section-fade-in");
            });
        }, {
            threshold: 0.15
        });

        sections.forEach(function(section) {
            if (section !== home) sectionObserver.observe(section);
        });
    } else {
        const checkVisibleSections = function() {
            sections.forEach(function(section) {
                if (section === home) return;
                const rect = section.getBoundingClientRect();
                if (rect.top < window.innerHeight * 0.85 && rect.bottom > 0) {
                    playSectionFadeIn(section);
                } else {
                    section.classList.remove("section-fade-in");
                }
            });
        };
        window.addEventListener("scroll", checkVisibleSections);
        window.addEventListener("resize", checkVisibleSections);
        checkVisibleSections();
    }

    const contactEmail = document.querySelector("#contact-email");
    const contactWriteButton = document.querySelector("#contact-write");
    const contactCopyButton = document.querySelector("#contact-copy");
    if (contactEmail && contactWriteButton && contactCopyButton) {
        const emailAddress = contactEmail.textContent.trim();
        const showCopyMessage = function(copied) {
            if (copied) {
                const message = activeLanguage === "en"
                    ? "Email address copied: "
                    : "Skopiowano adres email: ";
                window.alert(message + emailAddress);
                return;
            }

            window.alert(activeLanguage === "en"
                ? "Failed to copy email address."
                : "Nie udało się skopiować adresu e-mail.");
        };

        contactWriteButton.addEventListener("click", function() {
            window.location.href = "mailto:" + emailAddress;
        });

        let copyInProgress = false;
        contactCopyButton.addEventListener("click", async function() {
            if (copyInProgress) return;
            copyInProgress = true;
            let copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(emailAddress);
                    copied = true;
                } else {
                    const temporaryInput = document.createElement("textarea");
                    temporaryInput.value = emailAddress;
                    temporaryInput.setAttribute("readonly", "");
                    temporaryInput.style.position = "fixed";
                    temporaryInput.style.opacity = "0";
                    document.body.appendChild(temporaryInput);
                    try {
                        temporaryInput.select();
                        copied = document.execCommand("copy");
                    } finally {
                        document.body.removeChild(temporaryInput);
                    }
                }
            } catch (error) {
                console.error("Nie udało się skopiować adresu e-mail.", error);
            } finally {
                copyInProgress = false;
            }
            showCopyMessage(copied);
        });
    }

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
        }, 150);
    };

    const getFlowDestination = function(target) {
        const margin = parseFloat(window.getComputedStyle(target).scrollMarginTop) ||
            getHeaderBottom();
        const top = target === home ? 0 : window.scrollY + target.getBoundingClientRect().top - margin;
        return Math.max(0, Math.min(top, root.scrollHeight - window.innerHeight));
    };

    const scrollNaturally = function(target) {
        cancelSectionScroll();
        nativeDestination = getFlowDestination(target);
        navigationTarget = target;
        updateActiveNavigation(target);
        window.scrollTo({ top: nativeDestination, behavior: reducedMotion() ? "instant" : "smooth" });
        scheduleScrollEnd();
    };

    const navigateToSection = function(target) {
        if (isFullscreen()) scrollToSection(target);
        else scrollNaturally(target);
    };

    window.addEventListener("popstate", function() {
        if (closeServiceDialog) closeServiceDialog();
        if (!home && (!window.location.hash || window.location.hash === "#home")) {
            returnToStart();
            return;
        }
        const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : home;
        if (target && target.classList.contains("content")) navigateToSection(target);
    });

    const pushNavigationHash = function(hash) {
        try {
            window.history.pushState(null, "", hash);
        } catch (error) {
            console.warn("Unable to update navigation history.", error);
        }
    };

    document.querySelectorAll('a[href^="#"]').forEach(function(link) {
        link.addEventListener("click", function(event) {
            const hash = link.getAttribute("href");
            if (!hash || hash === "#") return;
            const target = document.getElementById(hash.slice(1));
            if (!target && hash === "#home") {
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

    const navi = document.querySelector(".navi");

    if (naviToggle && navi) {
        const setMenuOpen = function(isOpen) {
            naviToggle.setAttribute("aria-expanded", String(isOpen));
            updateNavigationLabel();
            navi.classList.toggle("is-open", isOpen);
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

        window.addEventListener("resize", function() {
            if (window.innerWidth > 1080 && naviToggle.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false);
            }
        });
    }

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

    const trackPlayers = document.querySelectorAll("#work .track-player");
    trackPlayers.forEach(function(player) {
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

        const syncPlaybackState = function() {
            // A delayed play event must never stop the newly selected track.
            const selected = activePlayback && activePlayback.audio === audio;
            if (!selected && !audio.paused) audio.pause();
            const isPlaying = isAudioPlaying(audio);
            trackCard.classList.toggle("is-playing", isPlaying);

            if (coverIcon) {
                coverIcon.setAttribute("href", isPlaying ? "#player-pause-icon" : "#track-play-icon");
            }
            updatePlaybackLabel(coverButton, isPlaying);
            coverButton.setAttribute("aria-pressed", String(isPlaying));
        };

        syncPlaybackState();

        const togglePlayback = async function() {
            const pauseRequested = activePlayback && activePlayback.audio === audio &&
                (activePlayback.pending || isAudioPlaying(audio));
            stopPlayback();
            if (pauseRequested) return;

            // Each start has its own identity, including a rapid A → B → A switch.
            const request = { audio, sync: syncPlaybackState, pending: true };
            activePlayback = request;
            try {
                await audio.play();
            } catch (error) {
                if (activePlayback !== request) return;
                stopPlayback();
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

        coverButton.addEventListener("click", togglePlayback);
        audio.addEventListener("play", syncPlaybackState);
        audio.addEventListener("pause", syncPlaybackState);
        audio.addEventListener("ended", syncPlaybackState);
        audio.addEventListener("loadedmetadata", updateDuration);
        audio.addEventListener("error", function() {
            console.error("Unable to load audio track.", audio.error);
        });
        audio.addEventListener("timeupdate", function() {
            const durationSeconds = audio.duration;
            if (!isValidDuration(durationSeconds)) return;
            seek.value = audio.currentTime / durationSeconds * 100;
            const time = formatTrackTime(audio.currentTime);
            if (currentTime.textContent !== time) currentTime.textContent = time;
        });
        seek.addEventListener("input", function() {
            const durationSeconds = audio.duration;
            if (!isValidDuration(durationSeconds)) return;
            audio.currentTime = Number(seek.value) / 100 * durationSeconds;
        });

        if (volume) {
            audio.volume = Number(volume.value);
            volume.addEventListener("input", function() {
                audio.volume = Number(volume.value);
            });
        }

        player.querySelectorAll(".track-player-dropdown-button").forEach(function(button) {
            const dropdown = button.closest(".track-player-dropdown");
            const content = dropdown && dropdown.querySelector(".track-player-dropdown-content");
            if (!content || !volume || !content.contains(volume)) {
                console.warn("Incomplete volume panel.", player);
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
    });

    document.addEventListener("click", function() {
        if (openVolumeDropdown) setVolumeDropdown(null);
    });

    const yearElement = document.querySelector("#currentYear");
      if (yearElement) {
          const now = new Date();
          const currentYear = now.getFullYear();
          yearElement.textContent = currentYear;
      }

    let checkCarouselVisibility = null;
    const initializeCarousel = function() {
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
            const labelPl = "Pokaż opinię " + (index + 1);
            const labelEn = "Show testimonial " + (index + 1);
            dot.setAttribute("data-lang-pl-aria-label", labelPl);
            dot.setAttribute("data-lang-en-aria-label", labelEn);
            dot.setAttribute("data-lang-pl-title", labelPl);
            dot.setAttribute("data-lang-en-title", labelEn);
            dot.addEventListener("click", function() {
                pendingSteps = 0;
                window.clearTimeout(resetTimer);
                activeIndex = index;
                trackIndex = cardCount + index;
                updateCarousel();
                syncAutoplay();
            });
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

        let pendingSteps = 0;
        let resetTimer;

        const onClone = function() {
            return trackIndex !== cardCount + activeIndex;
        };

        const resetToOriginal = function() {
            if (!onClone()) return;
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
                move(direction);
            }
        };

        const move = function(direction) {
            if (onClone()) {
                pendingSteps += direction;
                return;
            }

            trackIndex = cardCount + activeIndex + direction;
            activeIndex = (activeIndex + direction + cardCount) % cardCount;
            if (reducedMotion()) trackIndex = cardCount + activeIndex;
            updateCarousel();

            if (onClone()) {
                // Allow the 500 ms transition to finish even if transitionend is lost.
                resetTimer = window.setTimeout(resetToOriginal, 600);
            }
        };

        previousButton.addEventListener("click", function() {
            move(-1);
            syncAutoplay();
        });
        nextButton.addEventListener("click", function() {
            move(1);
            syncAutoplay();
        });

        track.addEventListener("transitionend", function(event) {
            if (event.target === track && event.propertyName === "transform") {
                resetToOriginal();
            }
        });

        let resizePending = false;
        window.addEventListener("resize", function() {
            if (resizePending) return;
            if (!window.requestAnimationFrame) {
                updateCarousel();
                return;
            }
            resizePending = true;
            window.requestAnimationFrame(function() {
                resizePending = false;
                updateCarousel();
            });
        });
        updateCarousel();

        let autoplay = null;
        let visible = false;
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
                move(1);
            }, 5000);
        };
        const setVisible = function(value) {
            if (visible === value) return;
            visible = value;
            syncAutoplay();
        };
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

    const syncCarouselMotion = initializeCarousel();
    const updateMotion = function() {
        if (reducedMotion()) {
            window.clearTimeout(introTimer);
            finishIntro();
            sections.forEach(function(section) {
                section.classList.remove("section-fade-in");
            });
            if (navigationTarget) navigateToSection(navigationTarget);
            else if (sectionScrollAnimationFrame !== null) {
                cancelSectionScroll();
                window.scrollTo(0, 0);
            }
        }
        if (syncCarouselMotion) syncCarouselMotion();
    };
    if (motionQuery) {
        if (motionQuery.addEventListener) motionQuery.addEventListener("change", updateMotion);
        else if (motionQuery.addListener) motionQuery.addListener(updateMotion);
    }

    const initiallyActiveLanguage = document.querySelector(".language-switch button.is-active");
    setLanguage(initiallyActiveLanguage ? initiallyActiveLanguage.getAttribute("data-language") : "pl");

    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    const getHeaderBottom = function() {
        return header ? header.getBoundingClientRect().bottom : 0;
    };
    const getFooterTop = function() {
        return footer ? footer.getBoundingClientRect().top : window.innerHeight;
    };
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

    const sectionIds = ["home", "about", "services", "work", "testimonials", "faq", "contact"];
    const tolerance = 1;
    const enterMargin = 16;

    const inputQueries = typeof window.matchMedia === "function" ? [
        window.matchMedia("(min-width: 1001px)"),
        window.matchMedia("(pointer: fine)"),
        window.matchMedia("(hover: hover)"),
        window.matchMedia("(any-pointer: fine)"),
        window.matchMedia("(any-pointer: coarse)")
    ] : [];

    const canUseFullscreen = function() {
        const [wide, fine, hover, anyFine, coarse] = inputQueries;
        return typeof window.requestAnimationFrame === "function" &&
            (!window.visualViewport || window.visualViewport.scale <= 1.01) &&
            inputQueries.length > 0 && wide.matches && fine.matches && hover.matches &&
            anyFine.matches && !coarse.matches && navigator.maxTouchPoints === 0;
    };

    const fontsLoaded = function() {
        if (!document.fonts || !document.fonts.ready || typeof document.fonts.ready.then !== "function" ||
            document.fonts.status !== "loaded") return false;
        const fonts = Array.from(document.fonts);
        return ["Michroma", "Montserrat"].every(function(family) {
            return fonts.some(function(font) {
                return font.family === family && font.status === "loaded";
            });
        });
    };

    const sectionFits = function(section, bounds) {
        const rect = section.getBoundingClientRect();
        if (Math.abs(rect.height - window.innerHeight) > tolerance ||
            section.scrollHeight > section.clientHeight + tolerance) return false;

        // Measure the FAQ and carousel viewports, not their scrollable or cloned contents.
        const elements = section.querySelectorAll(
            ":scope > *, .servSq, .servSq-cover-play, .track-player, .youtube-embed, " +
            ".testimonial-viewport, .testimonial-arrow, .testimonial-dots, #contact-email, .contact-actions button"
        );
        const isContact = section.id === "contact";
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
                box.left < -tolerance || box.right > window.innerWidth + tolerance) return false;
        }

        if (isContact) {
            if (!headingElement || !detailsElement || !contactEmail ||
                !contactWriteButton || !contactCopyButton) return false;
            if (!heading) heading = headingElement.getBoundingClientRect();
            if (!details) details = detailsElement.getBoundingClientRect();
            return details.height > 0 && details.top >= heading.bottom + bounds.margin &&
                details.left >= rect.left - tolerance && details.right <= rect.right + tolerance;
        }
        return hasContent;
    };

    const measureFullscreen = function(headerHeight, footerHeight) {
        const layoutSections = Array.from(document.querySelectorAll("main > .content"));
        if (layoutSections.length !== sectionIds.length ||
            layoutSections.some(function(section, index) { return section.id !== sectionIds[index]; })) return false;

        const x = window.scrollX;
        const y = window.scrollY;
        const margin = isFullscreen() ? -tolerance : enterMargin;
        const bounds = {
            top: headerHeight + margin,
            bottom: window.innerHeight - footerHeight - margin,
            margin: margin
        };

        // Keep the entire probe in one frame, including restoration after document shrinkage.
        try {
            root.dataset.layoutProbe = "fullscreen";
            return layoutSections.every(function(section) {
                return sectionFits(section, bounds);
            });
        } finally {
            delete root.dataset.layoutProbe;
            if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
        }
    };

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

    window.addEventListener("scroll", function() {
        if (viewportChanged() || (serviceDialog && serviceDialog.open)) return;
        if (nativeScrollTimer !== null) scheduleScrollEnd();
        if (!readingPosition || readingPosition.y !== window.scrollY) rememberPosition();
    }, { passive: true });

    // Compare delayed notifications with the committed layout, never with the probe.
    const observedSizes = new Map();
    const saveLayoutSizes = function() {
        for (const element of observedSizes.keys()) {
            observedSizes.set(element, element.getBoundingClientRect());
        }
    };

    const updateScrollMode = function() {
        if (serviceDialog && serviceDialog.open) return;
        let mode = "flow";
        try {
            const headerHeight = getHeaderBottom();
            const footerHeight = window.innerHeight - getFooterTop();
            if (headerHeight > 0 && footerHeight > 0) {
                root.style.setProperty("--header-height", headerHeight + "px");
                root.style.setProperty("--footer-height", footerHeight + "px");

                if (canUseFullscreen() && fontsLoaded() &&
                    measureFullscreen(headerHeight, footerHeight)) {
                    mode = "fullscreen";
                }
            }
        } catch (error) {
            console.warn("Unable to measure the fullscreen layout.", error);
        }
        const changed = root.dataset.scrollMode !== mode;
        const resized = viewportChanged();
        const heightChanged = resized && readingPosition.height !== window.innerHeight;
        if (changed || (heightChanged && sectionSnapLocked)) cancelSectionScroll();
        if (changed) {
            wheelGesture = null;
            root.dataset.scrollMode = mode;
            if (isFullscreen()) {
                window.addEventListener("wheel", handleSectionWheel, { passive: false });
            } else {
                window.removeEventListener("wheel", handleSectionWheel);
            }
        }
        if (!changed && navigationTarget) {
            if (nativeScrollTimer !== null && Math.abs(getFlowDestination(navigationTarget) - nativeDestination) > 1) {
                scrollNaturally(navigationTarget);
            }
            if (resized) rememberPosition();
        } else if (readingPosition && (changed || (resized && isFullscreen()))) {
            restorePosition(readingPosition);
            rememberPosition(readingPosition.section);
        } else if (readingPosition && !isFullscreen()) {
            const position = readingPosition;
            if (position.atEnd && position.section.id === "contact") {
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
        saveLayoutSizes();
        updateContentFade();
        if (checkCarouselVisibility) checkCarouselVisibility();
        scrollFunction();
    };

    const scheduleScrollMode = function() {
        if (layoutPending || (serviceDialog && serviceDialog.open)) return;
        layoutPending = true;
        const run = function() {
            layoutPending = false;
            updateScrollMode();
        };
        if (typeof window.requestAnimationFrame === "function") {
            window.requestAnimationFrame(run);
        } else {
            run();
        }
    };

    let layoutWatchStarted = false;
    const watchLayout = function() {
        if (layoutWatchStarted) return;
        layoutWatchStarted = true;

        window.addEventListener("resize", scheduleScrollMode);
        if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleScrollMode);
        if (window.screen.orientation && window.screen.orientation.addEventListener) {
            window.screen.orientation.addEventListener("change", scheduleScrollMode);
        } else {
            window.addEventListener("orientationchange", scheduleScrollMode);
        }

        inputQueries.forEach(function(query) {
            if (query.addEventListener) query.addEventListener("change", scheduleScrollMode);
            else if (query.addListener) query.addListener(scheduleScrollMode);
        });

        // maxTouchPoints has no dedicated change event.
        let touchPoints = navigator.maxTouchPoints;
        window.addEventListener("focus", function() {
            if (touchPoints !== navigator.maxTouchPoints) {
                touchPoints = navigator.maxTouchPoints;
                scheduleScrollMode();
            }
        });

        if (document.fonts && document.fonts.addEventListener) {
            document.fonts.addEventListener("loadingdone", scheduleScrollMode);
            document.fonts.addEventListener("loadingerror", scheduleScrollMode);
        }
        document.addEventListener("load", function(event) {
            if (event.target.matches && event.target.matches("main img, main iframe")) {
                scheduleScrollMode();
            }
        }, true);

        let observer;
        try {
            if (typeof window.ResizeObserver === "function") {
                observer = new ResizeObserver(function(entries) {
                    const changed = entries.some(function(entry) {
                        const previous = observedSizes.get(entry.target);
                        const rect = entry.target.getBoundingClientRect();
                        return !previous || previous.width !== rect.width || previous.height !== rect.height;
                    });
                    if (changed) scheduleScrollMode();
                });
                const targets = document.querySelectorAll(
                    "header, footer, main > .content > :not(dialog), #services .servSq, #work .servSq, " +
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
        } finally {
            scheduleScrollMode();
        }
    };

    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
        document.fonts.ready.then(watchLayout, watchLayout).catch(function(error) {
            console.error("Unable to initialize layout listeners.", error);
            scheduleScrollMode();
        });
    } else {
        watchLayout();
    }

    window.topFunction = function() {
        if (window.location.hash !== "#home") pushNavigationHash("#home");
        if (!home) {
            returnToStart();
            return;
        }
        if (reducedMotion() || "scrollBehavior" in root.style) {
            scrollNaturally(home);
            return;
        }

        // Preserve the linear fallback on browsers without native smooth scrolling.
        cancelSectionScroll();
        const startY = getScrollTop();
        const startedAt = Date.now();
        const scrollStep = function() {
            const elapsed = Math.min((Date.now() - startedAt) / 1000, 1);
            window.scrollTo(0, startY * (1 - elapsed));
            if (elapsed < 1) {
                sectionScrollAnimationFrame = window.requestAnimationFrame
                    ? window.requestAnimationFrame(scrollStep)
                    : window.setTimeout(scrollStep, 16);
            } else {
                sectionScrollAnimationFrame = null;
            }
        };
        scrollStep();
    };
});

var topButton = document.getElementById("topButton");

window.addEventListener("scroll", scrollFunction);

function getScrollTop() {
  return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

function scrollFunction() {
  if (!topButton) return;
  const display = getScrollTop() > 80 ? "block" : "none";
  if (topButton.style.display !== display) topButton.style.display = display;
}
