import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { setInitialStates, initScrollAnimations } from './animations';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true })

import Swiper from 'swiper';
import { EffectFade, Autoplay, Navigation } from 'swiper/modules';
// import Swiper and modules styles

function initLenis(){
    const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    prevent: (node) => {
        return node.closest('.modalContainer');
    }
    });

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    ScrollLock.registerLenis(lenis);
    return lenis;
}
const ScrollLock = ( function () {
    let scrollY      = 0;
    let lockCount    = 0; // reference count — safe for nested lock calls
    let lenisInstance = null;

    function registerLenis( lenis ) {
        lenisInstance = lenis;
    }

    function lock() {
        lockCount++;
        if ( lockCount > 1 ) return; // already locked

        if ( lenisInstance ) {
            lenisInstance.stop();
        } else {
            scrollY                      = window.scrollY;
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top      = `-${ scrollY }px`;
            document.body.style.width    = '100%';
        }
    }

    function unlock() {
        if ( lockCount <= 0 ) return;
        lockCount--;
        if ( lockCount > 0 ) return; // something else still needs the lock

        if ( lenisInstance ) {
            lenisInstance.start();
        } else {
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.top      = '';
            document.body.style.width    = '';
            window.scrollTo( 0, scrollY );
        }
    }

    return { registerLenis, lock, unlock };
} )();


function hoverFollower() {
    const table = document.querySelector(".dwnld_table");
    if (!table) return;

    const bg = table.querySelector(".highlighter");
    const rows = table.querySelectorAll(".table_row");

    let activeRow = null;

    const syncPosition = (row, animate = false) => {
        const vars = {
            top: row.offsetTop,
            height: row.offsetHeight,
            overwrite: "auto"
        };
        animate
            ? gsap.to(bg, { ...vars, duration: 0.5, ease: "expo.out" })
            : gsap.set(bg, vars);
    };

    gsap.set(bg, { top: 0, height: rows[0]?.offsetHeight || 0, opacity: 0 });

    rows.forEach((row) => {
        row.addEventListener("pointerenter", () => {
            activeRow = row;
            syncPosition(row, true);
            gsap.to(bg, { opacity: 1, duration: 0.5, ease: "expo.out", overwrite: "auto" });
        });
    });

    table.addEventListener("pointerleave", () => {
        activeRow = null;
        gsap.to(bg, { opacity: 0, duration: 0.1, overwrite: "auto", ease: 'none' });
    });

    ScrollTrigger.addEventListener("refresh", () => {
        if (activeRow) {
            syncPosition(activeRow);
        } else {
            gsap.set(bg, { height: rows[0]?.offsetHeight || 0 });
        }
    });
}

function swiperSliders(){
    const swiper = new Swiper('.aia_spec .swiper', {
        modules: [Navigation],
        slidesPerView: 'auto',
        spaceBetween: 20,
        navigation: {
            nextEl: '.swiper-next',
            prevEl: '.swiper-prev',
        },
    });
    const wall_systems_slider = new Swiper('.wall_systems_slider', {
        modules: [Navigation],
        slidesPerView: 'auto',
        spaceBetween: 20,
        breakpoints: {
        768: {
            spaceBetween: 40,
        },
        1024: {
            spaceBetween: 70,
        },
    },
    });
}

