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
    const languageButtons = document.querySelectorAll(".language-switch button");
    let activeLanguage = "en";

    const setLanguage = function(language) {
        activeLanguage = language;
        document.documentElement.lang = language;

        document.querySelectorAll('[data-lang-attribute="placeholder"]').forEach(function(element) {
            const attributeName = element.getAttribute("data-lang-attribute");
            const languageContent = element.getAttribute("data-lang-" + language);
            if (languageContent !== null) element.setAttribute(attributeName, languageContent);
        });

        languageButtons.forEach(function(languageButton) {
            const isActive = languageButton.getAttribute("data-language") === language;
            languageButton.classList.toggle("is-active", isActive);
            languageButton.setAttribute("aria-pressed", String(isActive));
        });
    };

    languageButtons.forEach(function(button) {
        button.addEventListener("click", function() {
            setLanguage(button.getAttribute("data-language"));
            updateMobileContentFade();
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
    let sectionSnapUnlockTimer;

    /* Jeden ruch kółka/touchpada przełącza na sąsiednią sekcję.
       IE 11 i Edge 12-18 używają tego JS fallback zamiast CSS scroll-snap. */
    window.addEventListener("wheel", function(event) {
        if (window.innerWidth <= 1000 || event.deltaY === 0) return;
        event.preventDefault();

        if (sectionSnapLocked) {
            window.clearTimeout(sectionSnapUnlockTimer);
            sectionSnapUnlockTimer = window.setTimeout(function() {
                sectionSnapLocked = false;
            }, 250);
            return;
        }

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
        sections[targetIndex].scrollIntoView({ block: "start" });

        sectionSnapUnlockTimer = window.setTimeout(function() {
            sectionSnapLocked = false;
        }, 250);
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

    const contactForm = document.querySelector("#contact-form");
    if (contactForm) {
        contactForm.addEventListener("reset", function() {
            const fields = contactForm.querySelectorAll("input:not([type='submit']):not([type='reset']), textarea");
            for (let i = 0; i < fields.length; i++) {
                fields[i].value = "";
            }
        });

        contactForm.addEventListener("submit", function(event) {
            event.preventDefault();

            const name = contactForm.querySelector('[name="name"]').value.trim();
            const email = contactForm.querySelector('[name="email"]').value.trim();
            const subject = contactForm.querySelector('[name="subject"]').value.trim();
            const message = contactForm.querySelector('[name="message"]').value.trim();

            const mailSubject = encodeURIComponent(subject);
            const nameLabel = contactForm.getAttribute("data-mail-name-" + activeLanguage);
            const emailLabel = contactForm.getAttribute("data-mail-email-" + activeLanguage);
            const mailBody = encodeURIComponent(
                nameLabel + ": " + name + "\n" +
                emailLabel + ": " + email + "\n\n" +
                message
            );

            window.location.href =
                "mailto:dvlencemusic@gmail.com?subject=" + mailSubject +
                "&body=" + mailBody;
        });
    }

    document.querySelectorAll('a[href^="#"]').forEach(function(link) {
        link.addEventListener("click", function(event) {
            const target = document.querySelector(link.getAttribute("href"));
            if (!target) return;

            event.preventDefault();
            /* Old browsers: scrollIntoView z "block: start" jest natychmiastowe
               i dostępne także bez wsparcia dla automatycznej obsługi scroll-behavior. */
            target.scrollIntoView({ block: "start" });
            updateActiveNavigation();

            window.history.pushState(null, "", link.getAttribute("href"));
            playSectionFadeIn(target);
        });
    });

    const naviToggle = document.querySelector(".navi-toggle");
    const navi = document.querySelector(".navi");

    if (naviToggle && navi) {
        naviToggle.addEventListener("click", function() {
            const isOpen = naviToggle.getAttribute("aria-expanded") === "true";
            naviToggle.setAttribute("aria-expanded", String(!isOpen));
            naviToggle.setAttribute("aria-label", isOpen ? "Otworz menu" : "Zamknij menu");
            navi.classList.toggle("is-open", !isOpen);
        });

        navi.querySelectorAll("a").forEach(function(link) {
            link.addEventListener("click", function() {
                naviToggle.setAttribute("aria-expanded", "false");
                naviToggle.setAttribute("aria-label", "Otworz menu");
                navi.classList.remove("is-open");
            });
        });

        window.addEventListener("resize", function() {
            if (window.innerWidth > 1080) {
                naviToggle.setAttribute("aria-expanded", "false");
                naviToggle.setAttribute("aria-label", "Otworz menu");
                navi.classList.remove("is-open");
            }
        });
    }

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
        setLanguage(initiallyActiveLanguage ? initiallyActiveLanguage.getAttribute("data-language") : "en");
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
        dot.setAttribute("aria-label", "Show testimonial " + (index + 1));
        dot.setAttribute("aria-current", index === activeIndex ? "true" : "false");
        dot.addEventListener("click", function() {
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

    const move = function(direction) {
        activeIndex = (activeIndex + direction + cardCount) % cardCount;
        trackIndex += direction;
        updateCarousel();
    };

    previousButton.addEventListener("click", function() {
        move(-1);
    });
    nextButton.addEventListener("click", function() {
        move(1);
    });

    track.addEventListener("transitionend", function(event) {
        if (event.propertyName !== "transform") return;
        if (trackIndex >= cardCount * 2) {
            trackIndex -= cardCount;
        } else if (trackIndex < cardCount) {
            trackIndex += cardCount;
        } else {
            return;
        }

        track.classList.add("is-resetting");
        updateCarousel();
        track.offsetHeight;
        track.classList.remove("is-resetting");
    });

    window.addEventListener("resize", updateCarousel);
    updateCarousel();

    window.setInterval(function() {
        move(1);
    }, 5000);

    const initiallyActiveLanguage = document.querySelector(".language-switch button.is-active");
    setLanguage(initiallyActiveLanguage ? initiallyActiveLanguage.getAttribute("data-language") : "en");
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