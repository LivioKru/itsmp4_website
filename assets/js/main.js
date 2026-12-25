/* itsmp4 — Interaktionen für alle Seiten
   Navigation und Footer stehen fest im HTML (erzeugt von tools/build.mjs). */
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Basis-Pfad der Website (funktioniert auch in Unterordnern wie /projekte/)
  const base = new URL("../../", document.currentScript.src).href;

  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="curtain" aria-hidden="true"></div>
     <div class="curtain-card" aria-hidden="true"><canvas></canvas></div>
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

  document.querySelector("[data-top]")?.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

  /* ---------- Adressen ohne «.html» ---------- */
  // Alte Adressen (z.B. /kontakt.html) funktionieren weiter, in der Adresszeile steht aber die kurze Form
  if (location.protocol !== "file:" && /\.html$/.test(location.pathname)) {
    history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);
  }
  // Fehlerseite: Adresse mit Schrägstrich am Ende (z.B. /kontakt/) -> /kontakt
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
  // Roter Vorhang mit SD-Karte. Das 3D-Modell ist in 36 Winkeln gerendert (6 x 6 Bilder in einer Datei).
  // Verlassen: Karte fällt herein und dreht auf die Goldseite. Ankommen: dreht nach vorne und rutscht nach unten weg.
  const card = document.querySelector(".curtain-card");
  const canvas = card.querySelector("canvas");
  const sheet = new Image();
  const COLS = 6, FRAMES = 36, BACK = FRAMES / 2;
  const outQuint = (t) => 1 - (1 - t) ** 5;
  const inOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  const draw = (n) => {
    const w = sheet.naturalWidth / COLS, h = sheet.naturalHeight / COLS, i = Math.round(n) % FRAMES;
    if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, w, h);
    c.drawImage(sheet, (i % COLS) * w, Math.floor(i / COLS) * h, w, h, 0, 0, w, h);
  };
  let run = 0;
  const turn = (from, to, ms, ease) => {
    const id = ++run, start = performance.now();
    draw(from);
    const step = (now) => {
      if (id !== run) return;
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      draw(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  sheet.src = base + "assets/img/sd-karte-3d.webp";
  // Lädt die Karte zu langsam, geht der Vorhang ohne sie auf
  const cardReady = reduceMotion ? Promise.resolve(false) : Promise.race([sheet.decode().then(() => true, () => false), wait(700).then(() => false)]);

  (async () => {
    let inside = false;
    try { inside = !!sessionStorage.getItem("karte"); sessionStorage.removeItem("karte"); } catch {}
    if (await cardReady) {
      card.style.opacity = 1;
      const ms = inside ? 420 : 660;
      turn(inside ? BACK : 0, FRAMES, ms, inOutCubic);
      await wait(ms - 130); // Das Einstecken beginnt, während die Drehung ausläuft
      card.animate([{ transform: "none" }, { transform: "translateY(calc(50vh + 60%))" }], { duration: 380, easing: "cubic-bezier(0.55, 0, 0.8, 0.45)" })
        .finished.catch(() => {}).then(() => { if (!document.body.classList.contains("is-leaving")) card.style.opacity = 0; });
      await wait(90);
    }
    document.body.classList.add("is-ready");
  })();

  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.body.classList.remove("is-leaving");
    run++;
    card.style.opacity = 0;
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.hasAttribute("download")) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      if (document.body.classList.contains("menu-open")) menuBtn.click(); // «Work» im Menü scrollt auf derselben Seite
      return;
    }
    e.preventDefault();
    document.body.classList.remove("menu-open");
    document.body.classList.add("is-leaving");
    if (!reduceMotion && sheet.complete && sheet.naturalWidth) {
      try { sessionStorage.setItem("karte", "1"); } catch {}
      setTimeout(() => {
        card.getAnimations().forEach((x) => x.cancel());
        card.style.opacity = 1;
        card.animate([{ transform: "translateY(calc(-50vh - 60%))" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
        turn(0, BACK, 440, outQuint);
      }, 90);
    }
    setTimeout(() => (location.href = url.href), reduceMotion ? 0 : 490);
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

  /* ---------- Filme: Vorschau, Filter, Pop-up ---------- */
  const lite = reduceMotion || (navigator.connection && navigator.connection.saveData);
  const touch = matchMedia("(hover: none)").matches;
  const startPreview = (v) => {
    if (!v.src) v.src = v.dataset.src;
    return v.play();
  };

  // Vorschau beim Überfahren, auf dem Handy sobald der Film im Bild ist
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
    const open = (a) => {
      const li = a.closest("li");
      dlg.querySelector(".film-title").innerHTML = li.querySelector(".wi-title").innerHTML;
      dlg.querySelector("[data-film-meta]").textContent = a.dataset.meta;
      dlg.dataset.format = li.dataset.format;
      document.querySelectorAll("[data-grid] video").forEach((v) => v.pause());
      video.poster = a.dataset.poster;
      video.src = a.dataset.film;
      dlg.showModal();
      document.documentElement.classList.add("film-open");
      history.replaceState(null, "", a.hash);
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
      history.replaceState(null, "", location.pathname);
    });
    dlg.querySelector("[data-film-close]").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // Klick neben den Film
    list.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-film]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(a);
    });
    // Direktlink: /#orofanie
    const openFromHash = () => {
      const a = location.hash && list.querySelector(`a[href="#${CSS.escape(location.hash.slice(1))}"]`);
      if (a && !dlg.open) open(a);
    };
    openFromHash();
    addEventListener("hashchange", openFromHash);
  }
})();