function interactiveMedia() {

    const section = document.querySelector(".interactive_media_sec");

    if (!section) return;

    const image = section.querySelector(".interactive-image");
    const overlay = section.querySelector(".interactive-overlay");
    const hotspots = [...section.querySelectorAll(".hotspot")];
    const items = section.querySelectorAll(".interactive_content li span.text");
    const overlayItems = section.querySelectorAll('.media__overlay')

    const zooms = [
        {
            scale: 2.2,
            x: -120,
            y: -40
        },
        {
            scale: 2.8,
            x: -420,
            y: -180
        },
        {
            scale: 3,
            x: -430,
            y: -380
        }
    ];

    let active = -1;

    function startPulse(hotspot) {

        const pulse = hotspot.querySelector(".pulse");

        gsap.killTweensOf(pulse);

        gsap.fromTo(
            pulse,
            {
                scale: 1,
                opacity: 0.35,
                transformOrigin: "center center"
            },
            {
                scale: 1.45,
                opacity: 0,
                duration: 1.4,
                ease: "power1.out",
                repeat: -1
            }
        );

    }

    hotspots.forEach(startPulse);

    function reset() {

        active = -1;

        hotspots.forEach(h => {
            h.classList.remove("active");
            startPulse(h);
        });

        gsap.to(image, {
            scale: 1,
            x: 0,
            y: 0,
            duration: 0.8,
            ease: "power3.inOut"
        });

        gsap.to(overlay, {
            opacity: 1,
            duration: 0.3,
            pointerEvents: "auto"
        });

        gsap.to(items, {
            opacity: 0.35,
            duration: 0.3
        });

        gsap.to(overlayItems, {
            opacity: 0,
            duration: 0.3
        })

    }

    function activate(index) {

    active = index;

    hotspots.forEach((hotspot, i) => {

        hotspot.classList.toggle("active", i === index);

        const pulse = hotspot.querySelector(".pulse");

        if (i === index) {
            gsap.killTweensOf(pulse);
            gsap.set(pulse, {
                scale: 1,
                opacity: .35
            });
        } else {
            startPulse(hotspot);
        }

    });

    items.forEach((item, i) => {
        gsap.to(item, {
            opacity: i === index ? 1 : .35,
            duration: .3
        });
    });
    overlayItems.forEach((item, i) => {
        gsap.to(item, {
            opacity: i === index ? 1 : 0,
            duration: .3
        });
    });

    const hotspot = hotspots[index];

    // Position of hotspot in SVG coordinates
    const svgPoint = hotspot.transform.baseVal.getItem(0);

    const hx = svgPoint.matrix.e;
    const hy = svgPoint.matrix.f;

    // Image dimensions
    const width = image.clientWidth;
    const height = image.clientHeight;

    // SVG viewBox
    const viewBox = overlay.viewBox.baseVal;

    // Convert SVG coords to image pixels
    const px = hx / viewBox.width * width;
    const py = hy / viewBox.height * height;

    const scale = zooms[index].scale;

    // Center hotspot in container
    const x = width / 2 - px * scale;
    const y = height / 2 - py * scale;

    gsap.to(image, {
        scale,
        x,
        y,
        duration: 1,
        ease: "power3.inOut"
    });

    gsap.to(overlay, {
        opacity: 0,
        pointerEvents: "none",
        duration: .3
    });

}

    hotspots.forEach(hotspot => {

        hotspot.addEventListener("click", (e) => {

            e.stopPropagation();

            const index = Number(hotspot.dataset.index);

            if (index === active) {
                reset();
            } else {
                activate(index);
            }

        });

    });

    document.addEventListener("click", () => {

        if (active !== -1) {
            reset();
        }

    });

    ScrollTrigger.addEventListener("refresh", () => {
        // if (active !== -1) {
        //     activate(active, true);
        // }
        if (active !== -1) {
            reset();
        }
    });

}


