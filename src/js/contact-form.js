import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { z } from "zod";
import { enableLenis, disableLenis } from './smoothScroll.js';

/* =========================================
   1. FORM VALIDATION
========================================= */

function initContactForm() {

  const form = document.getElementById("contact-form");

  if (!form) return;

  const status = document.getElementById("contact-form-status");
  const submitBtn = form.querySelector('[type="submit"]');
  const submitText = form.querySelector("[data-submit-text]");

  const contactSchema = z.object({

    name: z.string()
      .trim()
      .min(2, "Please enter at least 2 characters.")
      .max(100, "Name is too long."),

    contactName: z.string()
      .trim()
      .min(2, "Please enter your name.")
      .max(100, "The name is too long."),

    phone: z.string()
      .trim()
      .min(7, "Please enter a valid phone number.")
      .max(20, "Phone number is too long.")
      .regex(
        /^\+?[0-9\s().-]+$/,
        "Please enter a valid phone number."
      ),

    email: z.string()
      .trim()
      .email("Please enter a valid email address.")
      .max(254, "Email address is too long."),

    message: z.string()
      .trim()
      .min(10, "Message must contain at least 10 characters.")
      .max(2000, "Message cannot exceed 2000 characters."),

    consent: z.boolean()
      .refine(value => value === true, {
        message: "Please accept the consent to continue."
      })

  });

  /* =========================================
     ERROR HANDLING
  ========================================= */

  function clearErrors() {

    form.querySelectorAll("[data-error]").forEach(error => {

      error.textContent = "";
      error.classList.add("hidden");

    });

    form.querySelectorAll(".form-input").forEach(input => {

      input.classList.remove("border-red-400");

    });

    const consentError = form.querySelector('[name="consent"]')
      ?.closest("div");

    consentError?.querySelector("[data-error]")?.classList.add("hidden");

  }

  function showErrors(errors) {

    clearErrors();

    errors.forEach(error => {

      const field = error.path[0];

      const errorElement = form.querySelector(
        `[data-error="${field}"]`
      );

      if (!errorElement) return;

      errorElement.textContent = error.message;
      errorElement.classList.remove("hidden");

      const input = form.elements.namedItem(field);

      if (input && input.type !== "checkbox") {
        input.classList.add("border-red-400");
      }

    });

  }

  /* =========================================
     LIVE ERROR CLEARING
  ========================================= */

  form.addEventListener("input", event => {

    const field = event.target.name;

    if (!field) return;

    const errorElement = form.querySelector(
      `[data-error="${field}"]`
    );

    if (errorElement) {
      errorElement.textContent = "";
      errorElement.classList.add("hidden");
    }

    event.target.classList.remove("border-red-400");

  });

  form.addEventListener("change", event => {

    if (event.target.name !== "consent") return;

    const error = form.querySelector('[data-error="consent"]');

    error.textContent = "";
    error.classList.add("hidden");

  });

  /* =========================================
     FORM SUBMISSION
  ========================================= */

  form.addEventListener("submit", async event => {

    event.preventDefault();

    clearErrors();

    status.classList.add("hidden");

    const formData = new FormData(form);

    const payload = {

      name: formData.get("businessName"),
      contactName: formData.get("yourName"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      message: formData.get("message"),
      consent: formData.get("consent") === "on"

    };

    const result = contactSchema.safeParse(payload);

    if (!result.success) {

      showErrors(result.error.issues);

      const firstInvalidField = result.error.issues[0].path[0];

      form.elements.namedItem(firstInvalidField)?.focus();

      return;

    }

    submitBtn.disabled = true;
    submitText.textContent = "Sending...";

    try {

      /*
        Replace this endpoint with your actual API endpoint.
        Example: /api/contact
      */

      const response = await fetch("/api/contact", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(result.data)

      });

      if (!response.ok) {
        throw new Error("Unable to submit your inquiry.");
      }

      status.textContent = "Thank you! Your inquiry has been submitted successfully.";
      status.className = "text-sm text-green-300";
      status.setAttribute("role", "status");

      form.reset();

    } catch (error) {

      status.textContent =
        error.message || "Something went wrong. Please try again.";

      status.className = "text-sm text-red-300";
      status.setAttribute("role", "alert");

    } finally {

      submitBtn.disabled = false;
      submitText.textContent = "Send Inquiry";

    }

  });

}


/* =========================================
   2. MODAL CONTROLLER
========================================= */


