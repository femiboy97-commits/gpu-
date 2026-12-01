// Motion graphics powered by Motion (the vanilla JS library from the Framer Motion team).
// If the CDN is unreachable, everything stays visible without animation.
export async function animatePage() {
  let M;
  try { M = await import("https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm"); } catch { return; }
  const { animate, inView, stagger } = M;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll("[data-hero] > *").forEach(el => (el.style.opacity = 0));
  animate("[data-hero] > *", { opacity: [0, 1], y: [30, 0] }, { delay: stagger(0.12), duration: 0.8, easing: [0.22, 1, 0.36, 1] });

  const phone = document.querySelector(".phone");
  if (phone) {
    animate(phone, { opacity: [0, 1], y: [80, 0], rotate: [-8, -3] }, { duration: 1.1, easing: [0.22, 1, 0.36, 1] });
    animate(phone, { y: [0, -14, 0] }, { duration: 6, repeat: Infinity, easing: "ease-in-out", delay: 1.2 });
    const splash = phone.querySelector(".splash");
    if (splash) { animate(splash, { opacity: [1, 0] }, { delay: 1.8, duration: 0.6 }); setTimeout(() => (splash.style.display = "none"), 2500); }
    animate(".page .tile, .page .row span", { opacity: [0, 1], scale: [0.9, 1] }, { delay: stagger(0.06, { start: 2.1 }), duration: 0.4 });
  }

  document.querySelectorAll("[data-stagger]").forEach(group => {
    const items = group.children;
    [...items].forEach(i => (i.style.opacity = 0));
    inView(group, () => { animate(items, { opacity: [0, 1], y: [40, 0], scale: [0.96, 1] }, { delay: stagger(0.07), duration: 0.6, easing: [0.22, 1, 0.36, 1] }); }, { amount: 0.15 });
  });

  document.querySelectorAll("[data-reveal]").forEach(el => {
    el.style.opacity = 0;
    inView(el, () => { animate(el, { opacity: [0, 1], y: [40, 0] }, { duration: 0.7 }); }, { amount: 0.2 });
  });
}
