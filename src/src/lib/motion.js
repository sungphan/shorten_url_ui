import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const REDUCED = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.(REDUCED).matches;
}

// Runs `setup` only for users who have not asked the OS for reduced motion.
// Animations made inside are reverted when the preference flips or the
// component unmounts.
export function withMotion(setup, scope) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", setup, scope);
  return () => mm.revert();
}

export { gsap, useGSAP };