function initImageSequence() {
    const section = document.querySelector("#product-sequence");
    const canvas = section?.querySelector("#image-sequence");
    if (!canvas) return;

    const context = canvas.getContext("2d");
    const frameCount = 192;
    const playhead = { frame: 0 };

    // Cover-fit, equivalent to object-fit: cover
    const render = () => {
        const img = images[Math.round(playhead.frame)];
        if (!img?.complete || !img.naturalWidth) return;

        const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
        const width = img.naturalWidth * scale;
        const height = img.naturalHeight * scale;

        context.drawImage(img, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    };

    const images = Array.from({ length: frameCount }, (_, i) => {
        const img = new Image();
        img.onload = () => {
            if (i === Math.round(playhead.frame)) render();
        };
        img.src = `assets/sequence/frame_${String(i + 1).padStart(4, "0")}.jpg`;
        return img;
    });

    new ResizeObserver(() => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        render();
    }).observe(canvas);

    const track = section.querySelector(".sequence-track");
    const title = section.querySelector(".sequence-title");
    const overlay = section.querySelector(".sequence-overlay");
    const cards = section.querySelectorAll(".sequence-card");

    // Frames, then reveal. Both are scrubbed, so scrolling up reverses them in order.
    const buildTimeline = (scrollTrigger) =>
        gsap.timeline({ scrollTrigger: { trigger: section, start: "top top", scrub: true, ...scrollTrigger } })
            .to(playhead, { frame: frameCount - 1, duration: 1, ease: "none", onUpdate: render })
            .fromTo(overlay, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ease: "none" })
            .fromTo(title,
                { autoAlpha: 0, scale: 1.2, transformOrigin: "left center" },
                { autoAlpha: 1, scale: 1, duration: 0.4, ease: "none" }, "<");

    const media = gsap.matchMedia();

    // Mobile: pinned section, cards move horizontally
    media.add("(max-width: 767px)", () => {
        const distance = () => track.scrollWidth - track.clientWidth;

        buildTimeline({
            end: () => `+=${window.innerHeight * 2.8 + distance()}`,
            pin: true,
            invalidateOnRefresh: true
        })
            .fromTo(cards, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "none" })
            .to(track, { x: () => -distance(), duration: 1.2, ease: "none" });
    });

    // Tablet and desktop
    media.add("(min-width: 768px)", () => {
        buildTimeline({ end: "+=192%" });

        gsap.set(cards, { autoAlpha: 0, y: 60 });

        ScrollTrigger.batch(cards, {
            start: "top 85%",
            onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1, ease: "power2.out", overwrite: true }),
            onLeaveBack: (batch) => gsap.to(batch, { autoAlpha: 0, y: 60, duration: 0.4, overwrite: true })
        });
    });
}

function coreSwiper_custom(){
    const heroEl = document.querySelector('.home_slider_xl .swiper');
  if (!heroEl) return;

  const counterMask = heroEl.querySelector('.counter-mask');
  const pad = (n) => String(n).padStart(2, '0');

  let counterTween = null;
  let pendingOldNode = null;

  function animateIn(slideEl) {
    if (!slideEl) return;
    const img = slideEl.querySelector('.sliderMedia img');
    const masks = slideEl.querySelectorAll('.mask > *');

    gsap.killTweensOf(img);
    gsap.killTweensOf(masks);
    gsap.set(masks, { opacity: 1 });

    gsap.fromTo(img,
      { scale: 1.15 },
      { scale: 1, duration: 1.8, ease: 'power2.out' }
    );
    gsap.fromTo(masks,
      { yPercent: 0, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.15 }
    );
  }

  function animateOut(slideEl) {
    if (!slideEl) return;
    const masks = slideEl.querySelectorAll('.mask > *');
    gsap.killTweensOf(masks);
    gsap.to(masks, { opacity: 0, duration: 0.4, ease: 'power2.in' });
  }

  function updateCounter(num) {
  if (!counterMask) return;
  const text = pad(num);

  // Full stop: kill every tween touching this mask before touching anything
  const existing = counterMask.querySelectorAll('.counter-num');
  gsap.killTweensOf(existing);

  // Collapse to one authoritative node — whatever survives becomes "current".
  // This makes the function correct regardless of how many prior calls
  // were interrupted mid-flight.
  const current = existing[existing.length - 1];
  existing.forEach((node) => { if (node !== current) node.remove(); });
  gsap.set(current, { yPercent: 0 });

  if (current.textContent === text) return; // already showing this number

  const next = current.cloneNode(true);
  next.textContent = text;
  gsap.set(next, { yPercent: 100 });
  counterMask.appendChild(next);

  gsap.timeline({ onComplete: () => current.remove() })
    .to(current, { yPercent: -100, duration: 0.6, ease: 'power3.inOut' }, 0)
    .to(next, { yPercent: 0, duration: 0.6, ease: 'power3.inOut' }, 0);
}

  const swiper = new Swiper(heroEl, {
    modules: [EffectFade, Autoplay, Navigation],
    effect: 'fade',
    fadeEffect: { crossFade: false },
    speed: 900,
    loop: true,
    autoplay: { delay: 5500, disableOnInteraction: false },
    navigation: { nextEl: '.swiper-next', prevEl: '.swiper-prev' },
    on: {
      slideChangeTransitionStart(sw) {
        animateOut(sw.slides[sw.previousIndex]);
        animateIn(sw.slides[sw.activeIndex]);
        updateCounter(sw.realIndex + 1);
      },
      init(sw) {
        animateIn(sw.slides[sw.activeIndex]);
        updateCounter(sw.realIndex + 1);
      }
    }
  });

}


