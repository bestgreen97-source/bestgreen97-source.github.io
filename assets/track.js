/* =========================================================
   한 잔의 기준 — 가이드 3편 공용 GA4 전환 추적
   - 가이드 페이지의 쿠팡 제휴 링크 클릭: select_item + coupang_click
     (data-coupang-click = cta_position, data-product-id/name/category 사용)
   - 가이드 → 메인 상품 카드(#p-상품ID) 내부 링크(data-guide) 클릭:
     select_item 발화 + sessionStorage.guide_source 저장
     → 메인 페이지에서 쿠팡 클릭(coupang_click) 시 guide_source로 함께 전송
   주의: 쿠팡 제휴 URL에는 UTM 등 파라미터를 절대 덧붙이지 않는다.
   ========================================================= */
(function () {
  "use strict";

  function setGuideSource(value) {
    try {
      if (value) sessionStorage.setItem("guide_source", value);
      else sessionStorage.removeItem("guide_source");
    } catch (e) {
      /* 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)은 조용히 넘어간다 */
    }
  }

  document.addEventListener("click", function (e) {
    var el = e.target;
    if (!el || typeof el.closest !== "function") return;

    /* 1) 가이드 페이지 → 쿠팡 제휴 링크 */
    var coupang = el.closest('a[href*="link.coupang.com"]');
    if (coupang) {
      if (typeof window.gtag !== "function") return;
      var ctaPosition = coupang.dataset.coupangClick || "guide";
      var item = {
        item_id: coupang.dataset.productId || "",
        item_name:
          coupang.dataset.productName ||
          (coupang.getAttribute("aria-label") || coupang.textContent || "").replace(/\s+/g, " ").trim(),
        item_category: coupang.dataset.category || ""
      };
      window.gtag("event", "select_item", {
        item_list_name: ctaPosition,
        items: [item]
      });
      window.gtag("event", "coupang_click", {
        product_id: item.item_id,
        product_name: item.item_name,
        category: item.item_category,
        cta_position: ctaPosition
      });
      return;
    }

    /* 2) 가이드 → 메인 상품 카드(#p-상품ID) 내부 링크 */
    var internal = el.closest("a[data-guide]");
    if (internal) {
      var guide = internal.dataset.guide || "guide";
      var href = internal.getAttribute("href") || "";
      var hashAt = href.indexOf("#p-");
      var pidFromHref = hashAt !== -1 ? href.slice(hashAt + 3) : "";
      if (pidFromHref.indexOf("?") !== -1) pidFromHref = pidFromHref.split("?")[0];

      setGuideSource(guide);

      if (typeof window.gtag === "function") {
        var itemId = internal.dataset.productId || pidFromHref || "";
        var itemName =
          internal.dataset.productName || (internal.textContent || "").replace(/\s+/g, " ").trim();
        window.gtag("event", "select_item", {
          item_list_name: guide,
          items: [
            {
              item_id: itemId,
              item_name: itemName,
              item_category: internal.dataset.category || ""
            }
          ]
        });
      }
    }
  });
})();
