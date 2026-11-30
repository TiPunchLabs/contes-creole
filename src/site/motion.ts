/** Class on `<html>` once blocks may wait for their reveal (see site.css). */
const MOTION_CLASS = "has-motion";

/**
 * The motion of a page, after depi.security's: on its first display the head rises in (`data-enter`
 * on `root`, played by site.css), and each `[data-reveal]` block rises in as it enters the window.
 * A page drawn again (language, menu) shows everything at once. Without IntersectionObserver, or
 * under reduced motion (site.css), nothing is ever hidden.
 */
export function createMotion(root: HTMLElement): { apply(): void } {
  const supported = "IntersectionObserver" in window;
  let first = true;
  const sight = supported
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.setAttribute("data-revealed", "");
            sight?.unobserve(entry.target);
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      )
    : null;
  if (supported) document.documentElement.classList.add(MOTION_CLASS);
  return {
    apply() {
      root.toggleAttribute("data-enter", first);
      for (const block of root.querySelectorAll("[data-reveal]")) {
        if (first && sight) sight.observe(block);
        else block.setAttribute("data-revealed", "");
      }
      first = false;
    },
  };
}
