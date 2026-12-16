(() => {
  "use strict";
  const disclaimerKey = "zynayush-disclaimer-accepted-v1";
  const overlay = document.getElementById("site-disclaimer");
  const accept = document.querySelector("[data-disclaimer-accept]");
  const sidebar = document.getElementById("site-sidebar");
  const backdrop = document.querySelector("[data-sidebar-backdrop]");
  const openButton = document.querySelector("[data-sidebar-open]");
  const closeButton = document.querySelector("[data-sidebar-close]");
  const root = document.documentElement;
  let closeTimer = 0;
  let lastInputWasKeyboard = false;

  let accepted = false;
  try { accepted = localStorage.getItem(disclaimerKey) === "yes"; } catch (_) {}
  if (overlay) {
    if (accepted) overlay.hidden = true;
    else {
      root.classList.add("disclaimer-open");
      window.setTimeout(() => accept && accept.focus(), 0);
    }
  }
  if (accept && overlay) {
    accept.addEventListener("click", () => {
      try { localStorage.setItem(disclaimerKey, "yes"); } catch (_) {
        const note = overlay.querySelector(".disclaimer-note");
        if (note) note.textContent = "Storage is blocked in this browser. Please enable site storage to remember acceptance.";
        return;
      }
      overlay.hidden = true;
      root.classList.remove("disclaimer-open");
      if (openButton) openButton.focus();
    });
  }

  const isTouchLayout = () => !!(window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches);
  const cancelClose = () => {
    if (closeTimer) window.clearTimeout(closeTimer);
    closeTimer = 0;
  };
  const setSidebar = (open, focus = false, returnFocus = false) => {
    if (!sidebar || !backdrop) return;
    cancelClose();
    sidebar.classList.toggle("is-open", open);
    sidebar.setAttribute("aria-hidden", String(!open));
    backdrop.hidden = !open;
    if (openButton) openButton.setAttribute("aria-expanded", String(open));
    root.classList.toggle("sidebar-open-state", open);
    if (open && focus && closeButton) closeButton.focus();
    if (!open && returnFocus && openButton) openButton.focus();
  };
  const scheduleClose = () => {
    // Touch drawers are click/swipe controlled; never dismiss them on pointerleave.
    if (isTouchLayout()) return;
    cancelClose();
    closeTimer = window.setTimeout(() => {
      const pointerInside = (sidebar && sidebar.matches(":hover")) ||
        (openButton && openButton.matches(":hover"));
      const keyboardFocusInside = lastInputWasKeyboard &&
        ((sidebar && sidebar.contains(document.activeElement)) ||
         (openButton && openButton === document.activeElement));
      if (!pointerInside && !keyboardFocusInside) setSidebar(false, false, false);
    }, 240);
  };

  if (openButton) {
    openButton.addEventListener("mouseenter", () => {
      if (isTouchLayout()) return;
      lastInputWasKeyboard = false;
      setSidebar(true, false, false);
    });
    openButton.addEventListener("mouseleave", () => {
      if (!isTouchLayout()) scheduleClose();
    });
    openButton.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch" && !isTouchLayout()) {
        lastInputWasKeyboard = false;
        setSidebar(true, false, false);
      }
    });
    openButton.addEventListener("pointerleave", event => {
      if (event.pointerType !== "touch" && !isTouchLayout()) scheduleClose();
    });
    openButton.addEventListener("focus", () => {
      if (lastInputWasKeyboard) setSidebar(true, false, false);
    });
    openButton.addEventListener("click", () => {
      if (isTouchLayout()) setSidebar(!sidebar.classList.contains("is-open"), false, false);
      else setSidebar(true, false, false);
    });
  }
  document.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") lastInputWasKeyboard = false;
  }, true);
  document.addEventListener("keydown", event => {
    if (event.key === "Tab" || event.key.startsWith("Arrow")) lastInputWasKeyboard = true;
  }, true);
  document.addEventListener("pointerover", event => {
    if (isTouchLayout() || event.pointerType === "touch") return;
    if (openButton && openButton.contains(event.target)) {
      lastInputWasKeyboard = false;
      setSidebar(true, false, false);
    }
    if (sidebar && sidebar.contains(event.target)) cancelClose();
  });
  document.addEventListener("pointerout", event => {
    if (isTouchLayout() || event.pointerType === "touch") return;
    if (openButton && openButton.contains(event.target) && !openButton.contains(event.relatedTarget)) scheduleClose();
    if (sidebar && sidebar.contains(event.target) && !sidebar.contains(event.relatedTarget)) scheduleClose();
  });
  if (sidebar) {
    sidebar.addEventListener("mouseenter", () => { if (!isTouchLayout()) cancelClose(); });
    sidebar.addEventListener("mouseleave", () => { if (!isTouchLayout()) scheduleClose(); });
    sidebar.addEventListener("pointerenter", event => { if (event.pointerType !== "touch" && !isTouchLayout()) cancelClose(); });
    sidebar.addEventListener("pointerleave", event => { if (event.pointerType !== "touch" && !isTouchLayout()) scheduleClose(); });
    sidebar.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setSidebar(false, false, false)));
  }
  if (closeButton) closeButton.addEventListener("click", () => setSidebar(false, false, true));
  if (backdrop) backdrop.addEventListener("click", () => setSidebar(false, false, false));

  // Touch drawer gestures: swipe right from anywhere to open, swipe left to close.
  let touchStart = null;
  document.addEventListener("touchstart", event => {
    if (event.touches.length !== 1) { touchStart = null; return; }
    const touch = event.touches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true, capture: true });
  document.addEventListener("touchend", event => {
    if (!touchStart || !event.changedTouches.length || !isTouchLayout()) { touchStart = null; return; }
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(deltaX) < 72 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
    const isOpen = sidebar && sidebar.classList.contains("is-open");
    if (!isOpen && deltaX > 72) setSidebar(true, false, false);
    else if (isOpen && deltaX < -72) setSidebar(false, false, false);
  }, { passive: true, capture: true });
  document.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true, capture: true });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (sidebar && sidebar.classList.contains("is-open")) setSidebar(false, false, true);
      else if (overlay && !overlay.hidden) event.preventDefault();
    }
  });

  // Subtle scroll-in motion for sections and documentation, with graceful fallback.
  const revealTargets = document.querySelectorAll(
    ".hero .eyebrow, .hero h1, .hero-desc, .hero-meta, .hero .pixel-btn, .art-frame, .section-head, .project-card, .status-inner, .community-wrap, .doc-hero, .doc-section, .update-card, .updates-note, .comments-heading, .comments-preview, .discussion-fallback-card"
  );
  if (revealTargets.length && "IntersectionObserver" in window) {
    root.classList.add("motion-ready");
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -28px 0px" });
    revealTargets.forEach((element, index) => {
      element.classList.add("motion-reveal");
      if (element.classList.contains("project-card")) {
        element.style.setProperty("--reveal-delay", (index % 4) * 65 + "ms");
      }
      revealObserver.observe(element);
    });
  }
})();
/* Whole project card opens its documentation; nested source/download links keep their own actions. */
document.querySelectorAll(".project-card[data-doc-url]").forEach(card => {
  card.style.cursor = "pointer";
  card.addEventListener("click", event => {
    if (event.target.closest("a,button")) return;
    window.location.href = card.dataset.docUrl;
  });
  card.addEventListener("keydown", event => {
    if (event.target !== card) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      window.location.href = card.dataset.docUrl;
    }
  });
});

