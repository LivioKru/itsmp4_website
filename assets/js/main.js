/* itsmp4 — Interaktionen für alle Seiten
   Navigation und Footer stehen fest im HTML (erzeugt von tools/build.mjs). */
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Basis-Pfad der Website (funktioniert auch in Unterordnern wie /projekte/)
  const base = new URL("../../", document.currentScript.src).href;

  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="curtain" aria-hidden="true"></div>
     <div class="curtain-card" aria-hidden="true"><img src="${base}assets/img/sd-card.webp" alt="" width="463" height="609"></div>
     <div class="grain" aria-hidden="true"></div>`
  );

  /* ---------- E-Mail mit einem Klick kopieren (Kontakt) ---------- */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const hint = btn.querySelector(".fm-hint");
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        hint.textContent = "Kopiert ✓";
      } catch {
        location.href = "mailto:" + btn.dataset.copy;
      }
      setTimeout(() => (hint.textContent = "Kopieren"), 1800);
    });
  });

  /* ---------- Adressen ohne «.html» ---------- */
  // Alte Adressen (z.B. /referenzen.html) funktionieren weiter, in der Adresszeile steht aber die kurze Form
  if (location.protocol !== "file:" && /\.html$/.test(location.pathname)) {
    history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);
  }
  // Fehlerseite: Adresse mit Schrägstrich am Ende (z.B. /referenzen/) -> /referenzen
  if (document.body.dataset.page === "404" && /.\/$/.test(location.pathname)) {
    location.replace(location.pathname.replace(/\/+$/, "") + location.search + location.hash);
  }

  /* ---------- Startseite: Hintergrundvideo sicher starten ---------- */
  // Manche Handys blockieren Autoplay beim Laden – dann stumm anstossen
  // und spätestens bei der ersten Berührung nochmals versuchen.
  const heroVideo = document.querySelector(".hero-video");
  if (heroVideo) {
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    const play = () => { if (heroVideo.paused) heroVideo.play().catch(() => {}); };
    play();
    heroVideo.addEventListener("canplay", play, { once: true });
    ["touchstart", "pointerdown", "keydown"].forEach((ev) => addEventListener(ev, play, { once: true, passive: true }));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) play(); });
  }

  /* ---------- Mobile-Menü ---------- */
  const menuBtn = document.querySelector(".menu-btn");
  menuBtn.addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.textContent = open ? "Close" : "Menu";
  });

  /* ---------- Seitenübergang ---------- */
  // Roter Vorhang mit SD-Karte: Karte dreht sich einmal, dann geht der Vorhang auf
  const SPIN = reduceMotion ? 0 : 420;
  const card = document.querySelector(".curtain-card img");
  const spin = () => {
    card.classList.remove("spin");
    void card.offsetWidth; // Animation neu starten
    card.classList.add("spin");
  };
  spin();
  setTimeout(() => document.body.classList.add("is-ready"), SPIN);
  addEventListener("pageshow", (e) => {
    if (e.persisted) document.body.classList.remove("is-leaving");
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.hasAttribute("download")) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    document.body.classList.remove("menu-open");
    document.body.classList.add("is-leaving");
    setTimeout(spin, 160);
    setTimeout(() => (location.href = url.href), reduceMotion ? 0 : 520);
  });

  /* ---------- Einblenden beim Scrollen ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  window.observeReveal = (root = document) => root.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  observeReveal();

  /* ---------- Filme: Vorschau, Startseiten-Index, Filter, Pop-up ---------- */
  const lite = reduceMotion || (navigator.connection && navigator.connection.saveData);
  const touch = matchMedia("(hover: none)").matches;
  const startPreview = (v) => {
    if (!v.src) v.src = v.dataset.src;
    return v.play();
  };

  // Startseite: Der Titel in der Bildmitte bestimmt, welcher Film dahinter läuft
  const index = document.querySelector("[data-index]");
  let wakeIndex = () => {};
  if (index) {
    const shots = [...index.querySelectorAll(".ri-shot")];
    const items = [...index.querySelectorAll(".ri-item")];
    const poster = (i) => {
      const v = shots[i] && shots[i].firstElementChild;
      if (v && !v.poster) v.poster = v.dataset.poster;
    };
    let active = -1;
    const show = (i) => {
      if (i === active) return;
      active = i;
      [i, i + 1].forEach(poster);
      shots.forEach((s, n) => {
        s.classList.toggle("on", n === i);
        items[n].classList.toggle("on", n === i);
        if (n !== i) s.firstElementChild.pause();
      });
      if (i >= 0 && !lite) startPreview(shots[i].firstElementChild).catch(() => {});
    };
    const mid = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && show(items.indexOf(en.target))),
      { rootMargin: "-50% 0px -50% 0px" }
    );
    items.forEach((li) => mid.observe(li));
    // Ausserhalb des Bereichs läuft kein Video weiter
    new IntersectionObserver(([en]) => { if (!en.isIntersecting) show(-1); }).observe(index);
    wakeIndex = () => { const i = active; active = -1; show(i); };
  }

  // Work: Vorschau beim Überfahren, auf dem Handy sobald der Film im Bild ist
  const grid = document.querySelector("[data-grid]");
  if (grid && !lite) {
    const on = (li) => startPreview(li.querySelector("video")).then(() => li.classList.add("is-playing")).catch(() => {});
    const off = (li) => { li.querySelector("video").pause(); li.classList.remove("is-playing"); };
    const tiles = grid.querySelectorAll(".work-item");
    if (touch) {
      const seen = new IntersectionObserver((es) => es.forEach((en) => (en.isIntersecting ? on : off)(en.target)), { threshold: 0.6 });
      tiles.forEach((li) => seen.observe(li));
    } else {
      tiles.forEach((li) => {
        li.addEventListener("mouseenter", () => on(li));
        li.addEventListener("mouseleave", () => off(li));
      });
    }
  }

  const filters = document.querySelector("[data-filters]");
  if (filters) {
    filters.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const all = b.dataset.cat === "Alle";
      filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      grid.classList.toggle("is-filtered", !all);
      grid.querySelectorAll(".work-item").forEach((el) => el.classList.toggle("is-hidden", !all && el.dataset.cat !== b.dataset.cat));
    });
  }

  // Pop-up mit dem ganzen Film
  const list = document.querySelector("[data-films]");
  if (list) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<dialog class="film" aria-labelledby="film-title">
        <div class="film-bar">
          <div><h2 class="film-title" id="film-title"></h2><p class="label" data-film-meta></p></div>
          <button class="film-close" data-film-close>Schliessen</button>
        </div>
        <div class="film-frame"><video controls playsinline preload="none" autofocus></video></div>
      </dialog>`
    );
    const dlg = document.querySelector("dialog.film");
    const video = dlg.querySelector("video");
    const onWork = document.body.dataset.page === "work"; // nur dort steht der Film in der Adresse
    const open = (a) => {
      const li = a.closest("li");
      dlg.querySelector(".film-title").innerHTML = li.querySelector(".wi-title").innerHTML;
      dlg.querySelector("[data-film-meta]").textContent = a.dataset.meta;
      dlg.dataset.format = li.dataset.format;
      document.querySelectorAll("[data-index] video, [data-grid] video").forEach((v) => v.pause());
      video.poster = a.dataset.poster;
      video.src = a.dataset.film;
      dlg.showModal();
      document.documentElement.classList.add("film-open");
      if (onWork) history.replaceState(null, "", a.hash);
      // Ohne vorherigen Klick (z.B. Direktlink) blockieren Browser den Ton, dann stumm starten
      video.muted = false;
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    };
    dlg.addEventListener("close", () => {
      video.pause();
      video.removeAttribute("src");
      video.load(); // Download abbrechen
      document.documentElement.classList.remove("film-open");
      if (onWork) history.replaceState(null, "", location.pathname);
      wakeIndex();
    });
    dlg.querySelector("[data-film-close]").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // Klick neben den Film
    list.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-film]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(a);
    });
    // Direktlink: /referenzen#orofanie
    const openFromHash = () => {
      const a = onWork && location.hash && list.querySelector(`a[href="#${CSS.escape(location.hash.slice(1))}"]`);
      if (a && !dlg.open) open(a);
    };
    openFromHash();
    addEventListener("hashchange", openFromHash);
  }
})();
