import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { z } from "zod";
import { enableLenis, disableLenis } from './smoothScroll.js';

/* =========================================
   1. FORM VALIDATION
========================================= */

// function initContactForm() {

//   const form = document.getElementById("contact-form");

//   if (!form) return;

//   const status = document.getElementById("contact-form-status");
//   const submitBtn = form.querySelector('[type="submit"]');
//   const submitText = form.querySelector("[data-submit-text]");

//   const contactSchema = z.object({

//     name: z.string()
//       .trim()
//       .min(2, "Please enter at least 2 characters.")
//       .max(100, "Name is too long."),

//     contactName: z.string()
//       .trim()
//       .min(2, "Please enter your name.")
//       .max(100, "The name is too long."),

//     phone: z.string()
//       .trim()
//       .min(7, "Please enter a valid phone number.")
//       .max(20, "Phone number is too long.")
//       .regex(
//         /^\+?[0-9\s().-]+$/,
//         "Please enter a valid phone number."
//       ),

//     email: z.string()
//       .trim()
//       .email("Please enter a valid email address.")
//       .max(254, "Email address is too long."),

//     message: z.string()
//       .trim()
//       .min(10, "Message must contain at least 10 characters.")
//       .max(2000, "Message cannot exceed 2000 characters."),

//     consent: z.boolean()
//       .refine(value => value === true, {
//         message: "Please accept the consent to continue."
//       })

//   });

//   /* =========================================
//      ERROR HANDLING
//   ========================================= */

//   function clearErrors() {

//     form.querySelectorAll("[data-error]").forEach(error => {

//       error.textContent = "";
//       error.classList.add("hidden");

//     });

//     form.querySelectorAll(".form-input").forEach(input => {

//       input.classList.remove("border-red-400");

//     });

//     const consentError = form.querySelector('[name="consent"]')
//       ?.closest("div");

//     consentError?.querySelector("[data-error]")?.classList.add("hidden");

//   }

//   function showErrors(errors) {

//     clearErrors();

//     errors.forEach(error => {

//       const field = error.path[0];

//       const errorElement = form.querySelector(
//         `[data-error="${field}"]`
//       );

//       if (!errorElement) return;

//       errorElement.textContent = error.message;
//       errorElement.classList.remove("hidden");

//       const input = form.elements.namedItem(field);

//       if (input && input.type !== "checkbox") {
//         input.classList.add("border-red-400");
//       }

//     });

//   }

//   /* =========================================
//      LIVE ERROR CLEARING
//   ========================================= */

//   form.addEventListener("input", event => {

//     const field = event.target.name;

//     if (!field) return;

//     const errorElement = form.querySelector(
//       `[data-error="${field}"]`
//     );

//     if (errorElement) {
//       errorElement.textContent = "";
//       errorElement.classList.add("hidden");
//     }

//     event.target.classList.remove("border-red-400");

//   });

//   form.addEventListener("change", event => {

//     if (event.target.name !== "consent") return;

//     const error = form.querySelector('[data-error="consent"]');

//     error.textContent = "";
//     error.classList.add("hidden");

//   });

//   /* =========================================
//      FORM SUBMISSION
//   ========================================= */

//   form.addEventListener("submit", async event => {

//     event.preventDefault();

//     clearErrors();

//     status.classList.add("hidden");

//     const formData = new FormData(form);

//     const payload = {

//       name: formData.get("businessName"),
//       contactName: formData.get("yourName"),
//       phone: formData.get("phone"),
//       email: formData.get("email"),
//       message: formData.get("message"),
//       consent: formData.get("consent") === "on"

//     };

//     const result = contactSchema.safeParse(payload);

//     if (!result.success) {

//       showErrors(result.error.issues);

//       const firstInvalidField = result.error.issues[0].path[0];

//       form.elements.namedItem(firstInvalidField)?.focus();

//       return;

//     }

//     submitBtn.disabled = true;
//     submitText.textContent = "Sending...";

//     try {

//       /*
//         Replace this endpoint with your actual API endpoint.
//         Example: /api/contact
//       */

//       const response = await fetch("/api/contact", {

//         method: "POST",

//         headers: {
//           "Content-Type": "application/json"
//         },

