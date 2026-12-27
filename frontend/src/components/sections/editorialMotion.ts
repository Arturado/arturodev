import { animate, createScope, stagger } from "animejs";
import { useEffect, useLayoutEffect, type RefObject } from "react";

const MOTION = {
  ease: "out(3)",
  heroDuration: 620,
  revealDuration: 440,
  heroOffset: 18,
  revealOffset: 12,
  heroStagger: 85,
  revealStagger: 55,
} as const;

type RevealOptions = { selector: string; threshold?: number; rootMargin?: string };

// Content stays visible in HTML/CSS. Only the running animation applies opacity.
export function useEditorialReveal(rootRef: RefObject<HTMLElement | null>, options: RevealOptions) {
  const { selector, threshold = 0.12, rootMargin = "0px 0px -32px 0px" } = options;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scope: ReturnType<typeof createScope> | null = null;
    let revealed = false;

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      if (media.matches) return;
      const targets = root.querySelectorAll(selector);
      if (!targets.length) return;
      scope = createScope({ root }).add(() => {
        animate(targets, {
          opacity: [0, 1],
          y: [MOTION.revealOffset, 0],
          duration: MOTION.revealDuration,
          delay: stagger(MOTION.revealStagger),
          ease: MOTION.ease,
        });
      });
    };
    const onPreferenceChange = () => {
      if (media.matches) {
        scope?.revert();
        scope = null;
      }
    };
    media.addEventListener("change", onPreferenceChange);
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            reveal();
            observer?.disconnect();
          }
        }, { threshold, rootMargin })
      : null;
    if (observer) observer.observe(root);
    else reveal();

    return () => {
      observer?.disconnect();
      media.removeEventListener("change", onPreferenceChange);
      scope?.revert();
    };
  }, [rootRef, selector, threshold, rootMargin]);
}

export function useHeroEntrance(rootRef: RefObject<HTMLElement | null>, slideId: string) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scope: ReturnType<typeof createScope> | null = null;
    const start = () => {
      scope?.revert();
      scope = null;
      if (media.matches) return;
      const targets = root.querySelectorAll(".hero-eyebrow, h1, .hero-description, .hero-actions a, .hero-project-link");
      scope = createScope({ root }).add(() => {
        animate(targets, {
          opacity: [0, 1],
          y: [MOTION.heroOffset, 0],
          duration: MOTION.heroDuration,
          delay: stagger(MOTION.heroStagger),
          ease: MOTION.ease,
        });
      });
    };
    start();
    const onPreferenceChange = () => {
      if (media.matches) {
        scope?.revert();
        scope = null;
      }
    };
    media.addEventListener("change", onPreferenceChange);
    return () => {
      media.removeEventListener("change", onPreferenceChange);
      scope?.revert();
    };
  }, [rootRef, slideId]);
}
