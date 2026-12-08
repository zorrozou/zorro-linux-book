(() => {
  const archive = document.querySelector("[data-archive]");
  if (archive) {
    const links = Array.from(archive.querySelectorAll("[data-topic]"));
    const rows = Array.from(archive.querySelectorAll("[data-topics]"));
    const input = archive.querySelector("#archive-search");
    const field = archive.querySelector(".archive-text-filter");
    const empty = archive.querySelector(".empty-results");
    const count = archive.querySelector("[data-count]");
    let topic = "";
    field.hidden = false;

    function updateResults() {
      const words = input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      let matches = 0;
      for (const row of rows) {
        const includesTopic =
          !topic || row.dataset.topics.split("|").includes(topic);
        row.hidden = !(
          includesTopic &&
          words.every((word) => row.dataset.search.toLocaleLowerCase().includes(word))
        );
        if (!row.hidden) matches++;
      }
      for (const group of archive.querySelectorAll(".press-year")) {
        group.hidden = !group.querySelector("[data-topics]:not([hidden])");
      }
      for (const link of links) {
        if (link.dataset.topic === topic)
          link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
      empty.hidden = matches > 0;
      count.textContent = `共 ${matches} 篇`;
    }
    function setAddress(method) {
      const url = new URL(window.location.href);
      for (const [key, value] of [
        ["topic", topic],
        ["q", input.value.trim()],
      ]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history[method](null, "", url);
    }
    function restore() {
      const params = new URLSearchParams(window.location.search);
      const selected = params.get("topic") || "";
      topic = links.some((link) => link.dataset.topic === selected)
        ? selected
        : "";
      input.value = params.get("q") || "";
      updateResults();
    }
    links.forEach((link) =>
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        topic = link.dataset.topic;
        updateResults();
        setAddress("pushState");
      }),
    );
    input.addEventListener("input", () => {
      updateResults();
      setAddress("replaceState");
    });
    empty.querySelector("button").addEventListener("click", () => {
      topic = "";
      input.value = "";
      updateResults();
      setAddress("pushState");
      input.focus();
    });
    window.addEventListener("popstate", restore);
    restore();
  }

  const prose = document.querySelector(".reader-column .reader-prose");
  const toc = document.querySelector(".reader-toc");
  if (prose && toc) {
    // Imported Markdown uses different heading levels. Use the actual rendered headings so every anchor resolves.
    const headings = Array.from(prose.querySelectorAll("h2[id], h3[id], h4[id]"));
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "文章章节");
    const list = document.createElement("ol");
    for (const heading of headings) {
      const item = document.createElement("li");
      item.dataset.level = heading.tagName.toLowerCase();
      const link = document.createElement("a");
      link.textContent = heading.textContent;
      link.href = "#" + encodeURIComponent(heading.id);
      item.append(link);
      list.append(item);
    }
    nav.append(list);
    toc.querySelector("nav")?.remove();
    toc.append(nav);
    const mobile = window.matchMedia("(max-width: 760px)");
    toc.open = !mobile.matches;
    document.querySelector('.press-credits a[href="#article-contents"]')?.addEventListener("click", () => {
      toc.open = true;
    });
    mobile.addEventListener("change", (e) => {
      toc.open = !e.matches;
    });
    nav.addEventListener("click", () => {
      if (mobile.matches) toc.open = false;
    });
    if (headings.length && "IntersectionObserver" in window) {
      const entries = Array.from(list.querySelectorAll("a"));
      const observer = new IntersectionObserver(
        (changes) => {
          const current = changes.find((change) => change.isIntersecting);
          if (!current) return;
          entries.forEach((link, i) => {
            if (headings[i] === current.target)
              link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        },
        { rootMargin: "-10% 0px -67%", threshold: 0 },
      );
      headings.forEach((heading) => observer.observe(heading));
    }
  }

  const story = document.querySelector(".press-story .reader-prose");
  if (story) {
    const tables = Array.from(story.querySelectorAll("table")).filter(
      (table) => !table.closest(".highlight"),
    );
    tables.forEach((table, index) => {
      const hint = document.createElement("p");
      hint.id = `article-table-hint-${index + 1}`;
      hint.className = "press-table-hint";
      hint.textContent = "左右滚动可查看完整表格";
      hint.hidden = true;

      const scroll = document.createElement("div");
      scroll.className = "press-table-scroll";
      table.before(scroll);
      scroll.append(hint, table);
      const update = () => {
        const overflow = scroll.scrollWidth > scroll.clientWidth + 2;
        hint.hidden = !overflow;
        if (overflow) {
          scroll.tabIndex = 0;
          scroll.setAttribute("role", "region");
          scroll.setAttribute("aria-label", `文章表格 ${index + 1}`);
          scroll.setAttribute("aria-describedby", hint.id);
        } else {
          scroll.removeAttribute("tabindex");
          scroll.removeAttribute("role");
          scroll.removeAttribute("aria-label");
          scroll.removeAttribute("aria-describedby");
        }
      };
      update();
      if ("ResizeObserver" in window) {
        const resize = new ResizeObserver(update);
        resize.observe(scroll);
        resize.observe(table);
      }
    });
  }
})();