//         body: JSON.stringify(result.data)

//       });

//       if (!response.ok) {
//         throw new Error("Unable to submit your inquiry.");
//       }

//       status.textContent = "Thank you! Your inquiry has been submitted successfully.";
//       status.className = "text-sm text-green-300";
//       status.setAttribute("role", "status");

//       form.reset();

//     } catch (error) {

//       status.textContent =
//         error.message || "Something went wrong. Please try again.";

//       status.className = "text-sm text-red-300";
//       status.setAttribute("role", "alert");

//     } finally {

//       submitBtn.disabled = false;
//       submitText.textContent = "Send Inquiry";

//     }

//   });

// }

/* =========================================
   1. FORM VALIDATION & SUBMISSION
========================================= */

function initForms() {

  /* =========================================
     SHARED FORM INITIALIZER
  ========================================= */

  function initForm({
    formId,
    statusId,
    endpoint,
    schema,
    submitLabel
  }) {

    const form = document.getElementById(formId);

    if (!form) return;

    // Prevent duplicate initialization
    if (form.dataset.initialized === "true") return;
    form.dataset.initialized = "true";

    const status = document.getElementById(statusId);
    const submitBtn = form.querySelector('[type="submit"]');
    const submitText = form.querySelector("[data-submit-text]");

    if (!status || !submitBtn || !submitText) return;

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
        input.removeAttribute("aria-invalid");
      });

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
          input.setAttribute("aria-invalid", "true");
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
      event.target.removeAttribute("aria-invalid");

    });

    form.addEventListener("change", event => {

      if (event.target.name !== "consent") return;

      const error = form.querySelector('[data-error="consent"]');

      if (error) {
        error.textContent = "";
        error.classList.add("hidden");
      }

    });

    /* =========================================
       FORM SUBMISSION
    ========================================= */

    form.addEventListener("submit", async event => {

      event.preventDefault();

      if (submitBtn.disabled) return;

      clearErrors();

      status.textContent = "";
      status.className = "hidden text-sm";

      const formData = new FormData(form);

      const payload = {
        ...Object.fromEntries(formData.entries()),
        consent: formData.get("consent") === "on"
      };

      // Validate
      const result = schema.safeParse(payload);

      if (!result.success) {

        showErrors(result.error.issues);

        const firstInvalidField = result.error.issues[0].path[0];
        const firstInvalidInput = form.elements.namedItem(firstInvalidField);

        firstInvalidInput?.focus();

        return;

      }

      // Loading state
      submitBtn.disabled = true;
      submitText.textContent = "Sending...";

      try {

        const response = await fetch(endpoint, {

          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify(result.data)

        });

        if (!response.ok) {
          throw new Error("Unable to submit your request. Please try again.");
        }

        // Success
        status.textContent = "Thank you! Your submission has been received.";
        status.className = "text-sm text-green-300";
        status.setAttribute("role", "status");

        form.reset();

      } catch (error) {

        // Failure
        status.textContent =
          error.message || "Something went wrong. Please try again.";

        status.className = "text-sm text-red-300";
        status.setAttribute("role", "alert");

      } finally {

        submitBtn.disabled = false;
        submitText.textContent = submitLabel;

      }

    });

  }


  /* =========================================
     CONTACT FORM SCHEMA
  ========================================= */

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
     INSTALLER FORM SCHEMA
  ========================================= */

  const installerSchema = z.object({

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
      .min(10, "Please tell us a little more about yourself.")
      .max(2000, "Message cannot exceed 2000 characters."),

    consent: z.boolean()
      .refine(value => value === true, {
        message: "Please accept the consent to continue."
      })

  });


  /* =========================================
     INITIALIZE CONTACT FORM
  ========================================= */

  initForm({

    formId: "contact-form",
    statusId: "contact-form-status",
    endpoint: "/api/contact",
    schema: contactSchema,
    submitLabel: "Send Inquiry"

  });


  /* =========================================
     INITIALIZE INSTALLER FORM
  ========================================= */

  initForm({

    formId: "installer-form",
    statusId: "installer-form-status",
    endpoint: "/api/installer",
    schema: installerSchema,
    submitLabel: "Submit Application"

  });

}