/* Global utility panels: bug reporting, back-to-top, and page translation. */
(() => {
  "use strict";
  const bugPanel = document.getElementById("bug-report-panel");
  const bugGithub = document.getElementById("bug-github-choice");
  const bugClose = document.querySelector("[data-bug-close]");
  let previousFocus = null;
  let bugCloseTimer = 0;
  const prefersReducedMotionForBug = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const openBugPanel = trigger => {
    if (!bugPanel || !bugGithub) return;
    if (bugCloseTimer) window.clearTimeout(bugCloseTimer);
    bugCloseTimer = 0;
    bugPanel.classList.remove("is-closing");
    previousFocus = trigger;
    const issueUrl = trigger && trigger.dataset.githubIssue;
    bugGithub.href = issueUrl || "https://github.com/ZynAyush/docs/issues";
    bugPanel.hidden = false;
    bugPanel.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("bug-report-open");
    if (bugClose) bugClose.focus();
  };
  const closeBugPanel = () => {
    if (!bugPanel || bugPanel.hidden || bugPanel.classList.contains("is-closing")) return;
    bugPanel.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("bug-report-open");
    const finishClose = () => {
      bugPanel.hidden = true;
      bugPanel.classList.remove("is-closing");
      bugCloseTimer = 0;
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    };
    if (prefersReducedMotionForBug()) finishClose();
    else {
      bugPanel.classList.add("is-closing");
      bugCloseTimer = window.setTimeout(finishClose, 155);
    }
  };
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-bug-report]");
    if (trigger) {
      event.preventDefault();
      openBugPanel(trigger);
      return;
    }
    if (event.target.closest("[data-bug-close]")) {
      closeBugPanel();
      return;
    }
    if (bugPanel && event.target === bugPanel) closeBugPanel();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && bugPanel && !bugPanel.hidden) closeBugPanel();
  });

  const topButton = document.querySelector("[data-back-to-top]");
  if (topButton) {
    const updateTopButton = () => topButton.classList.toggle("is-visible", window.scrollY > 300);
    updateTopButton();
    window.addEventListener("scroll", updateTopButton, { passive: true });
    topButton.addEventListener("click", () => {
      const reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  const languageSelect = document.getElementById("site-language-select");
  const translateButton = document.querySelector("[data-translate-page]");
  if (translateButton && languageSelect) {
    translateButton.addEventListener("click", () => {
      const language = languageSelect.value;
      if (!language) {
        languageSelect.focus();
        return;
      }
      const target = "https://translate.google.com/translate?sl=auto&tl=" +
        encodeURIComponent(language) + "&u=" + encodeURIComponent(window.location.href);
      window.location.assign(target);
    });
  }
})();

/* DiscordSRV-style site search — search-only feature, kept independent of the site layout. */
(() => {
  "use strict";
  if (document.getElementById("site-search-overlay")) return;

  const pages = [
    ["Home", "/docs/home/", "Main project archive · Minecraft projects and tools"],
    ["Projects", "/docs/projects/", "All public Minecraft projects · mods plugins resource packs"],
    ["About Me", "/docs/about/", "About ZynAyush and development focus"],
    ["Documentation", "/docs/docs/", "Project guides installation setup and troubleshooting"],
    ["FAQ", "/docs/faq/", "Common questions and answers"],
    ["Updates", "/docs/updates/", "Project releases changes and updates"],
    ["Community", "/docs/community/", "Discord discussions help and feedback"],
    ["Carpet Fake Players", "/docs/carpet-fake-players/", "Paper Purpur fake player plugin bots"],
    ["ZeroXFog", "/docs/zeroxfog/", "Minecraft resource pack fog Nether End caves"],
    ["Netherite Stones & Ores", "/docs/netherite-stones-ores/", "Minecraft resource pack textures ores stones"],
    ["Smooth Fonts 32x", "/docs/smooth-fonts-32x/", "Minecraft font resource pack UI readability"],
    ["Zyn’s Better Teams", "/docs/zyns-better-teams/", "Fabric server-side team management mod"]
  ];

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "site-search-trigger";
  trigger.setAttribute("aria-label", "Search this website");
  trigger.innerHTML = '<span aria-hidden="true">⌕</span><span class="site-search-trigger-label">Search</span><kbd>Ctrl K</kbd>';
  const logo = document.querySelector(".site-header .logo");
  const header = document.querySelector(".site-header");
  if (logo) logo.insertAdjacentElement("afterend", trigger);
  else if (header) header.appendChild(trigger);
  else return;

  const overlay = document.createElement("div");
  overlay.className = "site-search-overlay";
  overlay.id = "site-search-overlay";
  overlay.hidden = true;
  overlay.innerHTML = '<section class="site-search-dialog" role="dialog" aria-modal="true" aria-label="Search this website"><div class="site-search-row"><span aria-hidden="true">⌕</span><input id="site-search-input" type="search" autocomplete="off" placeholder="Search projects, guides, updates…" aria-label="Search this website"><button type="button" class="site-search-close" aria-label="Close search">×</button></div><div class="site-search-results" id="site-search-results" aria-live="polite"><p>Search project pages, guides, FAQs and updates.</p></div><div class="site-search-footer"><span>↑ ↓ to browse</span><span>ENTER to open</span><span>ESC to close</span></div></section>';
  document.body.appendChild(overlay);

  const input = overlay.querySelector("#site-search-input");
  const results = overlay.querySelector("#site-search-results");
  const closeButton = overlay.querySelector(".site-search-close");
  let previousFocus = null;
  let activeIndex = -1;

  const render = (query) => {
    const term = (query || "").trim().toLowerCase();
    const matches = pages.filter((page) => !term || page.join(" ").toLowerCase().includes(term));
    results.replaceChildren();
    activeIndex = -1;
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.textContent = "No matching pages. Try a project name or “installation”.";
      results.appendChild(empty);
      return;
    }
    matches.forEach((page) => {
      const link = document.createElement("a");
      link.href = page[1];
      const title = document.createElement("strong");
      title.textContent = page[0];
      const description = document.createElement("small");
      description.textContent = page[2];
      link.append(title, description);
      results.appendChild(link);
    });
  };
  let searchCloseTimer = 0;
  const prefersReducedMotionForSearch = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const open = () => {
    if (searchCloseTimer) window.clearTimeout(searchCloseTimer);
    searchCloseTimer = 0;
    overlay.classList.remove("is-closing");
    previousFocus = document.activeElement;
    overlay.hidden = false;
    document.documentElement.classList.add("site-search-open");
    render(input.value);
    input.focus();
  };
  const close = () => {
    if (overlay.hidden || overlay.classList.contains("is-closing")) return;
    const finishClose = () => {
      overlay.hidden = true;
      overlay.classList.remove("is-closing");
      searchCloseTimer = 0;
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    };
    document.documentElement.classList.remove("site-search-open");
    if (prefersReducedMotionForSearch()) finishClose();
    else {
      overlay.classList.add("is-closing");
      searchCloseTimer = window.setTimeout(finishClose, 155);
    }
  };
  const move = (direction) => {
    const links = Array.from(results.querySelectorAll("a"));
    if (!links.length) return;
    activeIndex = (activeIndex + direction + links.length) % links.length;
    links.forEach((link, index) => link.classList.toggle("is-active", index === activeIndex));
    links[activeIndex].focus();
  };

  trigger.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  input.addEventListener("input", () => render(input.value));
  overlay.addEventListener("click", (event) => { if (event.target === overlay) close(); });
  results.addEventListener("click", (event) => { if (event.target.closest("a")) close(); });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (overlay.hidden) open(); else input.focus();
      return;
    }
    if (overlay.hidden) return;
    if (event.key === "Escape") { event.preventDefault(); close(); }
    if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
    if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
    if (event.key === "Enter" && document.activeElement === input) {
      const first = results.querySelector("a");
      if (first) window.location.href = first.href;
    }
  });
})();

