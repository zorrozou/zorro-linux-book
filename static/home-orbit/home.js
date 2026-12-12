(() => {
  const dialog = document.querySelector("#finder");
  const searchButton = document.querySelector(".search-opener");
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".find-results");
  const status = dialog.querySelector(".find-status");
  let pendingIndex;
  let index;
  let composing = false;
  function loadSearchIndex() {
    pendingIndex ??= fetch(dialog.dataset.index)
      .then((response) => {
        if (!response.ok) throw new Error("搜索索引未就绪");
        return response.json();
      })
      .then((entries) => (index = entries))
      .catch((error) => {
        pendingIndex = undefined;
        throw error;
      });
    return pendingIndex;
  }
  const navButton = document.querySelector(".mobile-nav-toggle");
  const nav = document.querySelector(".primary-nav");
  const closeNav = () => {
    nav.classList.remove("is-open");
    navButton.setAttribute("aria-expanded", "false");
    navButton.setAttribute("aria-label", "展开导航");
  };
  navButton.addEventListener("click", () => {
    if (nav.classList.contains("is-open")) return closeNav();
    nav.classList.add("is-open");
    navButton.setAttribute("aria-expanded", "true");
    navButton.setAttribute("aria-label", "收起导航");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".masthead")) closeNav();
  });
  function drawResults() {
    if (!index) return;
    const terms = input.value
      .normalize("NFKC")
      .replace(/[《》〈〉]/g, " ")
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const includesTerms = (text) => {
      const searchable = text.normalize("NFKC").toLocaleLowerCase();
      return terms.every((term) => searchable.includes(term));
    };
    const matches = terms.length
      ? index.filter((item) => includesTerms([item.t, item.k, item.x].join(" ")))
      : index.slice(0, 5);
    // Enter opens the first result. Prefer named works over mentions in other entries.
    if (terms.length) {
      const rank = (item) => includesTerms(item.t) ? 2 : includesTerms(item.k) ? 1 : 0;
      matches.sort((a, b) => rank(b) - rank(a));
    }
    status.textContent = terms.length
      ? matches.length
        ? "找到 " + matches.length + " 个结果"
        : "没有找到结果，试试「内核」「灵飞经」或「太阳系」。"
      : "从这些文章开始";
    const items = matches.map((item) => {
      const link = document.createElement("a");
      const title = document.createElement("span");
      const category = document.createElement("small");
      title.textContent = item.t;
      link.href = item.u;
      const mainMatch = includesTerms([item.t, item.k].join(" "));
      const section = terms.length && !mainMatch && item.sections?.find(({t}) =>
        terms.some((term) => t.toLocaleLowerCase().includes(term)) &&
        includesTerms(item.m + " " + t),
      );
      category.textContent = section ? item.k + " / " + section.t : item.k;
      if (section) link.hash = encodeURIComponent(section.id);
      link.append(title, category);
      return link;
    });
    results.replaceChildren(...items);
    results.scrollTop = 0;
  }
  function openSearch() {
    closeNav();
    if (!dialog.open) dialog.showModal();
    input.value = "";
    if (index) {
      drawResults();
    } else {
      status.textContent = "正在加载搜索索引…";
      loadSearchIndex()
        .then(() => { if (dialog.open) drawResults(); })
        .catch(() => {
          if (dialog.open) status.textContent = "搜索暂时不可用，重新打开可重试。";
        });
    }
    input.focus();
  }
  searchButton.addEventListener("click", openSearch);
  dialog
    .querySelector(".find-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => searchButton.focus({ preventScroll: true }));
  document.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229 || composing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openSearch();
    }
    if (e.key === "Escape") closeNav();
    if (dialog.open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      const links = Array.from(results.querySelectorAll("a"));
      if (!links.length) return;
      e.preventDefault();
      const next =
        links.indexOf(document.activeElement) +
        (e.key === "ArrowDown" ? 1 : -1);
      if (next < 0) input.focus();
      else links[Math.min(next, links.length - 1)].focus();
    }
  });
  if (!/Mac|iPhone|iPad/.test(navigator.platform))
    searchButton.querySelector("kbd").textContent = "Ctrl K";
  results.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (
      link &&
      link.origin === location.origin &&
      link.pathname === location.pathname
    ) {
      dialog.close();
    }
  });
  input.addEventListener("input", drawResults);
  input.addEventListener("compositionstart", () => { composing = true; });
  input.addEventListener("compositionend", () => { composing = false; });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229 && !composing && results.firstElementChild)
      results.firstElementChild.click();
  });

  initHome(loadSearchIndex);
  const video = document.querySelector("#orbit-film");
  if (!video) return;
  const controls = document.querySelector(".film-controls");
  const toggle = document.querySelector("#film-toggle");
  const progress = document.querySelector(".film-track");
  const elapsed = document.querySelector(".film-time");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px), (pointer: coarse)");
  const mayAutoplay = () => !mobile.matches && !motion.matches && !navigator.connection?.saveData;
  let wanted = mayAutoplay();
  let onScreen = true;
  controls.hidden = false;
  function refresh() {
    const playing = !video.paused;
    toggle.classList.toggle("playing", playing);
    const label = playing ? "暂停延时" : "播放延时";
    toggle.title = label;
    toggle.setAttribute("aria-label", label);
  }
  function loadFilm() {
    if (!video.hasAttribute("src")) {
      video.preload = "metadata";
      video.src = video.dataset.src;
    }
  }
  function sync() {
    if (wanted && onScreen && !document.hidden) {
      loadFilm();
      video.play().catch(refresh);
    } else video.pause();
  }
  video.addEventListener("playing", () => {
    video.classList.add("ready");
    refresh();
  });
  video.addEventListener("pause", refresh);
  video.addEventListener("error", () => {
    controls.hidden = true;
    video.classList.remove("ready");
  });
  let pendingSeek = null;
  function displayTime(seconds) {
    progress.value = seconds;
    progress.style.setProperty("--progress", (seconds / progress.max) * 100 + "%");
    progress.setAttribute("aria-valuetext", Math.floor(seconds) + " 秒，共 " + progress.max + " 秒");
    elapsed.textContent = "00:" + String(Math.floor(seconds)).padStart(2, "0");
  }
  function seek() {
    if (pendingSeek === null || video.readyState < 1) return;
    video.currentTime = Math.min(pendingSeek, video.duration - 0.04);
    pendingSeek = null;
  }
  progress.addEventListener("input", () => {
    pendingSeek = progress.valueAsNumber;
    displayTime(pendingSeek);
    loadFilm();
    seek();
  });
  video.addEventListener("loadedmetadata", seek);
  video.addEventListener("seeked", () => video.classList.add("ready"));
  video.addEventListener("timeupdate", () => {
    if (pendingSeek === null) displayTime(video.currentTime);
  });
  toggle.addEventListener("click", () => {
    wanted = video.paused;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", (e) => {
    wanted = mayAutoplay();
    sync();
  });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(video);