/* =========================================
   2. MODAL CONTROLLER
========================================= */


// function initContactModal() {

//     const modal = document.getElementById("site-modal");

//     if (!modal) return;

//     const overlay = modal.querySelector(".modal__overlay");
//     const container = modal.querySelector(".modalContainer");
//     const closeBtn = modal.querySelector(".close_modal");

//     if (!overlay || !container || !closeBtn) return;

//     let isOpen = false;
//     let isClosing = false;
//     let lastFocused = null;
//     let activeTimeline = null;

//     modal.setAttribute("role", "dialog");
//     modal.setAttribute("aria-modal", "true");
//     modal.setAttribute("aria-label", "Contact form");
//     modal.setAttribute("aria-hidden", "true");

//     closeBtn.setAttribute("aria-label", "Close modal");

//     // Calculate the distance required to move the panel outside the viewport.
//     function getHiddenPosition() {
//         return container.offsetWidth + 32;
//     }

//     // Initial state
//     gsap.set(modal, {
//         autoAlpha: 0,
//         pointerEvents: "none"
//     });

//     gsap.set(overlay, {
//         autoAlpha: 0
//     });

//     gsap.set(container, {
//         x: () => getHiddenPosition(),
//         autoAlpha: 0,
//         force3D: true
//     });

//     /* =========================================
//        SCROLL LOCK
//     ========================================= */

//     function lockScroll() {
//         disableLenis();
//         document.body.dataset.previousOverflow =
//             document.body.style.overflow;
        
//         document.body.style.overflow = "hidden";

//     }

//     function unlockScroll() {
//         enableLenis();
//         document.body.style.overflow =
//             document.body.dataset.previousOverflow || "";
        
//         delete document.body.dataset.previousOverflow;


//     }

//     /* =========================================
//        FOCUS MANAGEMENT
//     ========================================= */

//     function getFocusableElements() {

//         return Array.from(
//             modal.querySelectorAll(
//                 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
//             )
//         ).filter(element => element.offsetParent !== null);

//     }

//     function trapFocus(event) {

//         if (event.key !== "Tab") return;

//         const focusable = getFocusableElements();

//         if (!focusable.length) return;

//         const first = focusable[0];
//         const last = focusable[focusable.length - 1];

//         if (event.shiftKey && document.activeElement === first) {

//             event.preventDefault();
//             last.focus();

//         } else if (
//             !event.shiftKey &&
//             document.activeElement === last
//         ) {

//             event.preventDefault();
//             first.focus();

//         }

//     }

//     function handleKeydown(event) {

//         if (event.key === "Escape") {
//             closeModal();
//             return;
//         }

//         trapFocus(event);

//     }

//     /* =========================================
//        OPEN MODAL
//     ========================================= */

//     function openModal(trigger) {

//         if (isOpen || isClosing) return;

//         isOpen = true;

//         lastFocused = trigger || document.activeElement;

//         if (activeTimeline) {
//             activeTimeline.kill();
//         }

//         modal.setAttribute("aria-hidden", "false");

//         lockScroll();

//         document.addEventListener("keydown", handleKeydown);

//         // Ensure the panel starts completely outside the viewport.
//         gsap.set(modal, {
//             autoAlpha: 1,
//             pointerEvents: "auto"
//         });

//         gsap.set(overlay, {
//             autoAlpha: 0
//         });

//         gsap.set(container, {
//             x: getHiddenPosition(),
//             autoAlpha: 0
//         });

//         // Slide-in animation
//         activeTimeline = gsap.timeline();

//         activeTimeline.to(overlay, {
//             autoAlpha: 1,
//             duration: 0.5,
//             ease: "power1.inOut"
//         }, 0);

//         activeTimeline.to(container, {
//             x: 0,
//             autoAlpha: 1,
//             duration: 0.7,
//             ease: "power3.out"
//         }, 0);

//         closeBtn.focus();

//     }

//     /* =========================================
//        CLOSE MODAL
//     ========================================= */

//     function closeModal() {

//         if (!isOpen || isClosing) return;

//         isClosing = true;

//         document.removeEventListener("keydown", handleKeydown);

//         if (activeTimeline) {
//             activeTimeline.kill();
//         }

