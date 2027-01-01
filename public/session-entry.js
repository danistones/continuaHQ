// Runs before first paint. The same element stays mounted across pending routes.
// The wall clock keeps the wave in phase across Clerk and portal redirects.
(() => {
  if (
    /^(student|staff)\.continua\.sh$/.test(location.hostname) ||
    /^\/(programs|demo)(\/|$)/.test(location.pathname) ||
    /^#\/?(staff|student|school)(\/|$)/.test(location.hash) ||
    /^\/(student|staff|admin|sign-in|sign-up|info-session|check-in)(\/|$)/.test(
      location.pathname,
    )
  ) {
    document.documentElement.setAttribute("data-session-entry", "");
    document.title = "Continua";
  }

  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const inks = ["#a6e6ff", "#35c5ef", "#328ff9", "#1564ce", "#123e82"];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function paint(context, phase) {
    context.clearRect(0, 0, 200, 90);
    for (let x = 0; x < 40; x++) {
      const angle = 2 * Math.PI * (x / 36 - phase);
      const center = 8.5 + 2.8 * Math.sin(angle) + 0.75 * Math.sin(2 * angle);
      const weight = Math.sin((Math.PI * (x + 0.5)) / 40);
      for (let y = 0; y < 18; y++) {
        const threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
        const d = (y - center) / (2.5 + 2 * weight);
        if ((1.28 - Math.abs(d)) * Math.min(1, weight * 1.7) <= threshold)
          continue;
        const ink = Math.floor(2 + d * 2 + threshold);
        context.fillStyle = inks[Math.min(4, Math.max(0, ink))];
        context.fillRect(x * 5, y * 5, 4, 4);
      }
    }
  }

  customElements.define(
    "continua-grid",
    class extends HTMLElement {
      connectedCallback() {
        const canvas = document.createElement("canvas");
        canvas.width = 200;
        canvas.height = 90;
        canvas.setAttribute("aria-hidden", "true");
        this.replaceChildren(canvas);
        const context = canvas.getContext("2d");
        if (!context) return;
        const update = () =>
          paint(context, motion.matches ? 0 : (Date.now() % 3200) / 3200);
        const refresh = () => {
          clearInterval(this.timer);
          this.timer = undefined;
          update();
          if (!motion.matches && this.visible && !document.hidden)
            this.timer = setInterval(update, 50);
        };
        this.observer = new IntersectionObserver(([entry]) => {
          this.visible = entry.isIntersecting;
          refresh();
        });
        this.observer.observe(canvas);
        motion.addEventListener("change", refresh);
        document.addEventListener("visibilitychange", refresh);
        this.stop = () => {
          clearInterval(this.timer);
          this.observer.disconnect();
          motion.removeEventListener("change", refresh);
          document.removeEventListener("visibilitychange", refresh);
        };
        update();
      }
      disconnectedCallback() {
        this.stop?.();
      }
    },
  );
})();
