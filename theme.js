(() => {
  "use strict";
  const root = document.documentElement;
  const storageKey = "zynayush-theme";
  const themes = ["dark", "light", "oled"];
  const icons = { dark: "☾", light: "☼", oled: "◉" };
  const nextMode = { dark: "light", light: "oled", oled: "dark" };
  const readTheme = () => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (themes.includes(saved)) return saved;
    } catch (_) {}
    return "dark";
  };
  const applyTheme = (mode, persist = false, animateIcon = false) => {
    const current = themes.includes(mode) ? mode : "dark";
    root.setAttribute("data-theme", current);
    root.style.colorScheme = current === "oled" ? "dark" : current;
    root.classList.add("theme-animate");
    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      const next = nextMode[current];
      const icon = button.querySelector(".theme-toggle-icon");
      button.setAttribute("aria-pressed", String(current !== "dark"));
      button.setAttribute("aria-label", "Current theme: " + current.toUpperCase() + ". Click to switch to " + next.toUpperCase() + " mode.");
      button.setAttribute("title", current.toUpperCase() + " mode — next: " + next.toUpperCase());
      if (icon) {
        const motionAllowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (animateIcon && motionAllowed) {
          icon.dataset.previousIcon = icon.textContent || icons[current];
          icon.dataset.currentIcon = icons[current];
          icon.textContent = icons[current];
          icon.classList.remove("ds-icon-swapping");
          void icon.offsetWidth;
          icon.classList.add("ds-icon-swapping");
          window.clearTimeout(icon._swapTimer);
          icon._swapTimer = window.setTimeout(() => {
            icon.classList.remove("ds-icon-swapping");
            delete icon.dataset.previousIcon;
            delete icon._swapTimer;
          }, 210);
        } else {
          icon.textContent = icons[current];
          delete icon.dataset.previousIcon;
          icon.dataset.currentIcon = icons[current];
          icon.classList.remove("ds-icon-swapping");
        }
      }
      button.dataset.currentTheme = current;
    });
    if (persist) {
      try { localStorage.setItem(storageKey, current); } catch (_) {}
    }
    window.clearTimeout(applyTheme.timer);
    applyTheme.timer = window.setTimeout(() => root.classList.remove("theme-animate"), 450);
  };
  applyTheme(readTheme());
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-theme-toggle]");
    if (!button) return;
    const current = root.getAttribute("data-theme") || "dark";
    const next = nextMode[current] || "dark";
    const motionAllowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = Number.isFinite(event.clientX) && event.clientX > 0 ? event.clientX : window.innerWidth / 2;
    const y = Number.isFinite(event.clientY) && event.clientY > 0 ? event.clientY : 54;
    root.style.setProperty("--ui-theme-x", x + "px");
    root.style.setProperty("--ui-theme-y", y + "px");
    const commitTheme = () => applyTheme(next, true, event.detail > 0);
    if (motionAllowed && typeof document.startViewTransition === "function") {
      try {
        const transition = document.startViewTransition(commitTheme);
        transition.finished.finally(() => {root.style.removeProperty("--ui-theme-x");root.style.removeProperty("--ui-theme-y");});
      } catch (_) { commitTheme(); }
    } else commitTheme();
    button.classList.remove("ds-theme-confirm");
    void button.offsetWidth;
    if (motionAllowed) {button.classList.add("ds-theme-confirm");window.setTimeout(() => button.classList.remove("ds-theme-confirm"), 260);}
  });

  // Resilient avatar loading for the creator's Minecraft skin head.
  // Minotar documents username-based face endpoints; MCHeads is the fallback.
  const skinFallbacks = [
    "https://minotar.net/avatar/ZynAyush/64.png",
    "https://mc-heads.net/avatar/ZynAyush/64/nohelm.png",
    "https://mc-heads.net/avatar/ZynAyush/64.png",
    "https://mc-heads.net/head/ZynAyush/64"
  ];
  document.querySelectorAll("img.logo-skin-head").forEach(img => {
    let attempt = 0;
    let finished = false;
    const showFallback = () => {
      if (finished) return;
      if (attempt < skinFallbacks.length) {
        img.src = skinFallbacks[attempt++];
        return;
      }
      finished = true;
      img.hidden = true;
      if (!img.parentElement.querySelector(".logo-mark-fallback")) {
        const fallback = document.createElement("span");
        fallback.className = "logo-mark-fallback";
        fallback.setAttribute("aria-label", "ZynAyush");
        fallback.textContent = "ZA";
        img.insertAdjacentElement("afterend", fallback);
      }
    };
    img.addEventListener("load", () => { finished = true; });
    img.addEventListener("error", showFallback);
    // Start with a fresh, documented username URL instead of a stale cached URL.
    img.src = skinFallbacks[attempt++];
    // Catch an image request that failed before this handler was attached.
    if (img.complete && img.naturalWidth === 0) showFallback();
  });
})();