function initNavigation() {

  const menu = document.querySelector("#mobile-navigation");
  const panel = document.querySelector(".mobile-navigation-panel");
  const backdrop = document.querySelector(".mobile-navigation-backdrop");

  const toggle = document.querySelector(".mobile-menu-toggle");
  const menuLabel = document.querySelector(".menu-label");
  const closeLabel = document.querySelector(".close-label");

  const links = gsap.utils.toArray(".mobile-nav-link");
  const info = document.querySelector(".mobile-navigation-info");

  const desktopLinks = document.querySelectorAll(".desktop-nav-link");
  const talkButton = document.querySelector(".mobile-talk-button");

  if (!menu || !panel || !toggle) return;

  const breakpoint = window.matchMedia("(min-width: 1024px)");

  let isOpen = false;
  let isAnimating = false;

  const lenis = window.lenis;

  // ----------------------------------
  // Smooth scrolling
  // ----------------------------------

  function smoothScroll(target) {

    const element = document.querySelector(target);

    if (!element) return;

    if (lenis?.scrollTo) {

      lenis.scrollTo(element, {
        offset: -80,
        duration: 1.4,
        easing: t => Math.min(
          1,
          1.001 - Math.pow(2, -10 * t)
        )
      });

    } else {

      element.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    }

  }

  // ----------------------------------
  // Initial states
  // ----------------------------------

  gsap.set(menu, {
    autoAlpha: 0
  });

  gsap.set(backdrop, {
    opacity: 0
  });

  gsap.set(panel, {
    scale: 0.05,
    opacity: 0,
    transformOrigin: "50% 100%"
  });

  gsap.set(links, {
    y: 35,
    opacity: 0
  });

  gsap.set(info, {
    y: 20,
    opacity: 0
  });

  // Toggle labels
  gsap.set(menuLabel, {
    yPercent: 0
  });

  gsap.set(closeLabel, {
    yPercent: 100
  });

  // ----------------------------------
  // Opening timeline
  // ----------------------------------

  const menuTimeline = gsap.timeline({
    paused: true,
    defaults: {
      ease: "power3.out"
    }
  });

  menuTimeline

    .to(backdrop, {
      opacity: 1,
      duration: 0.55
    }, 0)

    .to(panel, {
      scale: 1,
      opacity: 1,
      borderRadius: "40px",
      duration: 0.85,
      ease: "expo.out"
    }, 0)

    .to(links, {
      y: 0,
      opacity: 1,
      duration: 0.55,
      stagger: 0.09,
      ease: "power3.out"
    }, 0.4)

    .to(info, {
      y: 0,
      opacity: 1,
      duration: 0.5
    }, 0.65);


  // ----------------------------------
  // Dedicated closing timeline
  // ----------------------------------

  const closeTimeline = gsap.timeline({
    paused: true,
    defaults: {
      ease: "power2.in"
    }
  });

  closeTimeline

    .to(links, {
      y: 15,
      opacity: 0,
      duration: 0.2,
      stagger: {
        each: 0.025,
        from: "end"
      }
    }, 0)

    .to(info, {
      y: 10,
      opacity: 0,
      duration: 0.18
    }, 0)

    .to(panel, {
      scale: 0.05,
      opacity: 0,
      duration: 0.35,
      ease: "power3.in"
    }, 0.08)

    .to(backdrop, {
      opacity: 0,
      duration: 0.3
    }, 0.1);


  // ----------------------------------
  // Toggle text animation
  // ----------------------------------

  function animateToggle(open) {

    gsap.to(menuLabel, {
      yPercent: open ? -100 : 0,
      duration: 0.3,
      ease: "power3.inOut",
      overwrite: true
    });

    gsap.to(closeLabel, {
      yPercent: open ? 0 : 100,
      duration: 0.3,
      ease: "power3.inOut",
      overwrite: true
    });

  }


  // ----------------------------------
  // Open menu
  // ----------------------------------

  function openMenu() {

    if (isOpen || isAnimating || breakpoint.matches) return;

    isOpen = true;
    isAnimating = true;

    menu.classList.remove("invisible");

    gsap.set(menu, {
      autoAlpha: 1
    });

    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close navigation");

    menu.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    lenis?.stop?.();

    animateToggle(true);

    menuTimeline.eventCallback("onComplete", () => {
      isAnimating = false;
    });

    menuTimeline.play(0);

  }


  // ----------------------------------
  // Close menu
  // ----------------------------------

  function closeMenu(callback) {

    if (!isOpen || isAnimating) return;

    isOpen = false;
    isAnimating = true;

    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");

    animateToggle(false);

    closeTimeline.eventCallback("onComplete", () => {

      menu.classList.add("invisible");

      gsap.set(menu, {
        autoAlpha: 0
      });

      menu.setAttribute("aria-hidden", "true");

      document.body.style.overflow = "";

      lenis?.start?.();

      isAnimating = false;

      callback?.();

    });

    closeTimeline.restart();

  }


  // ----------------------------------
  // Toggle button
  // ----------------------------------

  toggle.addEventListener("click", () => {

    if (isAnimating) return;

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }

  });


  // ----------------------------------
  // Mobile navigation links
  // ----------------------------------

  links.forEach(link => {

    link.addEventListener("click", event => {

      event.preventDefault();

      const target = link.getAttribute("href");

      closeMenu(() => {
        smoothScroll(target);
      });

    });

  });


  // ----------------------------------
  // Let's Talk button
  // ----------------------------------

  talkButton?.addEventListener("click", event => {

    event.preventDefault();

    const target = talkButton.getAttribute("href");

    if (isOpen) {

      closeMenu(() => {
        smoothScroll(target);
      });

    } else {

      smoothScroll(target);

    }

  });


  // ----------------------------------
  // Desktop navigation
  // ----------------------------------

  desktopLinks.forEach(link => {

    link.addEventListener("click", event => {

      event.preventDefault();

      smoothScroll(link.getAttribute("href"));

    });

  });


  // ----------------------------------
  // Backdrop click
  // ----------------------------------

  backdrop.addEventListener("click", () => {
    closeMenu();
  });


  // ----------------------------------
  // Escape key
  // ----------------------------------

  document.addEventListener("keydown", event => {

    if (event.key === "Escape" && isOpen) {
      closeMenu();
    }

  });


  // ----------------------------------
  // Desktop breakpoint reset
  // ----------------------------------

  breakpoint.addEventListener("change", event => {

    if (!event.matches) return;

    isOpen = false;
    isAnimating = false;

    menuTimeline.pause(0);
    closeTimeline.pause(0);

    gsap.set(menu, {
      autoAlpha: 0
    });

    menu.classList.add("invisible");

    menu.setAttribute("aria-hidden", "true");

    gsap.set(panel, {
      scale: 0.05,
      opacity: 0
    });

    gsap.set(backdrop, {
      opacity: 0
    });

    gsap.set(links, {
      y: 35,
      opacity: 0
    });

    gsap.set(info, {
      y: 20,
      opacity: 0
    });

    gsap.set(menuLabel, {
      yPercent: 0
    });

    gsap.set(closeLabel, {
      yPercent: 100
    });

    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");

    document.body.style.overflow = "";

    lenis?.start?.();

  });

}

function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;

  const move = gsap.quickTo(header, 'yPercent', {
    duration: 0.4,
    ease: 'power3.out',
  });

  let lastY = 0;
  let visible = true;

  function update(y) {

    if (y <= 0) {
      visible = true;
      move(0);

    } else if (Math.abs(y - lastY) > 4) {
      visible = y < lastY;
      move(visible ? 0 : -130);
    }

    header.toggleAttribute('data-scrolled', visible && y > 8);

    lastY = y;
  }

  const lenis = window.lenis;

  if (lenis) {
    lenis.on('scroll', ({ scroll }) => update(scroll));
  } else {
    window.addEventListener(
      'scroll',
      () => update(window.scrollY),
      { passive: true }
    );
  }
}
setInitialStates();
document.addEventListener('DOMContentLoaded', () => {
    const lenis = initLenis();

    window.lenis = lenis;

    initHeader();
    initNavigation();

    swiperSliders();
    initScrollAnimations();
    initImageSequence();
    interactiveMedia();
    coreSwiper_custom();

    window.addEventListener('load', () => ScrollTrigger.refresh());
});