//         activeTimeline = gsap.timeline({

//             onComplete: () => {

//                 isOpen = false;
//                 isClosing = false;

//                 modal.setAttribute("aria-hidden", "true");

//                 unlockScroll();

//                 // Reset the panel for the next opening.
//                 gsap.set(container, {
//                     x: getHiddenPosition(),
//                     autoAlpha: 0
//                 });

//                 gsap.set(overlay, {
//                     autoAlpha: 0
//                 });

//                 gsap.set(modal, {
//                     autoAlpha: 0,
//                     pointerEvents: "none"
//                 });

//                 if (lastFocused && lastFocused.isConnected) {
//                     lastFocused.focus();
//                 }

//             }

//         });

//         // Slide-out animation
//         activeTimeline.to(container, {
//             x: getHiddenPosition(),
//             autoAlpha: 0,
//             duration: 0.5,
//             ease: "power3.in"
//         }, 0);

//         activeTimeline.to(overlay, {
//             autoAlpha: 0,
//             duration: 0.4,
//             ease: "power1.inOut"
//         }, 0.1);

//     }

//     /* =========================================
//        EVENT LISTENERS
//     ========================================= */

//     document.addEventListener("click", event => {

//         const trigger = event.target.closest(
//             "[data-modal='contact']"
//         );

//         if (trigger) {

//             event.preventDefault();

//             openModal(trigger);

//             return;

//         }

//         // Close only when clicking outside the panel.
//         if (
//             isOpen &&
//             !isClosing &&
//             !container.contains(event.target)
//         ) {

//             closeModal();

//         }

//     });

//     closeBtn.addEventListener("click", closeModal);

// }

/* =========================================
   2. SHARED MODAL CONTROLLER
========================================= */

