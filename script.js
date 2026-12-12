/* Start position: Chrome, Firefox, Edge, Safari, Opera i IE/Edge Legacy */
if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
}

window.scrollTo(0, 0);

if (window.location.hash) {
    if ("replaceState" in window.history) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else {
        window.location.hash = "";
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const protectedMediaSelector = "img, svg, audio, video, canvas";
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
    const updatePlaybackLabel = function(coverButton, isPlaying) {
        const label = activeLanguage === "en"
            ? (isPlaying ? "Pause track" : "Play track")
            : (isPlaying ? "Wstrzymaj utwór" : "Odtwórz utwór");

        coverButton.setAttribute("aria-label", label);
        coverButton.setAttribute("title", label);
    };

    const faqButtons = document.querySelectorAll("#faq .faq-question button");
    const updateFaqTitles = function() {
        faqButtons.forEach(function(button) {
            const isOpen = button.getAttribute("aria-expanded") === "true";
            const title = activeLanguage === "en"
                ? (isOpen ? "Collapse answer" : "Expand answer")
                : (isOpen ? "Zwiń odpowiedź" : "Rozwiń odpowiedź");

            button.setAttribute("title", title);
        });
    };

const setLanguage = function(language) {

    // Dopuszczalne języki: PL i EN
    if (!["pl", "en"].includes(language)) {
        language = "pl";
    }

    activeLanguage = language;
    updateNavigationLabel();
    updateFaqTitles();
    playbackControls.forEach(function({ audio, coverButton }) {
        updatePlaybackLabel(coverButton, !audio.paused && !audio.ended);
    });

    // Aktualizacja języka dokumentu
    document.documentElement.setAttribute("lang", language);

    const prefix = "data-lang-" + language + "-";
    const allowedAttributes = ["title", "aria-label", "alt"];
    const selector = allowedAttributes.map(function(name) {
        return "[" + prefix + name + "]";
    }).join(", ");

    document.querySelectorAll(selector).forEach(function(element) {
        Array.from(element.attributes).forEach(function(attribute) {
            if (!attribute.name.startsWith(prefix)) return;

            const attributeName = attribute.name.slice(prefix.length);
            if (allowedAttributes.includes(attributeName)) {
                element.setAttribute(attributeName, attribute.value);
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

    if (serviceDialog && serviceDialogClose) {
        let dialogIcon = serviceDialog.querySelector(".service-dialog-icon");
        let activeServiceCard = null;
        let previousScrollY = null;
        let previousOverflow = null;
        const serviceDialogContent = serviceDialog.querySelector(".service-dialog-content");
        const sharedServiceDialogList = serviceDialog.querySelector(".service-dialog-shared-list");
        const customServiceDialogList = serviceDialog.querySelector(".service-dialog-custom-list");
        const previousServiceButton = serviceDialog.querySelector(".service-dialog-previous");
        const nextServiceButton = serviceDialog.querySelector(".service-dialog-next");

        const lockPageScroll = function(scrollY) {
            const rootStyle = document.documentElement.style;
            previousScrollY = scrollY;
            previousOverflow = {
                value: rootStyle.getPropertyValue("overflow"),
                priority: rootStyle.getPropertyPriority("overflow")
            };
            rootStyle.setProperty("overflow", "clip");
        };

        const restorePageScroll = function() {
            if (!previousOverflow) return;

            const rootStyle = document.documentElement.style;
            if (previousOverflow.value) {
                rootStyle.setProperty("overflow", previousOverflow.value, previousOverflow.priority);
            } else {
                rootStyle.removeProperty("overflow");
            }
            previousOverflow = null;
            if (previousScrollY !== null) {
                window.scrollTo(0, previousScrollY);
                previousScrollY = null;
            }
        };

        const closeServiceDialog = function() {
            if (!serviceDialog.open) return;
            serviceDialog.close();
            if (activeServiceCard) activeServiceCard.focus({ preventScroll: true });
            restorePageScroll();
            activeServiceCard = null;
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
                serviceDialog.showModal();
                lockPageScroll(scrollY);
                window.scrollTo(0, scrollY);
            }
        };

        const navigateServiceDialog = function(direction) {
            const currentIndex = Array.prototype.indexOf.call(serviceCards, activeServiceCard);
            if (currentIndex < 0 || serviceCards.length === 0) return;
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
    }

    languageButtons.forEach(function(button) {
        button.addEventListener("click", function() {
            setLanguage(button.getAttribute("data-language"));
            updateMobileContentFade();
        });
    });

    const faqItems = document.querySelectorAll("#faq .faq-item");
    faqItems.forEach(function(item) {
        const questionButton = item.querySelector(".faq-question button");
        const answer = item.querySelector(".faq-answer");
        if (!questionButton || !answer) return;

        questionButton.addEventListener("click", function() {
            const isOpen = item.classList.contains("is-open");

            faqItems.forEach(function(otherItem) {
                const otherButton = otherItem.querySelector(".faq-question button");
                const otherAnswer = otherItem.querySelector(".faq-answer");
                if (!otherButton || !otherAnswer) return;
                otherItem.classList.remove("is-open");
                otherButton.setAttribute("aria-expanded", "false");
                otherAnswer.hidden = true;
            });

            if (!isOpen) {
                item.classList.add("is-open");
                questionButton.setAttribute("aria-expanded", "true");
                answer.hidden = false;
            }

            updateFaqTitles();
        });
    });

    const mobileFadeTargets = document.querySelectorAll(".content > *");
    const updateMobileContentFade = function() {
        const viewportHeight = window.innerHeight;
        const fadeSize = Math.min(144, viewportHeight * 0.2);

        for (let i = 0; i < mobileFadeTargets.length; i++) {
            const element = mobileFadeTargets[i];
            const style = element.style;

            if (window.innerWidth > 1000) {
                style.removeProperty("-webkit-mask-image");
                style.removeProperty("mask-image");
                continue;
            }

            const rect = element.getBoundingClientRect();
            if (rect.height === 0) continue;

            const stops = [
                "transparent " + -rect.top + "px",
                "#000 " + (fadeSize - rect.top) + "px",
                "#000 " + (viewportHeight - fadeSize - rect.top) + "px",
                "transparent " + (viewportHeight - rect.top) + "px"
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

    let mobileFadeUpdatePending = false;
    const scheduleMobileContentFadeUpdate = function() {
        if (mobileFadeUpdatePending) return;
        mobileFadeUpdatePending = true;
        window.requestAnimationFrame(function() {
            mobileFadeUpdatePending = false;
            updateMobileContentFade();
        });
    };

    window.addEventListener("scroll", scheduleMobileContentFadeUpdate);
    window.addEventListener("resize", scheduleMobileContentFadeUpdate);
    updateMobileContentFade();

    document.body.classList.add("initial-fade-in");

    const container = document.querySelector(".container");
    if (container) {
        container.classList.remove("initial-fade-in");
        void container.offsetWidth;
        container.classList.add("initial-fade-in");
    }

    window.setTimeout(function() {
        document.body.classList.remove("initial-fade-in");
        if (container) container.classList.remove("initial-fade-in");
    }, 3000);

    const sections = document.querySelectorAll(".content");
    const navigationLinks = document.querySelectorAll(".navi a[href^='#']");
    const updateActiveNavigation = function() {
        const marker = window.innerHeight * 0.35;
        let currentSection = null;

        sections.forEach(function(section) {
            const rect = section.getBoundingClientRect();
            if (rect.top <= marker && rect.bottom > marker) {
                currentSection = section;
            }
        });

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

    let activeNavigationUpdatePending = false;
    const scheduleActiveNavigationUpdate = function() {
        if (activeNavigationUpdatePending) return;
        activeNavigationUpdatePending = true;
        window.requestAnimationFrame(function() {
            activeNavigationUpdatePending = false;
            updateActiveNavigation();
        });
    };

    window.addEventListener("scroll", scheduleActiveNavigationUpdate);
    window.addEventListener("resize", updateActiveNavigation);
    updateActiveNavigation();

    let sectionSnapLocked = false;
    let sectionScrollAnimationFrame = null;
    const scrollToSection = function(section, onComplete) {
        if (sectionScrollAnimationFrame !== null) {
            window.cancelAnimationFrame(sectionScrollAnimationFrame);
        }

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
                onComplete();
            }
        };
        sectionScrollAnimationFrame = window.requestAnimationFrame(animateSectionScroll);
    };

    /* Jeden ruch kółka/touchpada przełącza na sąsiednią sekcję.
       IE 11 i Edge 12-18 używają tego JS fallback zamiast CSS scroll-snap. */
    window.addEventListener("wheel", function(event) {
        if (serviceDialog && serviceDialog.open) return;
        if (window.innerWidth <= 1000 || event.deltaY === 0) return;

        const faqList = event.target instanceof Element && event.target.closest(".faq-list");
        if (faqList) {
            const maxScroll = faqList.scrollHeight - faqList.clientHeight;
            // scrollTop can be fractional while scrollHeight and clientHeight are rounded.
            const tolerance = Math.min(1, maxScroll / 2);
            if (event.deltaY < 0 && faqList.scrollTop > tolerance) return;
            if (event.deltaY > 0 && faqList.scrollTop < maxScroll - tolerance) return;
        }

        event.preventDefault();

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

        const direction = event.deltaY > 0 ? 1 : -1;
        const targetIndex = Math.max(0, Math.min(sections.length - 1, currentIndex + direction));
        if (targetIndex === currentIndex) return;

        sectionSnapLocked = true;
        scrollToSection(sections[targetIndex], function() {
            sectionSnapLocked = false;
        });
    }, { passive: false });

    const playSectionFadeIn = function(section) {
        section.classList.remove("section-fade-in");
        void section.offsetWidth;
        section.classList.add("section-fade-in");
    };

    const home = document.querySelector("#home");

    /* IE 11, Edge 12-14, Safari 11 i starsze: fallback przez zdarzenia scroll/resize */
    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) playSectionFadeIn(entry.target);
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

        contactCopyButton.addEventListener("click", function() {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(emailAddress)
                    .then(function() {
                        showCopyMessage(true);
                    })
                    .catch(function(error) {
                        console.error("Nie udało się skopiować adresu e-mail.", error);
                        showCopyMessage(false);
                    });
                return;
            }

            const temporaryInput = document.createElement("textarea");
            temporaryInput.value = emailAddress;
            temporaryInput.setAttribute("readonly", "");
            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";
            document.body.appendChild(temporaryInput);
            temporaryInput.select();

            let copied = false;
            try {
                copied = document.execCommand("copy");
            } finally {
                document.body.removeChild(temporaryInput);
            }

            if (copied) {
                showCopyMessage(true);
            } else {
                showCopyMessage(false);
            }
        });
    }

    document.querySelectorAll('a[href^="#"]').forEach(function(link) {
        link.addEventListener("click", function(event) {
            const target = document.querySelector(link.getAttribute("href"));
            if (!target) return;

            event.preventDefault();
            sectionSnapLocked = true;
            scrollToSection(target, function() {
                sectionSnapLocked = false;
            });
            updateActiveNavigation();

            window.history.pushState(null, "", link.getAttribute("href"));
            playSectionFadeIn(target);
        });
    });

    const navi = document.querySelector(".navi");

    if (naviToggle && navi) {
        naviToggle.addEventListener("click", function() {
            const isOpen = naviToggle.getAttribute("aria-expanded") === "true";
            naviToggle.setAttribute("aria-expanded", String(!isOpen));
            updateNavigationLabel();
            navi.classList.toggle("is-open", !isOpen);
        });

        navi.querySelectorAll("a").forEach(function(link) {
            link.addEventListener("click", function() {
                naviToggle.setAttribute("aria-expanded", "false");
                updateNavigationLabel();
                navi.classList.remove("is-open");
            });
        });

        window.addEventListener("resize", function() {
            if (window.innerWidth > 1080) {
                naviToggle.setAttribute("aria-expanded", "false");
                updateNavigationLabel();
                navi.classList.remove("is-open");
            }
        });
    }

    const formatTrackTime = function(seconds) {
        if (!isFinite(seconds)) return "0:00";

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return minutes + ":" + String(remainingSeconds).padStart(2, "0");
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

        if (!audio || !seek || !currentTime || !duration || !volume || !coverButton) {
            console.error("Incomplete custom audio player markup.", player);
            return;
        }

        playbackControls.push({ audio, coverButton });

        const setPlaybackState = function(isPlaying) {
            const coverIcon = coverButton.querySelector("use");
            trackCard.classList.toggle("is-playing", isPlaying);

            if (coverIcon) {
                coverIcon.setAttribute("href", isPlaying ? "#player-pause-icon" : "#track-play-icon");
            }
            updatePlaybackLabel(coverButton, isPlaying);
            coverButton.setAttribute("aria-pressed", String(isPlaying));
        };

        setPlaybackState(false);

        const togglePlayback = function() {
            if (audio.paused) {
                const playRequest = audio.play();
                if (playRequest && typeof playRequest.catch === "function") {
                    playRequest.catch(function(error) {
                        if (!error || error.name !== "AbortError") {
                            console.error("Unable to play audio track.", error);
                        }
                    });
                }
            } else {
                audio.pause();
            }
        };

        const updateDuration = function() {
            duration.textContent = formatTrackTime(audio.duration);
        };

        coverButton.addEventListener("click", togglePlayback);
        audio.addEventListener("play", function() {
            setPlaybackState(true);
        });
        audio.addEventListener("pause", function() {
            setPlaybackState(false);
        });
        audio.addEventListener("ended", function() {
            setPlaybackState(false);
        });
        audio.addEventListener("loadedmetadata", updateDuration);
        audio.addEventListener("error", function() {
            console.error("Unable to load audio track.", audio.error);
        });
        audio.addEventListener("timeupdate", function() {
            if (!isFinite(audio.duration)) return;
            seek.value = audio.currentTime / audio.duration * 100;
            currentTime.textContent = formatTrackTime(audio.currentTime);
        });
        seek.addEventListener("input", function() {
            if (!isFinite(audio.duration)) return;
            audio.currentTime = Number(seek.value) / 100 * audio.duration;
        });

        audio.volume = Number(volume.value);
        volume.addEventListener("input", function() {
            audio.volume = Number(volume.value);
        });

        player.querySelectorAll(".track-player-dropdown-button").forEach(function(button) {
            button.addEventListener("click", function(event) {
                event.stopPropagation();
                const dropdown = button.closest(".track-player-dropdown");
                const wasOpen = dropdown.classList.contains("is-open");

                document.querySelectorAll(".track-player-dropdown").forEach(function(otherDropdown) {
                    otherDropdown.classList.remove("is-open");
                    otherDropdown.querySelector(".track-player-dropdown-button")
                        .setAttribute("aria-expanded", "false");
                });

                if (!wasOpen) {
                    dropdown.classList.add("is-open");
                    button.setAttribute("aria-expanded", "true");
                }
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
        document.querySelectorAll(".track-player-dropdown.is-open").forEach(function(dropdown) {
            dropdown.classList.remove("is-open");
            dropdown.querySelector(".track-player-dropdown-button")
                .setAttribute("aria-expanded", "false");
        });
    });

    document.addEventListener("play", function(event) {
        const playingAudio = event.target;
        if (!(playingAudio instanceof HTMLAudioElement)) return;

        document.querySelectorAll("audio").forEach(function(audio) {
            if (audio !== playingAudio) audio.pause();
        });
    }, true);

    const yearElement = document.querySelector("#currentYear");
      if (yearElement) {
          const now = new Date();
          const currentYear = now.getFullYear();
          yearElement.textContent = currentYear;
      }

    const carousel = document.querySelector(".testimonial-carousel");
    if (!carousel) {
        const initiallyActiveLanguage = document.querySelector(".language-switch button.is-active");
        setLanguage(initiallyActiveLanguage ? initiallyActiveLanguage.getAttribute("data-language") : "pl");
        return;
    }

    const track = carousel.querySelector(".testimonial-track");
    const originalCards = Array.from(track.children);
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

    track.insertBefore(makeClones(originalCards), track.firstChild);
    track.appendChild(makeClones(originalCards));
    const viewport = carousel.querySelector(".testimonial-viewport");
    const cards = Array.from(track.children);

    const dots = originalCards.map(function(card, index) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "testimonial-dot";
        const labelPl = "Pokaż opinię " + (index + 1);
        const labelEn = "Show testimonial " + (index + 1);
        dot.setAttribute("aria-label", activeLanguage === "en" ? labelEn : labelPl);
        dot.setAttribute("data-lang-pl-aria-label", labelPl);
        dot.setAttribute("data-lang-en-aria-label", labelEn);
        dot.setAttribute("title", activeLanguage === "en" ? labelEn : labelPl);
        dot.setAttribute("data-lang-pl-title", labelPl);
        dot.setAttribute("data-lang-en-title", labelEn);
        dot.setAttribute("aria-current", index === activeIndex ? "true" : "false");
        dot.addEventListener("click", function() {
            pendingSteps = 0;
            window.clearTimeout(resetTimer);
            activeIndex = index;
            trackIndex = cardCount + index;
            updateCarousel();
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
        updateCarousel();

        if (onClone()) {
            // Allow the 500 ms transition to finish even if transitionend is lost.
            resetTimer = window.setTimeout(resetToOriginal, 600);
        }
    };

    previousButton.addEventListener("click", function() {
        move(-1);
    });
    nextButton.addEventListener("click", function() {
        move(1);
    });

    track.addEventListener("transitionend", function(event) {
        if (event.target === track && event.propertyName === "transform") {
            resetToOriginal();
        }
    });

    window.addEventListener("resize", updateCarousel);
    updateCarousel();

    window.setInterval(function() {
        move(1);
    }, 5000);

    const initiallyActiveLanguage = document.querySelector(".language-switch button.is-active");
    setLanguage(initiallyActiveLanguage ? initiallyActiveLanguage.getAttribute("data-language") : "pl");
});

var topButton = document.getElementById("topButton");

window.addEventListener("scroll", scrollFunction);

function getScrollTop() {
  return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

function scrollFunction() {
  if (!topButton) return;
  if (getScrollTop() > 80) {
    topButton.style.display = "block";
  } else {
    topButton.style.display = "none";
  }
}

function topFunction() {
  if ("scrollBehavior" in document.documentElement.style) {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  } else {
    /* IE/Edge old and Safari <15.4: animated fallback */
    const startY = getScrollTop();
    const startedAt = (window.performance && performance.now) ? performance.now() : Date.now();
    const duration = 1000;
    const scrollStep = function(now) {
      const currentTime = now || Date.now();
      const elapsed = Math.min((currentTime - startedAt) / duration, 1);
      window.scrollTo(0, startY * (1 - elapsed));
      if (elapsed < 1) {
        if (window.requestAnimationFrame) window.requestAnimationFrame(scrollStep);
        else window.setTimeout(function() { scrollStep(Date.now()); }, 16);
      }
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(scrollStep);
    else scrollStep(Date.now());
  }
}