/* Search component styling is scoped so the restored site theme and layout stay unchanged. */
(() => {
  if (document.getElementById("site-search-styles")) return;
  const style = document.createElement("style");
  style.id = "site-search-styles";
  style.textContent = `
    .site-search-trigger{display:inline-flex;align-items:center;gap:7px;margin:0 10px;padding:8px 10px;border:1px solid var(--line,rgba(150,170,190,.25));border-radius:7px;background:var(--panel2,rgba(20,30,45,.8));color:var(--muted,#9aa9ba);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
    .site-search-trigger:hover,.site-search-trigger:focus-visible{border-color:var(--cyan,#55d8e8);color:var(--white,#fff);outline:none}
    .site-search-trigger>span:first-child{font-size:19px;line-height:12px;color:var(--cyan,#55d8e8)}
    .site-search-trigger kbd{font:inherit;font-size:10px;border:1px solid var(--line,rgba(150,170,190,.25));border-radius:4px;padding:2px 4px;color:var(--muted,#9aa9ba)}
    .site-search-overlay{position:fixed;inset:0;z-index:10030;display:grid;place-items:start center;padding:14vh 18px 28px;background:rgba(0,0,0,.64);backdrop-filter:blur(6px)}
    .site-search-overlay[hidden]{display:none!important}
    .site-search-dialog{width:min(620px,100%);overflow:hidden;border:1px solid var(--line,rgba(150,170,190,.3));border-radius:13px;background:var(--panel,#101827);color:var(--white,#fff);box-shadow:0 25px 90px #0009}
    .site-search-row{display:flex;align-items:center;gap:12px;padding:15px 17px;border-bottom:1px solid var(--line,rgba(150,170,190,.25));color:var(--cyan,#55d8e8);font-size:22px}
    .site-search-row input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--white,#fff);font:inherit;font-size:14px}
    .site-search-row input::placeholder{color:var(--muted,#9aa9ba)}
    .site-search-close{border:0;background:transparent;color:var(--muted,#9aa9ba);font-size:25px;cursor:pointer}
    .site-search-results{max-height:52vh;overflow:auto;padding:10px}
    .site-search-results a{display:flex;flex-direction:column;gap:4px;padding:11px 12px;border-radius:7px;color:var(--white,#fff);text-decoration:none}
    .site-search-results a:hover,.site-search-results a:focus,.site-search-results a.is-active{outline:0;background:var(--panel2,rgba(120,150,180,.12))}
    .site-search-results small{color:var(--muted,#9aa9ba);font-size:11px}
    .site-search-results p{margin:0;padding:12px;color:var(--muted,#9aa9ba);font-size:12px}
    .site-search-footer{display:flex;justify-content:flex-end;gap:15px;padding:9px 14px;border-top:1px solid var(--line,rgba(150,170,190,.2));color:var(--muted,#9aa9ba);font-size:10px}
    .site-search-open{overflow:hidden}
    @media(max-width:760px){.site-search-trigger{margin-left:auto;margin-right:8px;padding:8px}.site-search-trigger-label,.site-search-trigger kbd{display:none}.site-search-overlay{padding-top:10vh}}
    @media(prefers-reduced-motion:reduce){.site-search-overlay *{scroll-behavior:auto!important;transition:none!important}}
  `;
  document.head.appendChild(style);
})();