function initContactModal() {

    const modal = document.getElementById("site-modal");

    if (!modal) return;

    const overlay = modal.querySelector(".modal__overlay");
    const container = modal.querySelector(".modalContainer");
    const closeBtn = modal.querySelector(".close_modal");

    if (!overlay || !container || !closeBtn) return;

    let isOpen = false;
    let isClosing = false;
    let lastFocused = null;
    let activeTimeline = null;

    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Contact form");
    modal.setAttribute("aria-hidden", "true");

    closeBtn.setAttribute("aria-label", "Close modal");

    // Calculate the distance required to move the panel outside the viewport.
    function getHiddenPosition() {
        return container.offsetWidth + 32;
    }

    // Initial state
    gsap.set(modal, {
        autoAlpha: 0,
        pointerEvents: "none"
    });

    gsap.set(overlay, {
        autoAlpha: 0
    });

    gsap.set(container, {
        x: () => getHiddenPosition(),
        autoAlpha: 0,
        force3D: true
    });

    /* =========================================
       SCROLL LOCK
    ========================================= */

    function lockScroll() {
        disableLenis();
        document.body.dataset.previousOverflow =
            document.body.style.overflow;
        
        document.body.style.overflow = "hidden";

    }

    function unlockScroll() {
        enableLenis();
        document.body.style.overflow =
            document.body.dataset.previousOverflow || "";
        
        delete document.body.dataset.previousOverflow;


    }

    /* =========================================
       FOCUS MANAGEMENT
    ========================================= */

    function getFocusableElements() {

        return Array.from(
            modal.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
        ).filter(element => element.offsetParent !== null);

    }

    function trapFocus(event) {

        if (event.key !== "Tab") return;

        const focusable = getFocusableElements();

        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {

            event.preventDefault();
            last.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {

            event.preventDefault();
            first.focus();

        }

    }

    function handleKeydown(event) {

        if (event.key === "Escape") {
            closeModal();
            return;
        }

        trapFocus(event);

    }

    /* =========================================
       OPEN MODAL
    ========================================= */

    function openModal(trigger) {

        if (isOpen || isClosing) return;

        isOpen = true;

        lastFocused = trigger || document.activeElement;

        if (activeTimeline) {
            activeTimeline.kill();
        }

        modal.setAttribute("aria-hidden", "false");

        lockScroll();

        document.addEventListener("keydown", handleKeydown);

        // Ensure the panel starts completely outside the viewport.
        gsap.set(modal, {
            autoAlpha: 1,
            pointerEvents: "auto"
        });

        gsap.set(overlay, {
            autoAlpha: 0
        });

        gsap.set(container, {
            x: getHiddenPosition(),
            autoAlpha: 0
        });

        // Slide-in animation
        activeTimeline = gsap.timeline();

        activeTimeline.to(overlay, {
            autoAlpha: 1,
            duration: 0.5,
            ease: "power1.inOut"
        }, 0);

        activeTimeline.to(container, {
            x: 0,
            autoAlpha: 1,
            duration: 0.7,
            ease: "power3.out"
        }, 0);

        closeBtn.focus();

    }

    /* =========================================
       CLOSE MODAL
    ========================================= */

    function closeModal() {

        if (!isOpen || isClosing) return;

        isClosing = true;

        document.removeEventListener("keydown", handleKeydown);

        if (activeTimeline) {
            activeTimeline.kill();
        }

        activeTimeline = gsap.timeline({

            onComplete: () => {

                isOpen = false;
                isClosing = false;

                modal.setAttribute("aria-hidden", "true");

                unlockScroll();

                // Reset the panel for the next opening.
                gsap.set(container, {
                    x: getHiddenPosition(),
                    autoAlpha: 0
                });

                gsap.set(overlay, {
                    autoAlpha: 0
                });

                gsap.set(modal, {
                    autoAlpha: 0,
                    pointerEvents: "none"
                });

                if (lastFocused && lastFocused.isConnected) {
                    lastFocused.focus();
                }

            }

        });

        // Slide-out animation
        activeTimeline.to(container, {
            x: getHiddenPosition(),
            autoAlpha: 0,
            duration: 0.5,
            ease: "power3.in"
        }, 0);

        activeTimeline.to(overlay, {
            autoAlpha: 0,
            duration: 0.4,
            ease: "power1.inOut"
        }, 0.1);

    }

    /* =========================================
       EVENT LISTENERS
    ========================================= */

    document.addEventListener("click", event => {

        const trigger = event.target.closest(
            "[data-modal='contact']"
        );

        if (trigger) {

            event.preventDefault();

            openModal(trigger);

            return;

        }

        // Close only when clicking outside the panel.
        if (
            isOpen &&
            !isClosing &&
            !container.contains(event.target)
        ) {

            closeModal();

        }

    });

    closeBtn.addEventListener("click", closeModal);

}



/* =========================================
   3. INITIALIZE
========================================= */

function initContactModule() {

  initContactModal();
  initContactForm();

}

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initContactModule,
    { once: true }
  );

} else {

  initContactModule();

}