function initHome(loadSearchIndex) {
  if (!document.querySelector("#topic-choice")) return;
  const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const menuToggle = document.querySelector(".mobile-nav-toggle");
  const sections = navLinks.map((link) => document.querySelector(link.hash));
  navLinks.forEach((link) =>
    link.addEventListener("click", () => {
      if (menuToggle.getAttribute("aria-expanded") === "true")
        menuToggle.click();
    }),
  );
  let pending = false;
  function updateLocation() {
    pending = false;
    const boundary = Math.min(window.innerHeight * 0.34, 230);
    let current = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= boundary)
        current = i;
    });
    navLinks.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(updateLocation);
      }
    },
    { passive: true },
  );
  updateLocation();

  const input = document.querySelector("#topic-choice");
  const list = document.querySelector("#featured-stories");
  const status = document.querySelector("#topic-status");
  const defaults = [...list.children].map((row) => row.cloneNode(true));
  input.closest("label").hidden = false;
  input.addEventListener("change", async () => {
    if (!input.value) {
      list.replaceChildren(...defaults.map((row) => row.cloneNode(true)));
      status.textContent = "显示编辑选读";
      return;
    }
    const topic = input.value;
    let entries;
    try {
      entries = await loadSearchIndex();
    } catch {
      if (input.value !== topic) return;
      input.value = "";
      list.replaceChildren(...defaults.map((row) => row.cloneNode(true)));
      status.textContent = "暂时无法筛选，请重试或打开全部文章。";
      return;
    }
    if (topic !== input.value) return;
    const matched = entries.filter((item) => item.date && item.k.split(" · ").includes(topic));
    list.replaceChildren(
      ...matched.map((item) => {
        const row = defaults[0].cloneNode(true);
        row.querySelector("a").href = item.u;
        row.querySelector(".story-meta span").textContent = item.k;
        const date = row.querySelector("time");
        date.dateTime = item.dateISO;
        date.textContent = item.date;
        row.querySelector("h4").textContent = item.t;
        return row;
      }),
    );
    status.textContent = input.value + "，共 " + matched.length + " 篇";
  });
  const card = document.querySelector(".language-print details");
  card.addEventListener("toggle", () => {
    card.querySelector(".card-reveal").firstChild.textContent = card.open
      ? "收起 "
      : "看释义 ";
  });
}
})();