function initContactModal() {

  const modal = document.getElementById("site-modal");

  if (!modal) return;

  const overlay = modal.querySelector(".modal__overlay");
  const container = modal.querySelector(".modalContainer");
  const closeBtn = modal.querySelector(".close_modal");

  if (!overlay || !container || !closeBtn) return;

  /* =========================================
     MODAL CONFIGURATION
  ========================================= */

  const modalContents = {

    contact: {
      element: document.getElementById("modalContactForm"),
      label: "Contact form"
    },

    installer: {
      element: document.getElementById("modalInstallerForm"),
      label: "Become an Installer form"
    }

  };

  // Ensure all configured content exists
  Object.values(modalContents).forEach(config => {

    if (!config.element) return;

    config.element.hidden = true;
    config.element.inert = true;
    config.element.setAttribute("aria-hidden", "true");

  });

  /* =========================================
     STATE
  ========================================= */

  let isOpen = false;
  let isClosing = false;
  let isScrollLocked = false;

  let lastFocused = null;
  let activeContent = null;
  let activeTimeline = null;

  /* =========================================
     ACCESSIBILITY
  ========================================= */

  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Contact form");
  modal.setAttribute("aria-hidden", "true");

  closeBtn.setAttribute("aria-label", "Close modal");

  container.setAttribute("tabindex", "-1");

  /* =========================================
     INITIAL STATE
  ========================================= */

  function getHiddenPosition() {
    return container.offsetWidth + 32;
  }

  gsap.set(modal, {
    autoAlpha: 0,
    pointerEvents: "none"
  });

  gsap.set(overlay, {
    autoAlpha: 0
  });

  gsap.set(container, {
    x: getHiddenPosition(),
    autoAlpha: 0,
    force3D: true
  });


  /* =========================================
     CONTENT MANAGEMENT
  ========================================= */

  function showContent(type) {

    const selected = modalContents[type];

    if (!selected || !selected.element) return false;

    // Hide previously active content
    Object.values(modalContents).forEach(config => {

      if (!config.element) return;

      const isActive = config === selected;

      config.element.hidden = !isActive;
      config.element.inert = !isActive;

      config.element.setAttribute(
        "aria-hidden",
        String(!isActive)
      );

    });

    activeContent = selected;

    modal.setAttribute("aria-label", selected.label);

    return true;

  }


  /* =========================================
     SCROLL LOCK
  ========================================= */

  function lockScroll() {

    if (isScrollLocked) return;

    isScrollLocked = true;

    disableLenis();

    document.body.dataset.previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

  }

  function unlockScroll() {

    if (!isScrollLocked) return;

    isScrollLocked = false;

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
    ).filter(element => {

      return (
        element.getClientRects().length > 0 &&
        !element.closest("[hidden]") &&
        !element.closest("[inert]") &&
        !element.disabled
      );

    });

  }

  function trapFocus(event) {

    if (event.key !== "Tab") return;

    const focusable = getFocusableElements();

    if (!focusable.length) {

      event.preventDefault();
      container.focus();

      return;

    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    // Keep focus inside the modal
    if (!modal.contains(document.activeElement)) {

      event.preventDefault();

      (event.shiftKey ? last : first).focus();

      return;

    }

    // Shift + Tab from first element
    if (
      event.shiftKey &&
      (
        document.activeElement === first ||
        !focusable.includes(document.activeElement)
      )
    ) {

      event.preventDefault();
      last.focus();

    }

    // Tab from last element
    else if (
      !event.shiftKey &&
      (
        document.activeElement === last ||
        !focusable.includes(document.activeElement)
      )
    ) {

      event.preventDefault();
      first.focus();

    }

  }


  /* =========================================
     KEYBOARD CONTROLS
  ========================================= */

  function handleKeydown(event) {

    if (event.key === "Escape") {

      event.preventDefault();
      closeModal();

      return;

    }

    trapFocus(event);

  }


  /* =========================================
     OPEN MODAL
  ========================================= */

  function openModal(type, trigger) {

    const selected = modalContents[type];

    if (!selected || !selected.element) return;

    // If already open, simply switch the content
    if (isOpen && !isClosing) {

      showContent(type);

      closeBtn.focus();

      return;

    }

    // Interrupt an ongoing closing animation
    if (activeTimeline) {

      activeTimeline.kill();
      activeTimeline = null;

    }

    if (!isOpen) {

      isOpen = true;

      lastFocused = trigger || document.activeElement;

      lockScroll();

    }

    isClosing = false;

    showContent(type);

    modal.setAttribute("aria-hidden", "false");

    document.addEventListener("keydown", handleKeydown);

    // Make the global modal visible
    gsap.set(modal, {
      autoAlpha: 1,
      pointerEvents: "auto"
    });

    // Animate overlay
    activeTimeline = gsap.timeline();

    activeTimeline.to(overlay, {

      autoAlpha: 1,
      duration: 0.5,
      ease: "power1.inOut"

    }, 0);

    // Slide the panel into view
    activeTimeline.to(container, {

      x: 0,
      autoAlpha: 1,
      duration: 0.7,
      ease: "power3.out"

    }, 0);

    // Focus close button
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
      activeTimeline = null;

    }

    activeTimeline = gsap.timeline({

      onComplete: () => {

        isOpen = false;
        isClosing = false;

        modal.setAttribute("aria-hidden", "true");

        // Hide active content
        Object.values(modalContents).forEach(config => {

          if (!config.element) return;

          config.element.hidden = true;
          config.element.inert = true;

          config.element.setAttribute("aria-hidden", "true");

        });

        activeContent = null;

        unlockScroll();

        // Reset panel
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

        // Restore focus to original trigger
        if (lastFocused && lastFocused.isConnected) {
          lastFocused.focus();
        }

        lastFocused = null;

      }

    });

    // Slide panel out
    activeTimeline.to(container, {

      x: getHiddenPosition(),
      autoAlpha: 0,
      duration: 0.5,
      ease: "power3.in"

    }, 0);

    // Fade overlay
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

    const trigger = event.target.closest("[data-modal]");

    if (trigger) {

      const type = trigger.dataset.modal;

      // Only handle registered modal types
      if (modalContents[type]) {

        event.preventDefault();

        openModal(type, trigger);

        return;

      }

    }

    // Close when clicking outside the modal panel
    if (
      isOpen &&
      !isClosing &&
      !container.contains(event.target)
    ) {

      closeModal();

    }

  });


  // Close button
  closeBtn.addEventListener("click", closeModal);

}




/* =========================================
   3. INITIALIZE
========================================= */

function initContactModule() {

  initContactModal();
  initForms();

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