/* Optional interaction polish: restrained, responsive, and disabled for reduced motion. */
(() => {
  "use strict";
  if (window.__zynayushInteractionPolishV1) return;
  window.__zynayushInteractionPolishV1 = true;

  const root = document.documentElement;
  const reduceMotion = !!(window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const finePointer = !!(window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  const touchPointer = !!(window.matchMedia &&
    window.matchMedia("(hover: none), (pointer: coarse)").matches);
  const handoffKey = "zynayush-page-handoff-v1";

  /* Scoped styles keep the existing themes and page layout intact. */
  if (!document.getElementById("site-interaction-polish-styles")) {
    const style = document.createElement("style");
    style.id = "site-interaction-polish-styles";
    style.textContent = [
      ".site-sidebar{transform-origin:0 var(--site-menu-origin-y,50vh);scale:.985 .97;transition:scale .24s ease,transform .3s cubic-bezier(.2,.8,.2,1),visibility .3s}",
      ".site-sidebar.is-open{scale:1 1}",
      ".site-search-dialog{opacity:0;transform:translateY(-9px) scale(.985);transition:opacity .2s ease,transform .2s cubic-bezier(.2,.8,.2,1)}",
      ".site-search-overlay:not([hidden]) .site-search-dialog{opacity:1;transform:translateY(0) scale(1)}",
      ".site-progress-active{position:relative!important}",
      ".site-progress-indicator{position:absolute;z-index:8;top:8px;right:8px;width:11px;height:11px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:siteProgressSpin .72s linear infinite;pointer-events:none}",
      "@keyframes siteProgressSpin{to{transform:rotate(360deg)}}",
      ".project-card[data-doc-url]{position:relative}.tap-pill-guide{position:absolute;z-index:7;top:10px;right:10px;padding:5px 8px;border:1px solid var(--cyan,#49bfff);border-radius:999px;background:var(--panel,#061326);color:var(--cyan,#49bfff);font:800 9px/1 var(--body, sans-serif);letter-spacing:.08em;pointer-events:none;box-shadow:0 3px 12px rgba(0,0,0,.16)}",
      ".project-card.velocity-tilt-active:hover{transform:perspective(900px) rotateX(var(--site-tilt-x,0deg)) rotateY(var(--site-tilt-y,0deg)) translateY(-3px)!important;transform-style:preserve-3d}",
      ".site-toggle-squash{animation:siteToggleSquash .24s cubic-bezier(.2,.8,.2,1)}",
      "@keyframes siteToggleSquash{0%,100%{scale:1}42%{scale:.91 1.06}72%{scale:1.035 .97}}",
      ".site-handoff-overlay{position:fixed;inset:0;z-index:10020;display:grid;place-items:start center;padding:calc(82px + env(safe-area-inset-top)) 18px 24px;background:var(--bg,#020818);pointer-events:none;opacity:1;transition:opacity .14s ease}",
      ".site-handoff-overlay.is-exiting{opacity:0}",
      ".site-handoff-shell{width:min(1040px,100%);display:grid;gap:15px}",
      ".site-handoff-shape{border:1px solid var(--line,rgba(150,170,190,.16));border-radius:10px;background:linear-gradient(105deg,var(--panel2,#0a1d34) 25%,rgba(130,170,200,.17) 42%,var(--panel2,#0a1d34) 62%);background-size:220% 100%;animation:siteHandoffShimmer 1.15s linear infinite}",
      ".site-handoff-heading{height:18px;width:min(310px,48%)}",
      ".site-handoff-hero{height:clamp(105px,22vh,190px);width:100%;border-radius:14px}",
      ".site-handoff-copy{height:12px;width:68%;max-width:580px}",
      ".site-handoff-copy.short{width:43%;max-width:360px}",
      ".site-handoff-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}",
      ".site-handoff-card{height:clamp(92px,16vh,150px);border-radius:12px}",
      "@keyframes siteHandoffShimmer{to{background-position-x:-220%}}",
      "@media(min-width:901px) and (hover:hover) and (pointer:fine){.site-search-trigger{max-width:42px;overflow:hidden;justify-content:flex-start;transition:max-width .2s ease,gap .2s ease,padding .2s ease}.site-search-trigger .site-search-trigger-label,.site-search-trigger kbd{max-width:0;opacity:0;overflow:hidden;white-space:nowrap;transition:max-width .2s ease,opacity .16s ease}.site-search-trigger:hover,.site-search-trigger:focus-visible{max-width:155px;gap:7px;padding-left:10px;padding-right:10px}.site-search-trigger:hover .site-search-trigger-label,.site-search-trigger:focus-visible .site-search-trigger-label{max-width:76px;opacity:1}.site-search-trigger:hover kbd,.site-search-trigger:focus-visible kbd{max-width:48px;opacity:1}}",
      "@media(hover:hover) and (pointer:fine){.site-magnetic-ready{transition:translate .18s cubic-bezier(.2,.8,.2,1),transform .2s ease}}",
      "@media(hover:none),(pointer:coarse){.tap-pill-guide{display:inline-flex}.project-card.velocity-tilt-active{transform:none!important}}",
      "@media(max-width:600px){.site-handoff-overlay{padding-top:calc(70px + env(safe-area-inset-top))}.site-handoff-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.site-handoff-card{height:100px}}",
      "@media(prefers-reduced-motion:reduce){.site-sidebar{scale:1!important;transition:none!important}.site-search-dialog{opacity:1!important;transform:none!important;transition:none!important}.site-progress-indicator,.site-handoff-shape,.site-toggle-squash{animation:none!important}.site-magnetic-ready{transition:none!important}.project-card.velocity-tilt-active:hover{transform:none!important}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  /* Open the drawer from the menu button's actual vertical position. */
  const menuButton = document.querySelector("[data-sidebar-open]");
  const sidebar = document.getElementById("site-sidebar");
  if (menuButton && sidebar) {
    const setMenuOrigin = () => {
      const rect = menuButton.getBoundingClientRect();
      sidebar.style.setProperty("--site-menu-origin-y", Math.round(rect.top + rect.height / 2) + "px");
    };
    menuButton.addEventListener("pointerdown", setMenuOrigin, { passive: true });
    menuButton.addEventListener("pointerenter", setMenuOrigin, { passive: true });
    menuButton.addEventListener("focus", setMenuOrigin);
    setMenuOrigin();
  }

  /* A compact squash response for actual toggle controls, not ordinary links. */
  const toggleTimers = new WeakMap();
  document.addEventListener("click", event => {
    const toggle = event.target.closest("[data-theme-toggle],.theme-toggle,[role='switch']");
    if (!toggle) return;
    const priorTimer = toggleTimers.get(toggle);
    if (priorTimer) window.clearTimeout(priorTimer);
    toggle.classList.remove("site-toggle-squash");
    void toggle.offsetWidth;
    toggle.classList.add("site-toggle-squash");
    toggleTimers.set(toggle, window.setTimeout(() => {
      toggle.classList.remove("site-toggle-squash");
      toggleTimers.delete(toggle);
    }, 260));
  }, true);

  /* Magnetic movement is limited to prominent controls on desktop pointers. */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".pixel-btn,.discussion-button,.site-search-trigger,.nav-github,.site-header>.sidebar-open").forEach(element => {
      element.classList.add("site-magnetic-ready");
      element.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = element.getBoundingClientRect();
        const dx = ((event.clientX - rect.left) / Math.max(1, rect.width) - .5) * 5;
        const dy = ((event.clientY - rect.top) / Math.max(1, rect.height) - .5) * 4;
        element.style.translate = dx.toFixed(1) + "px " + dy.toFixed(1) + "px";
      });
      const reset = () => { element.style.translate = ""; };
      element.addEventListener("pointerleave", reset);
      element.addEventListener("blur", reset);
    });
  }

  /* Velocity-aware tilt is intentionally subtle and never runs on touch screens. */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".project-card[data-doc-url]").forEach(card => {
      let previousX = 0;
      let previousY = 0;
      let previousTime = 0;
      card.addEventListener("pointermove", event => {
        if (event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        const now = performance.now();
        const elapsed = previousTime ? Math.max(1, now - previousTime) : 16;
        const velocity = previousTime ? Math.min(1, Math.hypot(event.clientX - previousX, event.clientY - previousY) / elapsed / 2.8) : 0;
        const strength = 2.1 + velocity * 2.4;
        const horizontal = (event.clientX - rect.left) / Math.max(1, rect.width) - .5;
        const vertical = (event.clientY - rect.top) / Math.max(1, rect.height) - .5;
        card.style.setProperty("--site-tilt-x", (-vertical * strength).toFixed(2) + "deg");
        card.style.setProperty("--site-tilt-y", (horizontal * strength).toFixed(2) + "deg");
        card.classList.add("velocity-tilt-active");
        previousX = event.clientX;
        previousY = event.clientY;
        previousTime = now;
      });
      const resetTilt = () => {
        card.classList.remove("velocity-tilt-active");
        card.style.removeProperty("--site-tilt-x");
        card.style.removeProperty("--site-tilt-y");
        previousTime = 0;
      };
      card.addEventListener("pointerleave", resetTilt);
      card.addEventListener("blur", resetTilt);
    });
  }

  /* One mobile hint teaches that the project tiles are tappable without cluttering every card. */
  if (touchPointer) {
    const firstCard = document.querySelector(".project-card[data-doc-url]");
    if (firstCard && !firstCard.querySelector(".tap-pill-guide")) {
      const pill = document.createElement("span");
      pill.className = "tap-pill-guide";
      pill.setAttribute("aria-hidden", "true");
      pill.textContent = "TAP TO OPEN";
      firstCard.appendChild(pill);
    }
  }

  /* Same-origin navigation gets a brief skeleton handoff and a button progress state. */
  const addProgressState = target => {
    if (!target || target.querySelector(".site-progress-indicator")) return;
    target.classList.add("site-progress-active");
    const indicator = document.createElement("span");
    indicator.className = "site-progress-indicator";
    indicator.setAttribute("aria-hidden", "true");
    target.appendChild(indicator);
    const previousBusy = target.getAttribute("aria-busy");
    target.setAttribute("aria-busy", "true");
    window.setTimeout(() => {
      indicator.remove();
      target.classList.remove("site-progress-active");
      if (previousBusy === null) target.removeAttribute("aria-busy");
      else target.setAttribute("aria-busy", previousBusy);
    }, 2600);
  };

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    const card = !link && !event.target.closest("button") && event.target.closest(".project-card[data-doc-url]");
    if (!link && !card) return;
    if (link && (link.hasAttribute("download") || (link.target && link.target !== "_self"))) return;
    const rawHref = link ? link.getAttribute("href") : card.getAttribute("data-doc-url");
    if (!rawHref || rawHref.startsWith("#")) return;
    let destination;
    try { destination = new URL(rawHref, window.location.href); } catch (_) { return; }
    if (destination.origin !== window.location.origin || destination.protocol !== window.location.protocol) return;
    if (destination.pathname === window.location.pathname) return;
    try { sessionStorage.setItem(handoffKey, String(Date.now())); } catch (_) {}
    const progressTarget = link || card;
    if (progressTarget.matches(".pixel-btn,.discussion-button,.nav-github,.sidebar-link,.site-search-results a,.project-card[data-doc-url]")) {
      addProgressState(progressTarget);
    }
  }, true);

  /* Only show the skeleton after an in-site navigation, never on a direct visit. */
  try {
    const handoffAt = Number(sessionStorage.getItem(handoffKey));
    sessionStorage.removeItem(handoffKey);
    if (handoffAt && Date.now() - handoffAt < 12000 && document.body) {
      const overlay = document.createElement("div");
      overlay.className = "site-handoff-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML = '<div class="site-handoff-shell"><div class="site-handoff-shape site-handoff-heading"></div><div class="site-handoff-shape site-handoff-hero"></div><div class="site-handoff-shape site-handoff-copy"></div><div class="site-handoff-shape site-handoff-copy short"></div><div class="site-handoff-grid"><div class="site-handoff-shape site-handoff-card"></div><div class="site-handoff-shape site-handoff-card"></div><div class="site-handoff-shape site-handoff-card"></div></div></div>';
      document.body.appendChild(overlay);
      const visibleFor = reduceMotion ? 90 : 260;
      window.setTimeout(() => {
        overlay.classList.add("is-exiting");
        window.setTimeout(() => overlay.remove(), reduceMotion ? 0 : 150);
      }, visibleFor);
    }
  } catch (_) {}
})();


