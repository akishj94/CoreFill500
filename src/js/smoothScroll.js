
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let lenisInstance = null;
let lockCount = 0;
let scrollY = 0;

export function initLenis() {

    // Prevent multiple Lenis instances.
    if (lenisInstance) return lenisInstance;

    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) =>
            Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        prevent: (node) =>
            node.closest('.modalContainer')
    });

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time) => {
        lenis.raf(time * 1000);
    };

    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    lenisInstance = lenis;

    return lenis;
}

export function disableLenis() {

    lockCount++;

    if (lockCount > 1) return;

    if (lenisInstance) {

        lenisInstance.stop();

    } else {

        scrollY = window.scrollY;

        Object.assign(document.body.style, {
            overflow: 'hidden',
            position: 'fixed',
            top: `-${scrollY}px`,
            width: '100%'
        });

    }
}

export function enableLenis() {

    if (lockCount <= 0) return;

    lockCount--;

    if (lockCount > 0) return;

    if (lenisInstance) {

        lenisInstance.start();

    } else {

        Object.assign(document.body.style, {
            overflow: '',
            position: '',
            top: '',
            width: ''
        });

        window.scrollTo(0, scrollY);

    }
}

export function getLenis() {
    return lenisInstance;
}
