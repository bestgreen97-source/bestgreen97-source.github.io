/* =========================================================
   한 잔의 기준 — 홈카페 큐레이션
   상품 데이터: assets/products.json (수정은 이 파일만 고치면 됩니다)
   오늘의 픽:   assets/today-deal.json
   ========================================================= */

(function () {
  "use strict";

  var state = { cat: "all", q: "" };
  var DATA = null;

  /* ---------- 카테고리별 라인 아이콘 ---------- */
  var GLYPHS = {
    dripper:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 16h40L34 42v10h-4V42z"/><path d="M16 27h32" stroke-dasharray="3 5" opacity=".6"/>' +
      '<path d="M23 57h18"/><path d="M12 16h40"/></svg>',
    grinder:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M25 15h14l2 9H23z"/><path d="M22 24h20v23a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5z"/>' +
      '<path d="M22 32h20"/><path d="M32 15v-3a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2"/></svg>',
    kettle:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M18 25h22v14a10 10 0 0 1-10 10h-2a10 10 0 0 1-10-10z"/><path d="M40 29l12-8"/>' +
      '<path d="M14 30c-5 3-5 10 0 13"/><path d="M20 25h4"/><path d="M18 25c0-3 2-5 5-5h6c3 0 5 2 5 5"/></svg>',
    filter:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M32 15l14 27H18z"/><path d="M22 37h20" stroke-dasharray="3 4" opacity=".6"/>' +
      '<path d="M15 49h34"/></svg>',
    bean:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cx="32" cy="32" rx="11" ry="17" transform="rotate(-24 32 32)"/>' +
      '<path d="M25 22c4.5 6.5 4.5 13 0 20"/></svg>'
  };

  /* ---------- 도우미 ---------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function norm(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/\s+/g, "");
  }

  function kstToday() {
    var now = new Date();
    var kst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
    var m = String(kst.getMonth() + 1).padStart(2, "0");
    var d = String(kst.getDate()).padStart(2, "0");
    return kst.getFullYear() + "-" + m + "-" + d;
  }

  function dateLabel(iso) {
    var parts = String(iso || "").split("-");
    if (parts.length < 3) return "";
    return Number(parts[1]) + "월 " + Number(parts[2]) + "일";
  }

  function glyph(cat) {
    return GLYPHS[cat] || GLYPHS.bean;
  }

  /* ---------- 실제 제품 사진 ---------- */
  // 사진이 없거나 로드에 실패하면 카테고리 라인 아이콘으로 대체합니다.
  function photoHtml(p, cls) {
    if (!p.image) return "";
    return (
      '<img class="' +
      cls +
      '" src="' +
      esc(p.image) +
      '" alt="' +
      esc(p.name) +
      '" width="600" height="600" decoding="async"' +
      ' onerror="this.style.display=&#39;none&#39;;var f=this.parentNode.querySelector(&#39;.glyph-fallback&#39;);if(f)f.style.display=&#39;block&#39;;" />'
    );
  }

  function glyphFallback(p) {
    return (
      '<div class="glyph glyph-fallback"' +
      (p.image ? "" : ' style="display:block"') +
      ">" +
      glyph(p.category) +
      "</div>"
    );
  }

  function catLabel(id) {
    var c = DATA.categories.filter(function (x) {
      return x.id === id;
    })[0];
    return c ? c.label : id;
  }

  function isPartner(url) {
    return !!url && url.indexOf("link.coupang.com") !== -1;
  }

  /* ---------- GA4 전환 이벤트 ---------- */
  // 카드 펼침(일반 카드 summary · 오늘의 픽 버튼 · #p- 해시 진입)에서 모두 사용한다.
  function trackViewItem(prod) {
    if (!prod || typeof window.gtag !== "function") return;
    window.gtag("event", "view_item", {
      items: [{ item_id: prod.id, item_name: prod.name, item_category: prod.category }]
    });
  }

  // 가이드 페이지에서 #p- 링크로 넘어오며 저장한 유입 출처(없으면 빈 문자열)
  function guideSource() {
    try {
      return sessionStorage.getItem("guide_source") || "";
    } catch (e) {
      return "";
    }
  }

  function priceCheckedNote() {
    var updated = (DATA && DATA.siteUpdated) || "";
    return updated ? updated + " 기준 · 변동 가능" : "";
  }

  /* ---------- 필터 ---------- */
  function productMatches(p) {
    if (state.cat !== "all" && p.category !== state.cat) return false;
    if (!state.q) return true;
    var hay = norm(
      [p.name, p.nameSub, p.brand, p.summary, p.reason]
        .concat(p.tags || [])
        .concat(p.checkpoints || [])
        .join(" ")
    );
    return norm(state.q)
      .split(" ")
      .filter(Boolean)
      .every(function (token) {
        return hay.indexOf(token) !== -1;
      });
  }

  /* ---------- 렌더: 탭 ---------- */
  function renderTabs() {
    var tabs = $("#tabs");
    tabs.innerHTML = DATA.categories
      .map(function (c) {
        var n =
          c.id === "all"
            ? DATA.products.length
            : DATA.products.filter(function (p) {
                return p.category === c.id;
              }).length;
        if (n === 0) return "";
        return (
          '<button class="tab" type="button" role="tab" data-cat="' +
          esc(c.id) +
          '" aria-selected="' +
          (state.cat === c.id) +
          '">' +
          esc(c.label) +
          '<span class="n">' +
          n +
          "</span></button>"
        );
      })
      .join("");
  }

  /* ---------- 렌더: 카드 ---------- */
  var AFFILIATE_NOTE =
    "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

  // 카드 안 쿠팡 CTA 버튼(접힌 상태 상단 card_top · 펼침 내부 하단 card_detail)
  function ctaLinkHtml(p, position) {
    var sponsored = isPartner(p.coupangUrl) ? " sponsored" : "";
    return (
      '<a class="btn" data-coupang-click="' +
      esc(position) +
      '" data-product-id="' +
      esc(p.id) +
      '" data-product-name="' +
      esc(p.name) +
      '" data-category="' +
      esc(p.category) +
      '" href="' +
      esc(p.coupangUrl) +
      '" target="_blank" rel="noopener noreferrer' +
      sponsored +
      '" aria-label="' +
      esc(p.name) +
      ' 쿠팡에서 가격 확인 (새 창)">쿠팡에서 가격 확인 →</a>'
    );
  }

  function cardHtml(p) {
    var badge = p.badge
      ? '<span class="badge ' +
        (p.badge.tone === "green" ? "b-green" : p.badge.tone === "dark" ? "b-dark" : "") +
        '">' +
        esc(p.badge.label) +
        "</span>"
      : "";

    var tags = (p.tags || [])
      .map(function (t) {
        return "<li>" + esc(t) + "</li>";
      })
      .join("");

    var checks = (p.checkpoints || [])
      .map(function (c) {
        return "<li>" + esc(c) + "</li>";
      })
      .join("");

    var target = isPartner(p.coupangUrl) ? " sponsored" : "";
    var checked = priceCheckedNote();

    return (
      '<article class="card reveal" id="p-' +
      esc(p.id) +
      '" data-cat="' +
      esc(p.category) +
      '">' +
      '<div class="card-visual">' +
      badge +
      '<div class="card-photo">' +
      photoHtml(p, "photo") +
      glyphFallback(p) +
      "</div>" +
      "</div>" +
      '<div class="card-body">' +
      '<div class="card-meta"><span class="cat">' +
      esc(catLabel(p.category)) +
      "</span><span>" +
      esc(p.brand) +
      "</span></div>" +
      "<h3>" +
      esc(p.name) +
      (p.nameSub ? '<span class="name-sub">' + esc(p.nameSub) + "</span>" : "") +
      "</h3>" +
      (p.priceBand
        ? '<p class="price-band">대략 ' +
          esc(p.priceBand) +
          (checked ? ' <span class="price-checked">' + esc(checked) + "</span>" : "") +
          "</p>"
        : "") +
      '<p class="summary">' +
      esc(p.summary) +
      "</p>" +
      (tags ? '<ul class="tags">' + tags + "</ul>" : "") +
      '<div class="card-cta">' +
      ctaLinkHtml(p, "card_top") +
      "</div>" +
      (target ? '<p class="affiliate-note">' + AFFILIATE_NOTE + "</p>" : "") +
      '<details class="disclose">' +
      "<summary>선택 이유 · 구매 전 체크포인트" +
      '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
      "</summary>" +
      '<div class="disclose-inner">' +
      "<h4>선택 이유</h4><p>" +
      esc(p.reason) +
      "</p>" +
      "<h4>구매 전 체크포인트</h4><ul>" +
      checks +
      "</ul>" +
      '<div class="card-cta card-cta-detail">' +
      ctaLinkHtml(p, "card_detail") +
      "</div>" +
      (target
        ? '<p class="affiliate-note affiliate-note-detail">' + AFFILIATE_NOTE + "</p>"
        : "") +
      "</div></details>" +
      "</div></article>"
    );
  }

  function renderGrid() {
    var grid = $("#grid");
    var list = DATA.products.filter(productMatches);

    $("#resultCount").textContent = list.length;

    $("#activeChips").innerHTML =
      (state.cat !== "all"
        ? '<span class="chip">' +
          esc(catLabel(state.cat)) +
          ' <button type="button" class="chip-x" data-clear="cat" aria-label="카테고리 필터 해제">×</button></span>'
        : "") +
      (state.q
        ? '<span class="chip">‘' +
          esc(state.q) +
          '’ <button type="button" class="chip-x" data-clear="q" aria-label="검색어 지우기">×</button></span>'
        : "");

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty"><h3>해당하는 장비가 없습니다</h3>' +
        "<p>다른 카테고리를 고르거나 검색어를 짧게 바꿔 보세요.</p>" +
        '<button class="btn btn-ghost" type="button" id="resetAll">전체 보기로 돌아가기</button></div>';
      var reset = $("#resetAll");
      if (reset)
        reset.addEventListener("click", function () {
          state.cat = "all";
          state.q = "";
          $("#search").value = "";
          $("#searchBox").classList.remove("has-value");
          renderTabs();
          renderGrid();
        });
      return;
    }

    grid.innerHTML = list.map(cardHtml).join("");
  }

  /* ---------- 오늘의 픽 ---------- */
  function renderToday(deal) {
    var today = kstToday();
    var pick = null;
    var note = "";
    var headline = "";
    var fresh = !!(deal && deal.productId && deal.date === today);

    if (fresh) {
      pick =
        DATA.products.filter(function (p) {
          return p.id === deal.productId;
        })[0] || null;
      if (pick) {
        note = deal.note || pick.reason;
        headline = deal.headline || pick.summary;
      }
    }

    if (!pick) {
      // 오늘 날짜의 today-deal.json 이 없으면 featured 상품에서 날짜 기준으로 고른다.
      var pool = DATA.products.filter(function (p) {
        return p.featured;
      });
      if (!pool.length) pool = DATA.products;
      var seed = 0;
      for (var i = 0; i < today.length; i++) seed += today.charCodeAt(i);
      pick = pool[seed % pool.length];
      headline = pick.summary;
      note = pick.reason;
    }

    $("#todayLabel").textContent =
      "오늘의 픽 · " + (dateLabel(fresh ? deal.date : today) || dateLabel(today));
    $("#todayHeadline").textContent = headline;
    $("#todayProduct").innerHTML =
      "<span>" + esc(catLabel(pick.category)) + "</span>" + esc(pick.name);
    var todayChecked = priceCheckedNote();
    $("#todayPrice").textContent =
      (pick.priceBand ? "대략 " + pick.priceBand : "") +
      (todayChecked ? (pick.priceBand ? " · " : "") + todayChecked : "");
    $("#todaySummary").textContent = note;

    var cta = $("#todayCta");
    cta.href = pick.coupangUrl;
    cta.target = "_blank";
    cta.rel = "noopener noreferrer" + (isPartner(pick.coupangUrl) ? " sponsored" : "");
    cta.setAttribute("aria-label", pick.name + " 쿠팡에서 가격 확인 (새 창)");
    cta.dataset.coupangClick = "today";
    cta.dataset.productId = pick.id;
    cta.dataset.productName = pick.name;
    cta.dataset.category = pick.category;

    $("#todayPhoto").innerHTML = photoHtml(pick, "today-photo-img") + glyphFallback(pick);

    var btn = $("#todayReasonBtn");
    btn.onclick = function () {
      state.cat = "all";
      state.q = "";
      $("#search").value = "";
      $("#searchBox").classList.remove("has-value");
      renderTabs();
      renderGrid();
      var card = $("#p-" + pick.id);
      if (!card) return;
      var details = $("details", card);
      if (details) details.open = true;
      trackViewItem(pick);
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.style.outline = "2px solid rgba(192,99,42,.45)";
      card.style.outlineOffset = "4px";
      setTimeout(function () {
        card.style.outline = "none";
      }, 2200);
    };

    document.title = "한 잔의 기준 — 홈카페·커피 장비 큐레이션";
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    // 제품별 유입 검토용 GA 이벤트: 쿠팡 클릭(select_item/coupang_click), 카드 펼치기(view_item)
    document.addEventListener("click", function (e) {
      var link = e.target.closest("[data-coupang-click]");
      if (link && typeof window.gtag === "function") {
        var item = {
          item_id: link.dataset.productId || "",
          item_name: link.dataset.productName || "",
          item_category: link.dataset.category || ""
        };
        var position = link.dataset.coupangClick || "card";
        window.gtag("event", "select_item", {
          item_list_name: position,
          items: [item]
        });
        var clickPayload = {
          product_id: item.item_id,
          product_name: item.item_name,
          category: item.item_category,
          cta_position: position
        };
        var source = guideSource();
        if (source) clickPayload.guide_source = source;
        window.gtag("event", "coupang_click", clickPayload);
        return;
      }
      var summary = e.target.closest(".card details.disclose > summary");
      if (summary) {
        var card = summary.closest(".card");
        var details = summary.parentElement;
        if (card && details && !details.open) {
          var pid = (card.id || "").replace(/^p-/, "");
          var prod = (DATA.products || []).filter(function (p) { return p.id === pid; })[0];
          trackViewItem(prod);
        }
      }
    });

    $("#tabs").addEventListener("click", function (e) {
      var tab = e.target.closest(".tab");
      if (!tab) return;
      state.cat = tab.dataset.cat;
      renderTabs();
      renderGrid();
    });

    var input = $("#search");
    var box = $("#searchBox");

    input.addEventListener("input", function () {
      state.q = input.value.trim();
      // 검색은 전체 상품을 대상으로 한다. 카테고리가 걸려 있으면 전체로 돌린다.
      if (state.q && state.cat !== "all") {
        state.cat = "all";
        renderTabs();
      }
      box.classList.toggle("has-value", !!input.value);
      renderGrid();
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        input.value = "";
        state.q = "";
        box.classList.remove("has-value");
        renderGrid();
      }
    });

    $("#searchClear").addEventListener("click", function () {
      input.value = "";
      state.q = "";
      box.classList.remove("has-value");
      input.focus();
      renderGrid();
    });

    $("#activeChips").addEventListener("click", function (e) {
      var x = e.target.closest(".chip-x");
      if (!x) return;
      if (x.dataset.clear === "cat") state.cat = "all";
      if (x.dataset.clear === "q") {
        state.q = "";
        input.value = "";
        box.classList.remove("has-value");
      }
      renderTabs();
      renderGrid();
    });
  }

  /* ---------- 시작 ---------- */
  function fail(err) {
    console.error(err);
    $("#grid").innerHTML =
      '<div class="empty"><h3>상품 정보를 불러오지 못했습니다</h3>' +
      "<p>잠시 후 새로고침해 주세요. 계속 같은 화면이 나오면 상품 데이터 파일(assets/products.json)을 확인해 주세요.</p></div>";
    $("#resultCount").textContent = "0";
  }

  Promise.all([
    fetch("assets/products.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("products.json " + r.status);
      return r.json();
    }),
    fetch("assets/today-deal.json", { cache: "no-cache" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .catch(function () {
        return null;
      })
  ])
    .then(function (res) {
      DATA = res[0];
      if (!DATA || !DATA.products || !DATA.products.length) throw new Error("empty data");
      if (!DATA.categories) DATA.categories = [{ id: "all", label: "전체" }];

      $("#navCount").textContent = DATA.products.length;
      if (DATA.siteUpdated) {
        $("#updated").textContent = DATA.siteUpdated.replace(/-/g, ".");
      }

      renderTabs();
      renderGrid();
      renderToday(res[1]);
      bind();

      // 가이드 페이지 등에서 #p-상품ID 로 들어오면 렌더 뒤 해당 상품 카드로 이동하고,
      // 카드를 펼친 뒤 view_item 을 발화한다.
      function scrollToProductHash() {
        if (!location.hash || location.hash.indexOf("#p-") !== 0) return;
        var target = document.getElementById(location.hash.slice(1));
        if (!target) return;
        var pid = location.hash.slice(3);
        var details = target.querySelector("details.disclose");
        if (details && !details.open) {
          details.open = true;
          var prod = (DATA.products || []).filter(function (p) { return p.id === pid; })[0];
          trackViewItem(prod);
        }
        target.scrollIntoView({ block: "center" });
        target.style.outline = "2px solid rgba(192,99,42,.45)";
        target.style.outlineOffset = "4px";
        setTimeout(function () {
          target.style.outline = "none";
        }, 2200);
      }
      scrollToProductHash();
      window.addEventListener("hashchange", scrollToProductHash);
      window.addEventListener("pageshow", function (e) {
        if (e.persisted) scrollToProductHash();
      });
    })
    .catch(fail);
})();
