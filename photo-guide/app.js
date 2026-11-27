(() => {
  "use strict";

  const categories = { cafe: "喫茶店", western: "洋食", japanese: "和食" };
  const areas = { station: "駅前", market: "商店街", river: "川沿い" };
  const shops = [
    {
      id: "komorebi",
      name: "喫茶こもれび",
      dish: "フレンチトースト",
      photo: "./assets/toast.jpg",
      alt: "木のテーブルに並ぶフレンチトーストとコーヒー",
      category: "cafe",
      area: "station",
      hours: "10:00〜18:00",
      description: "じっくり卵にくぐらせた厚切りパンを、注文を受けてからきつね色に。コーヒーをひと口はさむと、また次のひと切れが待ち遠しくなります。",
      terms: "カフェ コーヒー 珈琲 甘い パン 甘いもの"
    },
    {
      id: "tomoshibi",
      name: "洋食ともしび",
      dish: "ナポリタン",
      photo: "./assets/napolitan.jpg",
      alt: "ケチャップの赤が鮮やかなナポリタン",
      category: "western",
      area: "market",
      hours: "11:00〜20:00",
      description: "太めの麺をフライパンでしっかり炒めた、商店街の洋食屋さんのひと皿。ケチャップの甘みと、少し焦げたところが好きな人に。",
      terms: "パスタ スパゲッティ スパゲティ ケチャップ 麺"
    },
    {
      id: "hinata",
      name: "おむすび日なた",
      dish: "塩おむすび定食",
      photo: "./assets/onigiri.jpg",
      alt: "塩おむすびを主役に盛り付けた定食",
      category: "japanese",
      area: "river",
      hours: "8:00〜15:00",
      description: "ふんわり結んだ塩おむすびに、お味噌汁と小さなおかずを添えて。湯気の立つごはんをゆっくり頬張りたいときの定食です。",
      terms: "おにぎり お米 ごはん ご飯 味噌汁 テイショク"
    }
  ];
  const byId = new Map(shops.map(shop => [shop.id, shop]));
  const saved = new Set();
  const storagePrefix = "gourmet-school:photo-guide:v1:saved:";
  const byElementId = id => document.getElementById(id);
  const viewNames = ["home", "search", "saved", "detail"];
  let view = "home";
  let previousList = "#search";
  let canPersist = true;
  const narrowScreen = window.matchMedia("(max-width: 799px)");
  let filtersOpen = false;

  function syncStorage() {
    try {
      for (const shop of shops) {
        if (localStorage.getItem(storagePrefix + shop.id) === "1") saved.add(shop.id);
        else saved.delete(shop.id);
      }
    } catch {
      canPersist = false;
    }
  }

  function icon(name) {
    return `<i data-lucide="${name}" aria-hidden="true"></i>`;
  }

  function drawIcons() {
    window.lucide?.createIcons();
  }

  function saveButton(shop, compact) {
    const active = saved.has(shop.id);
    const label = active ? "保存を解除" : "保存";
    const caption = compact ? "" : `<span data-save-label>${active ? "保存済み" : "行きたい店に保存"}</span>`;
    return `<button type="button" class="${compact ? "save-icon" : "button primary"}"
      data-save="${shop.id}" aria-pressed="${active}" aria-label="${shop.name}の${label}" title="${label}">
      ${icon("bookmark")}${caption}
    </button>`;
  }

  function card(shop) {
    return `<article class="shop-card" data-shop="${shop.id}">
      <a class="card-link" href="#shop=${shop.id}">
        <div class="card-image"><img src="${shop.photo}" alt="${shop.alt}" decoding="async" loading="lazy"></div>
        <p class="card-meta">${areas[shop.area]} / ${categories[shop.category]}</p>
        <h3>${shop.dish}</h3>
        <span class="card-store">${shop.name}</span>
      </a>
      ${saveButton(shop, true)}
    </article>`;
  }

  function showSaved() {
    byElementId("saved-cards").innerHTML = shops.filter(shop => saved.has(shop.id)).map(card).join("");
    byElementId("empty-saved").hidden = saved.size > 0;
    byElementId("storage-warning").hidden = canPersist;
  }

  function updateBookmarks() {
    for (const button of document.querySelectorAll("[data-save]")) {
      const shop = byId.get(button.dataset.save);
      const active = saved.has(shop.id);
      const label = active ? "保存を解除" : "保存";
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", shop.name + "の" + label);
      button.title = label;
      const caption = button.querySelector("[data-save-label]");
      if (caption) caption.textContent = active ? "保存済み" : "行きたい店に保存";
    }
  }

  function toggleSave(button) {
    const shop = byId.get(button.dataset.save);
    if (!shop) return;
    const nowSaved = !saved.has(shop.id);
    if (nowSaved) saved.add(shop.id);
    else saved.delete(shop.id);
    try {
      if (nowSaved) localStorage.setItem(storagePrefix + shop.id, "1");
      else localStorage.removeItem(storagePrefix + shop.id);
    } catch {
      canPersist = false;
    }
    const scope = byElementId("saved-view");
    const oldIndex = [...scope.querySelectorAll("[data-save]")].indexOf(button);
    updateBookmarks();
    if (view === "saved") {
      showSaved();
      drawIcons();
      const remaining = scope.querySelectorAll("[data-save]");
      const next = remaining[Math.min(oldIndex, remaining.length - 1)] || scope.querySelector("#empty-saved a");
      next.focus();
    }
    byElementId("notice").textContent = shop.name + (nowSaved ? "を保存しました。" : "の保存を解除しました。");
  }

  function searchText(value) {
    return value.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, letter =>
      String.fromCharCode(letter.charCodeAt(0) - 96)
    );
  }

  function readFilters(params) {
    const chosenCategory = params.get("category");
    const chosenArea = params.get("area");
    const category = Object.hasOwn(categories, chosenCategory) ? chosenCategory : "";
    byElementId("q").value = (params.get("q") || "").slice(0, 100);
    byElementId("area").value = Object.hasOwn(areas, chosenArea) ? chosenArea : "";
    for (const button of document.querySelectorAll("[data-category]")) {
      button.setAttribute("aria-pressed", String(button.dataset.category === category));
    }
  }

  function syncFilterPanel() {
    const toggle = byElementId("filter-toggle");
    const fields = byElementId("advanced-filters");
    const expanded = !narrowScreen.matches || filtersOpen;
    if (!narrowScreen.matches && document.activeElement === toggle) byElementId("q").focus();
    toggle.hidden = !narrowScreen.matches;
    toggle.setAttribute("aria-expanded", String(expanded));
    if (!expanded && fields.contains(document.activeElement)) toggle.focus();
    fields.hidden = !expanded;
  }

  function showSearch(updateAddress) {
    const query = byElementId("q").value.trim();
    const category = document.querySelector("[data-category][aria-pressed=true]").dataset.category;
    const area = byElementId("area").value;
    const activeFilters = Number(Boolean(category)) + Number(Boolean(area));
    const count = byElementId("filter-count");
    count.textContent = String(activeFilters);
    count.hidden = activeFilters === 0;
    byElementId("filter-toggle").setAttribute("aria-label", activeFilters ? "絞り込み、選択中の条件" + activeFilters + "件" : "絞り込み");
    const words = searchText(query).split(/\s+/u).filter(Boolean);
    const results = shops.filter(shop => {
      if (category && category !== shop.category) return false;
      if (area && area !== shop.area) return false;
      const text = searchText([shop.name, shop.dish, categories[shop.category], areas[shop.area], shop.terms].join(" "));
      return words.every(word => text.includes(word));
    });
    byElementId("reset-filters").hidden = !(query || category || area);
    byElementId("search-count").textContent = results.length + "件";
    byElementId("search-cards").innerHTML = results.map(card).join("");
    byElementId("no-results").hidden = results.length > 0;
    if (updateAddress) {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (category) params.set("category", category);
      if (area) params.set("area", area);
      previousList = "#search" + (params.size ? "?" + params.toString() : "");
      history.replaceState(null, "", previousList);
    }
    drawIcons();
  }

  function clearFilters() {
    readFilters(new URLSearchParams());
    showSearch(true);
    byElementId("q").focus();
  }

  function showDetail(shop) {
    const detail = byElementId("detail-view");
    if (!shop) {
      detail.innerHTML = `<div class="empty-state"><h1>お店が見つかりません</h1>
        <a href="#search" class="button secondary">お店を探す${icon("arrow-right")}</a></div>`;
      return;
    }
    detail.innerHTML = `<a class="back-link" id="detail-back" href="#search">${icon("arrow-left")}<span></span></a>
      <article class="detail-layout" data-shop="${shop.id}">
        <figure class="detail-image"><img src="${shop.photo}" alt="${shop.alt}" fetchpriority="high"></figure>
        <div class="detail-copy">
          <p class="section-kicker">${areas[shop.area]} / ${categories[shop.category]}</p>
          <h1>${shop.name}</h1>
          <p class="detail-dish"><span>人気メニュー</span><strong>${shop.dish}</strong></p>
          <p class="detail-description">${shop.description}</p>
          ${saveButton(shop, false)}
          <dl class="shop-facts">
            <div><dt>営業時間</dt><dd>${shop.hours}</dd></div>
            <div><dt>エリア</dt><dd>${areas[shop.area]}</dd></div>
          </dl>
        </div>
      </article>`;
    const back = byElementId("detail-back");
    back.setAttribute("href", previousList);
    const labels = { "#saved": "保存したお店に戻る", "#home": "ホームに戻る" };
    back.querySelector("span").textContent = labels[previousList] || "お店の一覧に戻る";
  }

  function route(moveFocus) {
    const hash = location.hash;
    const [section, query] = hash.split("?", 2);
    const shop = section.startsWith("#shop=") ? byId.get(section.slice(6)) : undefined;
    if (section.startsWith("#shop=")) view = "detail";
    else if (section === "#search") view = "search";
    else if (section === "#saved") view = "saved";
    else view = "home";

    for (const name of viewNames) byElementId(name + "-view").hidden = name !== view;
    const current = view === "detail" ? previousList.slice(1).split("?")[0] : view;
    for (const link of document.querySelectorAll("[data-nav]")) {
      if (link.dataset.nav === current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (view !== "detail") previousList = view === "search" ? hash : "#" + view;
    if (view === "search") {
      filtersOpen = false;
      syncFilterPanel();
      readFilters(new URLSearchParams(query));
      showSearch(false);
    } else if (view === "saved") {
      showSaved();
    } else if (view === "detail") {
      showDetail(shop);
    }
    const heading = byElementId(view + "-view").querySelector("h1");
    document.title = heading.textContent + "｜グルメ学校 デモ";
    drawIcons();
    if (moveFocus) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  syncStorage();
  byElementId("home-cards").innerHTML = shops.map(card).join("");
  route(false);
  window.addEventListener("hashchange", () => route(true));
  window.addEventListener("storage", event => {
    if (event.key !== null && !event.key.startsWith(storagePrefix)) return;
    syncStorage();
    updateBookmarks();
    if (view === "saved") { showSaved(); drawIcons(); }
  });
  document.querySelector(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    byElementId("main").focus();
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-save")) toggleSave(button);
    if (button.hasAttribute("data-category")) {
      for (const option of document.querySelectorAll("[data-category]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      showSearch(true);
    }
  });
  byElementId("q").addEventListener("input", () => showSearch(true));
  byElementId("filter-toggle").addEventListener("click", () => {
    filtersOpen = !filtersOpen;
    syncFilterPanel();
  });
  byElementId("advanced-filters").addEventListener("keydown", event => {
    if (narrowScreen.matches && event.key === "Escape") {
      filtersOpen = false;
      syncFilterPanel();
    }
  });
  narrowScreen.addEventListener("change", () => {
    filtersOpen = false;
    syncFilterPanel();
  });
  byElementId("area").addEventListener("change", () => showSearch(true));
  byElementId("reset-filters").addEventListener("click", clearFilters);
  byElementId("show-all").addEventListener("click", clearFilters);
})();
