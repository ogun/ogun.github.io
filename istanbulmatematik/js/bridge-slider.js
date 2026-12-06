const INTERVAL = 6000;

export function initBridgeSlider() {
  const root = document.querySelector("[data-bridge-slider]");
  if (!root) return;

  const slides = Array.from(root.querySelectorAll("[data-bridge-slide]"));
  const dots = Array.from(root.querySelectorAll("[data-bridge-dot]"));
  const prev = root.querySelector("[data-bridge-prev]");
  const next = root.querySelector("[data-bridge-next]");
  const toggle = root.querySelector("[data-bridge-toggle]");
  if (slides.length < 2) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
  let timer = null;
  let paused = false;
  let userPaused = false;

  function syncSlides() {
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      if (active) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle("is-active", active);
      if (active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function show(target) {
    const nextIndex = (target + slides.length) % slides.length;
    if (nextIndex === index) return;
    index = nextIndex;
    syncSlides();
  }

  function stop() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function start() {
    stop();
    if (paused || userPaused || reducedMotion.matches) return;
    timer = window.setInterval(() => show(index + 1), INTERVAL);
  }

  function restart() {
    start();
  }

  prev?.addEventListener("click", () => {
    show(index - 1);
    restart();
  });

  next?.addEventListener("click", () => {
    show(index + 1);
    restart();
  });

  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => {
      show(i);
      restart();
    });
  });

  toggle?.addEventListener("click", () => {
    userPaused = !userPaused;
    toggle.setAttribute("aria-label", userPaused ? "Slayt gösterisini başlat" : "Slayt gösterisini duraklat");
    toggle.textContent = userPaused ? "▶" : "❚❚";
    if (userPaused) {
      stop();
    } else {
      paused = false;
      start();
    }
  });

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
      restart();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
      restart();
    }
  });

  root.addEventListener("mouseenter", () => {
    paused = true;
    stop();
  });
  root.addEventListener("mouseleave", () => {
    paused = false;
    start();
  });
  root.addEventListener("focusin", () => {
    paused = true;
    stop();
  });
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget)) {
      paused = false;
      start();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  const onMotionChange = () => start();
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", onMotionChange);
  else if (reducedMotion.addListener) reducedMotion.addListener(onMotionChange);

  slides.forEach((slide) => {
    if (slide.complete) return;
    const img = new Image();
    img.src = slide.currentSrc || slide.src;
  });

  syncSlides();
  start();
}