/* Interaction safeguards: pointer-only press feedback and trigger-origin-aware panels. */
(() => {
  "use strict";
  const reduceMotion = () => !!(window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Pointer presses only: keyboard activation/focus never receives a press animation. */
  let pressedControl = null;
  const pressableSelector = "button,.pixel-btn,.doc-actions a,.discussion-button,.disclaimer-accept,.discord-join,.translate-page-button,[role='button']";
  const clearPressed = () => {
    if (pressedControl) pressedControl.classList.remove("ds-pointer-pressed");
    pressedControl = null;
  };
  document.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.isPrimary === false) return;
    const control = event.target.closest(pressableSelector);
    if (!control || control.matches(":disabled,[aria-disabled='true']")) return;
    clearPressed();
    pressedControl = control;
    control.classList.add("ds-pointer-pressed");
  }, true);
  document.addEventListener("pointerup", clearPressed, true);
  document.addEventListener("pointercancel", clearPressed, true);
  window.addEventListener("blur", clearPressed);

  /* Work out a popover's transform origin from the invoking control, not the viewport center. */
  const clampPercent = value => Math.max(0, Math.min(100, value));
  const setPopoverOrigin = trigger => {
    if (!trigger) return;
    let target = null;
    /* Resolve visible content first: aria-controls often points at the full-screen overlay. */
    if (trigger.matches(".site-search-trigger")) target = document.querySelector("#site-search-overlay .site-search-dialog");
    else if (trigger.matches("[data-bug-report]")) target = document.querySelector("#bug-report-panel .bug-report-panel");
    else if (trigger.matches("[data-sidebar-open]")) target = document.getElementById("site-sidebar");
    const targetId = trigger.getAttribute("popovertarget") || trigger.getAttribute("aria-controls") || trigger.getAttribute("data-popover-target");
    if (!target && targetId) target = document.getElementById(targetId.replace(/^#/, ""));
    if (target && target.id === "site-search-overlay") target = target.querySelector(".site-search-dialog") || target;
    if (target && target.id === "bug-report-panel") target = target.querySelector(".bug-report-panel") || target;
    if (!target) return;
    const anchor = trigger.getBoundingClientRect();
    const panel = target.getBoundingClientRect();
    let x, y;
    if (panel.width > 0 && panel.height > 0) {
      x = clampPercent(((anchor.left + anchor.width / 2 - panel.left) / panel.width) * 100);
      y = clampPercent(((anchor.top + anchor.height / 2 - panel.top) / panel.height) * 100);
    } else {
      x = clampPercent(((anchor.left + anchor.width / 2) / Math.max(1, window.innerWidth)) * 100);
      y = 0;
    }
    target.style.setProperty("--ds-popover-origin", x.toFixed(1) + "% " + y.toFixed(1) + "%");
  };
  document.addEventListener("pointerdown", event => {
    const trigger = event.target.closest(
      "[popovertarget],[aria-haspopup],[data-popover-trigger],[data-bug-report],.site-search-trigger,[data-sidebar-open]"
    );
    if (trigger) setPopoverOrigin(trigger);
  }, true);

  /* Keep the drawer's transform origin aligned with the actual menu button. */
  const menuButton = document.querySelector("[data-sidebar-open]");
  const sidebar = document.getElementById("site-sidebar");
  if (menuButton && sidebar) {
    const setSidebarOrigin = () => {
      const rect = menuButton.getBoundingClientRect();
      sidebar.style.setProperty("--site-menu-origin-x", Math.round(rect.left + rect.width / 2) + "px");
      sidebar.style.setProperty("--site-menu-origin-y", Math.round(rect.top + rect.height / 2) + "px");
    };
    menuButton.addEventListener("pointerdown", setSidebarOrigin, {passive:true});
    menuButton.addEventListener("pointerenter", setSidebarOrigin, {passive:true});
    menuButton.addEventListener("focus", setSidebarOrigin);
    window.addEventListener("resize", setSidebarOrigin, {passive:true});
    setSidebarOrigin();
  }
})();
