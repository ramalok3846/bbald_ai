/* 안내 페이지: /info?tab=guide|notice|event  (공유 링크: info?tab=notice#글번호) */
(() => {
  const KINDS = { guide: { label: "사용법", icon: "book" }, notice: { label: "공지사항", icon: "megaphone" }, event: { label: "이벤트", icon: "gift" } };
  const SEEN_KEY = "bbald_seen_info";
  const $ = (s) => document.querySelector(s);
  const listEl = $("#infoList");
  let cfg = null;
  let kind = "guide";
  let query = "";

  // 테마 스위치
  const THEME_KEY = "bbald_theme";
  const applyTheme = (m) => {
    const de = document.documentElement;
    if (m === "light" || m === "dark") de.setAttribute("data-theme", m); else de.removeAttribute("data-theme");
    document.querySelectorAll(".theme-sw button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  };
  let stored = "system"; try { stored = localStorage.getItem(THEME_KEY) || "system"; } catch {}
  applyTheme(stored);
  $("#themeSw").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; try { localStorage.setItem(THEME_KEY, b.dataset.mode); } catch {} applyTheme(b.dataset.mode); });

  const fill = (t) => {
    const sb = cfg?.stickerBonus || {};
    return String(t || "").replace(/\{signup\}/g, cfg?.signupPct ?? 100).replace(/\{stickerMin\}/g, sb.minPct ?? 10).replace(/\{stickerMax\}/g, sb.maxPct ?? 30);
  };
  const sig = () => (cfg?.notices || []).filter((n) => n.kind !== "guide").map((n) => `${n.id}:${(n.title || "").length}:${(n.body || "").length}`).join("|");
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, sig()); } catch {} $("#infoDot").hidden = true; };
  const updateDot = () => { let seen = ""; try { seen = localStorage.getItem(SEEN_KEY) || ""; } catch {} $("#infoDot").hidden = !sig() || sig() === seen || kind === "notice" || kind === "event"; };

  function toast(msg) {
    let t = $("#infoToast");
    if (!t) { t = document.createElement("div"); t.id = "infoToast"; t.className = "info-toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800);
  }

  function render() {
    document.querySelectorAll("#infoTabs a").forEach((a) => { const on = a.dataset.kind === kind; a.classList.toggle("active", on); a.setAttribute("aria-selected", String(on)); });
    document.title = `${KINDS[kind].label} · 빨드 AI`;
    listEl.innerHTML = "";
    if (!cfg) { listEl.innerHTML = '<p class="hint info-empty">불러오지 못했다능... 잠시 후 다시 열어달라능!</p>'; return; }
    const q = query.trim().toLowerCase();
    const items = (cfg.notices || []).filter((n) => (n.kind || "notice") === kind)
      .filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q));
    if (!items.length) { listEl.innerHTML = `<p class="hint info-empty">${q ? "검색 결과가 없다능!" : "아직 올라온 글이 없다능!"}</p>`; return; }
    items.forEach((n, i) => {
      const art = document.createElement("article");
      art.className = `info-item kind-${kind}`;
      art.id = n.id;
      art.style.animationDelay = `${Math.min(i, 8) * 40}ms`;
      const h = document.createElement("h2");
      h.innerHTML = window.bIcon(KINDS[kind].icon) + " ";
      h.appendChild(document.createTextNode(n.title));
      if (n.pinned) { const pin = document.createElement("span"); pin.className = "pin-tag"; pin.textContent = "고정"; h.appendChild(pin); }
      const p = document.createElement("p");
      p.className = "body";
      p.textContent = window.bStripEmoji(fill(n.body));
      const copy = document.createElement("button");
      copy.type = "button"; copy.className = "copy"; copy.title = "이 글 링크 복사"; copy.setAttribute("aria-label", "이 글 링크 복사");
      copy.innerHTML = window.bIcon("link");
      copy.addEventListener("click", async () => {
        const url = `${location.origin}${location.pathname}?tab=${kind}#${n.id}`;
        try { await navigator.clipboard.writeText(url); toast("링크를 복사했어요"); } catch { toast("복사에 실패했어요"); }
      });
      art.append(h, p, copy);
      listEl.appendChild(art);
    });
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash) { const t = document.getElementById(hash); if (t) { t.classList.add("hl"); setTimeout(() => t.scrollIntoView({ block: "center", behavior: "smooth" }), 80); setTimeout(() => t.classList.remove("hl"), 2600); } }
  }

  function setKind(k, push) {
    kind = KINDS[k] ? k : "guide";
    if (push) { try { history.pushState(null, "", `${location.pathname}?tab=${kind}`); } catch {} }
    render();
    if (kind !== "guide") markSeen();
  }
  document.querySelectorAll("#infoTabs a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); setKind(a.dataset.kind, true); }));
  window.addEventListener("popstate", () => setKind(new URLSearchParams(location.search).get("tab"), false));
  let to; $("#infoSearch").addEventListener("input", (e) => { clearTimeout(to); to = setTimeout(() => { query = e.target.value; render(); }, 120); });

  (async () => {
    const tab = new URLSearchParams(location.search).get("tab");
    // 글 번호(#id)만 있고 종류가 없으면 그 글이 있는 종류를 찾아서 연다
    kind = KINDS[tab] ? tab : "guide";
    try {
      const r = await fetch("api/config/public", { cache: "no-store" });
      if (r.ok) cfg = await r.json();
    } catch {}
    if (cfg?.version) $("#verBadge").textContent = cfg.version;
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!KINDS[tab] && hash && cfg) { const f = (cfg.notices || []).find((n) => n.id === hash); if (f) kind = f.kind || "notice"; }
    setKind(kind, false);
    updateDot();
  })();
})();
