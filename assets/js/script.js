
(() => {
"use strict";

/* MAYAR KOZMETIK - ARAPÇA MAĞAZA + WHATSAPP SİPARİŞ */
const SUPABASE_URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co";
const SUPABASE_KEY = "sb_publishable_JmjCfGzzpAraLjHB0AaoHQ_xKfZI6lY";
const B2 = "https://b2-image.usameismail70.workers.dev";
const WHATSAPP_NUMBER = "905074444502";
const CART_KEY = "mayar_cart_v1";
const FAV_KEY = "mayar_favorites_v1";

let items = [];
let cart = load(CART_KEY);
let favorites = load(FAV_KEY);
let activeCategory = "all";
let activeSearch = "";
let minPriceFilter = "";
let maxPriceFilter = "";
let sortMode = "default";
let perfumeIntensities = [];
let perfumeSizes = [];
let perfumeBottles = [];
let freeShippingThreshold = null;
let perfumePrices = [];
let perfumeSizeIntensities = [];
let perfumeGroups = [];
let db = null;

// Optional analytics: only start after the visitor accepts the notice.
const MAYAR_ANALYTICS_URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co/functions/v1/mayar-analytics";
let mayarVisitorId = "";
let mayarActiveProduct = null;
let mayarProductStartedAt = 0;
function mayarSendAnalytics(payload) {
  if (localStorage.getItem("mayar_analytics_choice") !== "yes") return;
  mayarVisitorId = mayarVisitorId || sessionStorage.getItem("mayar_analytics_visitor") || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
  sessionStorage.setItem("mayar_analytics_visitor", mayarVisitorId);
  const data = JSON.stringify({ ...payload, visitor_id: mayarVisitorId, page_path: location.pathname, referrer: document.referrer });
  try {
    fetch(MAYAR_ANALYTICS_URL, { method: "POST", headers: { "Content-Type": "application/json", "apikey": SUPABASE_KEY }, body: data, keepalive: true }).catch(() => {});
  } catch (_) {}
}
function mayarFinishProductView() {
  if (!mayarActiveProduct) return;
  mayarSendAnalytics({ event_type: "product_view", product_id: String(mayarActiveProduct.id), product_name: mayarActiveProduct.name, duration_ms: Math.max(0, Date.now() - mayarProductStartedAt) });
  mayarActiveProduct = null;
}
function mayarStartProductView(product) {
  mayarFinishProductView();
  mayarActiveProduct = product;
  mayarProductStartedAt = Date.now();
}
function initMayarAnalytics() {
  const choiceKey = "mayar_analytics_choice";
  const choice = localStorage.getItem(choiceKey);
  const startTracking = () => {
    mayarSendAnalytics({ event_type: "visit" });
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav) {
      const sendPerformance = () => mayarSendAnalytics({
        event_type: "performance",
        load_ms: Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0)
      });
      if (nav.loadEventEnd > 0) sendPerformance();
      else window.addEventListener("load", sendPerformance, { once: true });
    }
  };
  if (choice === "yes") { startTracking(); return; }
  if (choice === "no") return;
  const showNotice = () => {
    if (document.getElementById("mayarAnalyticsNotice")) return;
    const style = document.createElement("style");
    style.textContent = "#mayarAnalyticsNotice{position:fixed;z-index:99999;bottom:18px;left:16px;right:16px;max-width:520px;margin:auto;background:#fff;border:1px solid #c6a15b;border-radius:14px;box-shadow:0 8px 30px #0002;padding:16px;direction:rtl;font-family:Tahoma,Arial,sans-serif;color:#3d2630}#mayarAnalyticsNotice p{margin:0 0 12px;font-size:13px;line-height:1.7}#mayarAnalyticsNotice .actions{display:flex;gap:8px}#mayarAnalyticsNotice button{border:0;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer}#mayarAnalyticsAccept{background:#541d32;color:#fff}#mayarAnalyticsReject{background:#eee;color:#444}";
    document.head.appendChild(style);
    const box = document.createElement("div");
    box.id = "mayarAnalyticsNotice";
    box.innerHTML = '<p>نستخدم بيانات الزيارة بشكل محدود لتحسين المتجر ومعرفة المنتجات الأكثر مشاهدة. هل توافق على مشاركة بيانات الاستخدام؟</p><div class="actions"><button id="mayarAnalyticsAccept" type="button">موافقة</button><button id="mayarAnalyticsReject" type="button">لا، شكراً</button></div>';
    document.body.appendChild(box);
    const close = value => {
      localStorage.setItem(choiceKey, value);
      box.remove();
      if (value === "yes") startTracking();
    };
    document.getElementById("mayarAnalyticsAccept").addEventListener("click", () => close("yes"));
    document.getElementById("mayarAnalyticsReject").addEventListener("click", () => close("no"));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showNotice, { once: true });
  else showNotice();
}


const $ = (s, r = document) => r.querySelector(s);
const money = n => n == null || n === ""
  ? "السعر عند الطلب"
  : Number(n).toLocaleString("ar-TN") + " ₺";

function load(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch (_) { return []; }
}

function save() {
  // Storage may be unavailable in private browsing or under strict browser privacy settings.
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  } catch (_) {}
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function imgUrl(value) {
  if (!value) return "";
  let raw = String(value).trim();
  if (!raw) return "";

  if ((raw.startsWith("{") && raw.endsWith("}")) ||
      (raw.startsWith("[") && raw.endsWith("]"))) {
    try {
      const x = JSON.parse(raw);
      raw = typeof x === "string" ? x : (x.url || x.publicUrl || x.path || x.key || "");
    } catch (_) {}
  }

  if (!raw) return "";

  if (raw.startsWith("/api/b2-image") || raw.startsWith("api/b2-image")) {
    try {
      const u = new URL(raw, location.origin);
      const key = u.searchParams.get("key");
      if (key) return B2 + "?key=" + encodeURIComponent(key);
    } catch (_) {}
    return raw.startsWith("/") ? location.origin + raw : raw;
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (u.pathname === "/api/b2-image") {
        const key = u.searchParams.get("key");
        if (key) return B2 + "?key=" + encodeURIComponent(key);
      }
    } catch (_) {}
    return raw;
  }

  if (raw.startsWith("/")) return location.origin + raw;

  if (/^(admin|whatsapp|perfume)\//i.test(raw))
    return B2 + "?key=" + encodeURIComponent(raw);

  return new URL(raw, location.href).href;
}

function getItem(id) {
  return items.find(x => x.id === id);
}

const RECENT_PRODUCTS_KEY = "mayar_recent_products_v1";

function readRecentProductIds() {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_PRODUCTS_KEY) || "[]");
    return Array.isArray(value) ? value.map(String).slice(0,8) : [];
  } catch (_) {
    return [];
  }
}

function rememberRecentProduct(id) {
  const key = String(id);
  const ids = [key, ...readRecentProductIds().filter(x => x !== key)].slice(0,8);
  try { localStorage.setItem(RECENT_PRODUCTS_KEY, JSON.stringify(ids)); } catch (_) {}
  renderRecentProducts();
}

function renderRecentProducts() {
  const grid = $(".product-grid");
  if (!grid || !items.length) return;
  let section = $("#mayarRecentProducts");
  if (!section) {
    section = document.createElement("section");
    section.id = "mayarRecentProducts";
    section.className = "mayar-recent-section";
    const anchor = $("#mayarCategories") || grid;
    anchor.parentElement.insertBefore(section, anchor);
  }
  const recent = readRecentProductIds().map(getItem).filter(Boolean);
  section.hidden = recent.length === 0;
  if (!recent.length) {
    section.innerHTML = "";
    return;
  }
  section.innerHTML = '<h2>آخر المنتجات التي شاهدتها</h2><div class="mayar-recent-list">' +
    recent.map(p => '<button type="button" class="mayar-recent-card" data-do="details" data-id="' + esc(p.id) + '">' +
      '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.style.visibility=\'hidden\'">' +
      '<b>' + esc(p.name) + '</b><span>' + money(p.price) + '</span></button>').join("") +
    '</div>';
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase("tr-TR")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ıİ]/g, "i")
    .replace(/[ç]/g, "c")
    .replace(/[ğ]/g, "g")
    .replace(/[ö]/g, "o")
    .replace(/[ş]/g, "s")
    .replace(/[ü]/g, "u")
    .replace(/[\s\u00A0]+/g, " ")
    .trim();
}

function categoryLabels(value) {
  const dict = {
    "perfume":"العطور","perfumes":"العطور","parfüm":"العطور","parfum":"العطور",
    "عطور":"العطور","العطور":"العطور",
    "cosmetics":"مستحضرات التجميل","cosmetic":"مستحضرات التجميل",
    "kozmetik":"مستحضرات التجميل","مستحضرات التجميل":"مستحضرات التجميل",
    "skincare":"منتجات العناية","skin care":"منتجات العناية",
    "cilt bakımı":"منتجات العناية","bakım ürünleri":"منتجات العناية",
    "bakim urunleri":"منتجات العناية","bakım":"منتجات العناية",
    "care products":"منتجات العناية","منتجات العناية":"منتجات العناية",
    "hair care":"العناية بالشعر","haircare":"العناية بالشعر","saç bakımı":"العناية بالشعر",
    "soap":"الصابون","soaps":"الصابون","sabun":"الصابون","صابون":"الصابون","الصابون":"الصابون",
    "incense":"البخور","bukhoor":"البخور","buhur":"البخور","بخور":"البخور","البخور":"البخور",
    "accessories":"الإكسسوارات","jewellery":"الإكسسوارات","jewelry":"الإكسسوارات",
    "aksesuar":"الإكسسوارات","إكسسوارات":"الإكسسوارات",
    "gifts":"الهدايا","gift":"الهدايا","hediye":"الهدايا","هدايا":"الهدايا"
  };

  const parts = String(value || "").split(/[,،;|]+/).map(x => x.trim()).filter(Boolean);

  return [...new Set((parts.length ? parts : ["أخرى"]).map(x =>
    dict[x.toLocaleLowerCase("tr-TR")] || x
  ))];
}

function toast(message) {
  let el = $("#mayarToast");

  if (!el) {
    el = document.createElement("div");
    el.id = "mayarToast";
    el.style.cssText = "position:fixed;bottom:85px;left:50%;transform:translateX(-50%);background:#4a1729;color:white;padding:12px 18px;border-radius:10px;z-index:10002;direction:rtl;box-shadow:0 4px 20px #0002";
    document.body.append(el);
  }

  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.hidden = true, 2300);
}

function styles() {
  if ($("#mayarStyles")) return;

  const style = document.createElement("style");
  style.id = "mayarStyles";

  style.textContent = `
    /* Prevent the default blue tap flash on phones and tablets. */
    *,*::before,*::after{-webkit-tap-highlight-color:transparent}
    button,a,input,select,textarea,[role="button"]{-webkit-tap-highlight-color:transparent}
    html,body{direction:rtl;text-align:right}
    .product-minimal,.notification-toast,.header-top,.desktop-navigation-menu,
    main>.banner,main>.category,.product-container .sidebar{display:none!important}
    .product-container>.container{display:block!important;width:min(100% - 24px,1200px);margin:auto}
    .product-main{width:100%!important;min-width:0}
    .product-main>.title{direction:rtl;text-align:right;margin-bottom:18px}
    .mayar-filter-empty{margin:18px 0;padding:22px;text-align:center;color:#806b72;background:#fbf7f8;border:1px dashed #d9c7cc;border-radius:12px;direction:rtl}
    .mayar-filter-empty[hidden]{display:none!important}
    .mayar-recent-section{margin:18px 0 22px;direction:rtl}
    .mayar-recent-section[hidden]{display:none!important}
    .mayar-recent-section h2{color:#4a1729;font-size:19px;margin:0 0 11px}
    .mayar-recent-list{display:flex;gap:10px;overflow-x:auto;padding:3px 2px 10px;scrollbar-width:thin}
    .mayar-recent-card{flex:0 0 145px;min-width:145px;background:#fff;border:1px solid #eee4df;border-radius:12px;padding:9px;cursor:pointer;transition:transform .18s,border-color .18s}
    .mayar-recent-card:hover{transform:translateY(-2px);border-color:#c49a53}
    .mayar-recent-card img{width:100%;height:105px;object-fit:contain;background:#faf7f4;border-radius:8px}
    .mayar-recent-card b{display:block;color:#4a1729;font-size:12px;line-height:1.5;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .mayar-recent-card span{display:block;color:#8a6a42;font-size:12px;margin-top:3px}
    .mayar-category-section{margin:18px 0 22px;direction:rtl}
    .mayar-category-section h2{color:#4a1729;font-size:20px;margin:0 0 12px}
    .mayar-categories{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:10px;padding:5px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
    .mayar-categories::-webkit-scrollbar{display:none}
    .mayar-category{flex:0 0 auto!important;min-width:max-content;border:2px solid #d2ae35;border-radius:28px;padding:10px 18px;background:linear-gradient(135deg,#5a1d35 0%,#401326 100%);color:#f4dca2;font:inherit;font-weight:800;white-space:nowrap;cursor:pointer}
    .mayar-category.active,.mayar-category:hover{background:#ead9bd;color:#4a1729;border-color:#b58b42}
    .mayar-category-icon{display:inline-block;margin-inline-start:6px;font-size:15px}
    .mayar-category small{display:none}
    .mayar-category-name{font-size:13px}
    .mayar-filter-toolbar{margin:0 0 10px;padding:8px 10px;background:#fffaf5;border:1px solid #eadbc5;border-radius:10px;direction:rtl}
    .mayar-filter-heading{font-size:12px;font-weight:800;color:#4a1729;margin-bottom:5px}
    .mayar-filter-search{width:100%;margin:0 0 9px}
    .mayar-filter-search .header-search-container{display:block!important;position:relative;width:100%;max-width:none;margin:0}
    .mayar-filter-search .search-field{display:block;width:100%;height:42px;box-sizing:border-box;border:1px solid #ddcbb0;border-radius:9px;background:#fff;padding:8px 44px 8px 12px;color:#4a1729;font:inherit;font-size:14px}
    .mayar-filter-search .search-btn{top:50%;right:3px;transform:translateY(-50%);width:36px;height:36px;border:0;border-radius:7px;background:#f4eadb;color:#4a1729}
    .mayar-filter-fields{display:grid;grid-template-columns:minmax(130px,1.5fr) repeat(2,minmax(80px,1fr)) auto;gap:6px;align-items:end}
    .mayar-filter-fields label{display:flex;flex-direction:column;gap:2px;min-width:0;color:#755b60;font-size:10px;font-weight:700}
    .mayar-filter-fields input,.mayar-filter-fields select{width:100%;min-width:0;height:32px;padding:4px 7px;border:1px solid #ddcbb0;border-radius:7px;background:#fff;color:#4a1729;font:inherit;font-size:11px}
    #mayarClearFilters{height:32px;padding:4px 9px;border:1px solid #b58b42;border-radius:7px;background:#f4eadb;color:#4a1729;font:inherit;font-size:10px;font-weight:800;white-space:nowrap;cursor:pointer}
    .mayar-search-group-title{grid-column:1/-1;padding:9px 11px;margin-top:5px;border-right:3px solid #b58b42;background:#fff8ed;color:#4a1729;border-radius:7px;font-size:13px;font-weight:800;direction:rtl;text-align:right}
    .product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;direction:rtl}
    .product-grid>*{min-width:0}
    .product-grid .showcase{min-width:0;direction:rtl;text-align:right}
    .product-grid .showcase-banner{overflow:hidden;cursor:pointer;position:relative}
    .product-grid .showcase-banner .product-img.hover{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .25s ease;background:#fff}
    .product-grid .showcase-banner:hover .product-img.hover{opacity:1}
    .product-grid .showcase-banner .product-img.default{display:block!important;opacity:1!important;visibility:visible;width:100%;height:230px;object-fit:contain;background:#fff}
    .product-grid .showcase-banner .product-img.hover{display:block!important;opacity:0!important;visibility:visible!important;pointer-events:none}
    .product-grid .showcase{content-visibility:auto;contain-intrinsic-size:1px 390px}
    @media(hover:hover) and (pointer:fine){.product-grid .showcase-banner:hover .product-img.hover{opacity:1!important}}
    .product-grid .showcase-content{padding:12px;direction:rtl;text-align:right}
    /* Kartlarda kategori yazısını gizle; ürün adını altın renkle öne çıkar */
    .product-grid .showcase-category{display:none!important}
    .product-grid .showcase-title{overflow-wrap:anywhere;line-height:1.6;color:#b58b42!important;font-weight:800!important}
    .mayar-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:12px;direction:rtl}
    .mayar-actions button{width:100%;min-width:0;min-height:39px;border:0;border-radius:9px;padding:8px 5px;cursor:pointer;font:inherit;font-size:12px;font-weight:700;white-space:nowrap}
    .mayar-add{background:#4a1729;color:#fff}
    .mayar-fav{display:grid;place-items:center;padding:0!important;background:#f4e9ec;color:#7d243e;font-size:0!important;border:1px solid #eedde2!important}
    .mayar-fav::before{content:"♡";font-size:22px;line-height:1}
    .mayar-fav.active{background:#7d243e;color:#fff}
    .mayar-fav.active::before{content:"♥"}
    .mayar-view,.mayar-copy-link{background:#f7f3ee;color:#4a1729;border:1px solid #eee4d9!important;font-size:11px!important;min-height:35px!important;padding:7px 4px!important}
    #mayarLayer{display:none;position:fixed;inset:0;background:#171017aa;z-index:10000;padding:15px;overflow:auto;align-items:center;justify-content:center;direction:rtl}
    #mayarLayer.open{display:flex}
    .mayar-box{background:#fff;color:#211b20;border-radius:16px;padding:22px;width:min(760px,100%);max-height:92vh;overflow:auto;position:relative;direction:rtl;text-align:right}
    .mayar-x{float:left;border:0;border-radius:50%;width:35px;height:35px;font-size:22px;cursor:pointer;background:#f5eeee}
    .mayar-close-bottom{display:block;width:100%;min-height:42px;margin-top:12px;border:1px solid #d9bd83;border-radius:9px;background:#fffaf3;color:#4a1729;font:inherit;font-weight:800;cursor:pointer}
    .mayar-detail{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center;direction:rtl}
    .mayar-detail img{width:100%;height:300px;object-fit:contain;background:#faf8f6}
    .mayar-detail h2{font-size:24px;line-height:1.5}
    .mayar-price{font-size:22px;font-weight:bold;color:#8a622d;margin:14px 0}\n    .mayar-option-label{display:block;font-weight:800;color:#4a1729;margin:12px 0 6px}\n    .mayar-option{display:block;width:100%;padding:12px;border:1px solid #dfd2d7;border-radius:9px;background:#fff;color:#282126;font:inherit;direction:rtl}
    .mayar-bottle-wrap{margin-top:14px}
    .mayar-bottle-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:9px;margin-top:8px}
    .mayar-bottle-option{display:flex;min-width:0;flex-direction:column;align-items:center;gap:6px;padding:9px 6px;border:1px solid #e8dfe0;border-radius:10px;background:#fff;color:#4a1729;cursor:pointer;font:inherit;text-align:center}
    .mayar-bottle-option.active{border:2px solid #b58b42;background:#fff9ef;box-shadow:0 0 0 2px #b58b4220}
    .mayar-bottle-option img{width:100%;height:76px;object-fit:contain}
    .mayar-bottle-placeholder{height:76px;display:grid;place-items:center;font-size:34px;color:#b58b42}
    .mayar-bottle-name{font-weight:800;font-size:12px;line-height:1.4}
    .mayar-bottle-option small{font-size:11px;color:#8a622d}\n    .mayar-add:disabled{opacity:.45;cursor:not-allowed}
    .mayar-copy-link{border:1px solid #d9bd83;border-radius:9px;padding:10px 12px;background:#fffaf3;color:#4a1729;font:inherit;font-weight:700;cursor:pointer}
    .mayar-copy-link:hover{background:#f2e6d3}
    .mayar-row{display:grid;grid-template-columns:65px minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #eee;direction:rtl}
    .mayar-row img{width:65px;height:65px;object-fit:contain}
    .mayar-row-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:8px}
    .mayar-row-price{font-weight:700;color:#4a1729;white-space:nowrap}
    .mayar-qty-controls{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:9px;direction:ltr;white-space:nowrap}
    .mayar-row .mayar-qty-controls button{width:34px;height:34px;padding:0;border:1px solid #d9bd83;border-radius:9px;background:#fffaf3;color:#4a1729;font-size:20px;line-height:1}
    .mayar-qty-value{min-width:20px;text-align:center;font-weight:800}
    .mayar-row>button[data-do="remove"]{border:0;border-radius:7px;padding:8px 10px;cursor:pointer;background:#f3eeee;color:#4a1729}
    .mayar-total{text-align:left;font-weight:bold;font-size:20px;margin-top:18px}
    .mayar-empty{text-align:center;padding:25px;color:#817780}
    #mayarOrderBar{position:fixed;z-index:9998;bottom:12px;right:50%;transform:translateX(50%);width:min(calc(100% - 32px),560px);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 12px;direction:rtl;background:rgba(255,252,247,.97);color:#4a1729;border:1px solid rgba(181,139,66,.55);border-radius:13px;box-shadow:0 3px 12px rgba(74,23,41,.09)}
    #mayarShippingProgress{grid-column:1/-1;width:100%;font-size:11px;color:#755b60;line-height:1.4}
    #mayarShippingProgress{position:absolute;left:0;right:0;bottom:calc(100% + 7px);box-sizing:border-box;width:100%;padding:9px 13px;background:rgba(255,252,247,.98);border:1px solid rgba(181,139,66,.5);border-radius:11px;box-shadow:0 3px 12px rgba(74,23,41,.08);text-align:center;overflow-wrap:normal;white-space:normal}
    #mayarShippingProgress[hidden]{display:none!important}
    #mayarShippingProgress .track{height:5px;margin-top:5px;border-radius:99px;background:#eadfdc;overflow:hidden}
    #mayarShippingProgress .fill{height:100%;width:0;background:linear-gradient(90deg,#b58b42,#d8b96f);border-radius:99px;transition:width .25s}
    #mayarOrderBar{flex-wrap:wrap}
    #mayarOrderBar .total{font-size:14px;font-weight:700;white-space:nowrap;color:#4a1729}
    #mayarOrderBar .total b{color:#98733a;font-size:16px;margin-inline:3px}
    #mayarOrderButton{border:0;border-radius:8px;padding:9px 13px;background:#5a1d35;color:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;box-shadow:none}
    #mayarOrderButton:disabled{opacity:.55;cursor:not-allowed}
    body{padding-bottom:100px!important}
    @media(max-width:768px){
      .mobile-bottom-navigation{display:none!important}
      #mayarOrderBar{bottom:12px!important;width:calc(100% - 20px)!important;gap:7px!important;padding:8px 9px!important;border-radius:13px!important;flex-wrap:nowrap!important}
      #mayarOrderBar .total{font-size:11px!important}
      #mayarOrderBar .total b{font-size:14px!important}
      #mayarOrderButton{padding:9px 10px!important;font-size:11px!important}
      .mayar-bar-action{width:37px;height:37px;flex:0 0 37px}
      body{padding-bottom:100px!important}
      .product-grid{padding-bottom:75px!important}
      #mayarFeatured{padding-bottom:70px!important}
    }
    .mayar-bar-action{position:relative;display:grid;place-items:center;border:1px solid #e5d4b5;border-radius:10px;background:#fff8ee;color:#4a1729;font-size:19px;cursor:pointer}
    .mayar-bar-action .count{position:absolute;top:-6px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#9b7430;color:#fff;font-size:10px;line-height:16px;text-align:center;font-weight:800}
    .mayar-bar-action:active{transform:scale(.95)}
    @media(max-width:420px){#mayarOrderBar{width:calc(100% - 14px)!important;padding:7px!important;gap:5px!important}#mayarOrderButton{padding:8px 8px!important;font-size:10px!important}.mayar-bar-action{width:34px;height:34px;flex-basis:34px;font-size:17px}}
    @media(max-width:420px){#mayarOrderBar{bottom:12px!important;width:calc(100% - 28px);padding:7px 10px;gap:8px;border-radius:11px}#mayarOrderBar .total{font-size:12px}#mayarOrderBar .total b{font-size:15px}#mayarOrderButton{padding:8px 10px;font-size:12px;border-radius:7px}}
    @media(max-width:1000px){.product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:600px){.mayar-filter-toolbar{padding:7px;margin-bottom:8px}.mayar-filter-heading{display:none}.mayar-filter-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.mayar-filter-sort{grid-column:1/-1}}
    @media(max-width:768px){.product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.product-grid .showcase-banner .product-img.default{height:190px}.product-grid .showcase-content{padding:10px}.product-grid .showcase-title{font-size:13px}}
    @media(max-width:600px){.mayar-detail{grid-template-columns:1fr}.mayar-detail img{height:220px}.mayar-box{padding:16px}.mayar-row{grid-template-columns:55px 1fr}.mayar-row>:last-child{grid-column:2}}
    @media(max-width:420px){.product-grid{gap:9px}.product-grid .showcase-banner .product-img.default{height:145px}.product-grid .showcase-content{padding:8px}#mayarOrderBar{padding-inline:10px}#mayarOrderButton{padding:11px 10px;font-size:13px}#mayarOrderBar .total{font-size:12px}}
    #mayarBackToTop{position:fixed!important;right:18px!important;bottom:112px!important;z-index:10001!important;width:42px;height:42px;display:grid!important;place-items:center;border:1px solid #d9bd83;border-radius:50%;background:linear-gradient(145deg,#68263b,#3d1223);color:#f4d89d;box-shadow:0 5px 16px rgba(61,18,35,.28),inset 0 1px 0 rgba(255,255,255,.16);font-size:22px;font-weight:700;line-height:1;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s,box-shadow .2s}
    #mayarBackToTop[hidden]{display:none!important}
    #mayarBackToTop.visible{opacity:1!important;visibility:visible!important;transform:translateY(0)}
    #mayarBackToTop:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(61,18,35,.34),inset 0 1px 0 rgba(255,255,255,.2)}
    #mayarBackToTop:active{transform:translateY(0) scale(.94)}
    #mayarBackToTop:focus-visible{outline:2px solid #9b7430;outline-offset:3px}
    @media(max-width:768px){#mayarBackToTop{right:12px!important;bottom:112px!important;width:40px;height:40px;font-size:20px}}


  `;

  document.head.append(style);
}

function renderCategories() {
  const grid = $(".product-grid");
  if (!grid) return;
  $("#mayarCategories")?.remove();

  const cosmeticGroups = new Map();
  items.filter(p => p.type === "cosmetic").forEach(p =>
    categoryLabels(p.category).forEach(label => cosmeticGroups.set(label, (cosmeticGroups.get(label) || 0) + 1))
  );
  const section = document.createElement("section");
  section.id = "mayarCategories";
  section.className = "mayar-category-section";
  const perfumeButtons = perfumeGroups
    .filter(group => group.active !== false)
    .map(group => `<button type="button" class="mayar-category" data-category="gender:${esc(group.id)}"><span class="mayar-category-name">${esc(group.label)}</span></button>`)
    .join("");
  const cosmeticButtons = [...cosmeticGroups.keys()].map(name =>
    `<button type="button" class="mayar-category" data-category="cosmetic:${esc(name)}"><span class="mayar-category-name">${esc(name)}</span></button>`
  ).join("");
  section.innerHTML = `
    <h2>تسوق حسب الفئة</h2>
    <div class="mayar-categories">
      <button type="button" class="mayar-category active" data-category="all"><span class="mayar-category-name">جميع المنتجات</span></button>
      ${perfumeButtons}
      ${cosmeticButtons}
    </div>`;
  grid.parentElement.insertBefore(section, grid);
  section.addEventListener("click", e => {
    const button = e.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    section.querySelectorAll(".mayar-category").forEach(x => x.classList.toggle("active", x === button));
    applyFilters();
  });
}
function applyFilters() {
  const grid = $(".product-grid");
  if (!grid) return;
  grid.querySelectorAll(".mayar-search-group-title").forEach(node => node.remove());
  const min = minPriceFilter === "" ? null : Number(minPriceFilter);
  const max = maxPriceFilter === "" ? null : Number(maxPriceFilter);
  const ordered = [...items];
  if (sortMode === "price-asc") ordered.sort((a,b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  if (sortMode === "price-desc") ordered.sort((a,b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  if (sortMode === "name") ordered.sort((a,b) => String(a.name).localeCompare(String(b.name),"ar"));
  const searchMatches = [];
  const relevanceScore = (product) => {
    const query = normalizeSearchText(activeSearch);
    if (!query) return 0;
    const name = normalizeSearchText(product.name);
    const category = normalizeSearchText([product.category, product.genderLabel].join(" "));
    const description = normalizeSearchText(product.description);
    const words = query.split(" ").filter(Boolean);
    let score = 0;
    if (name === query) score += 1200;
    else if (name.startsWith(query)) score += 950;
    else if (name.split(" ").some(word => word.startsWith(query))) score += 800;
    else if (name.includes(query)) score += 650;
    const matchedNameWords = words.filter(word => name.includes(word)).length;
    score += matchedNameWords * 140;
    if (words.length > 1 && matchedNameWords === words.length) score += 250;
    if (category.includes(query)) score += 220;
    else score += words.filter(word => category.includes(word)).length * 55;
    if (description.includes(query)) score += 120;
    else score += words.filter(word => description.includes(word)).length * 25;
    return score;
  };
  ordered.forEach(p => {
    const card = [...grid.children].find(node => node.classList?.contains("showcase") && node.dataset.productId === String(p.id));
    if (!card) return;
    const cats = p.type === "perfume" ? [p.genderLabel || "العطور"] : categoryLabels(p.category);
    const catOK = activeCategory === "all" || (activeCategory.startsWith("gender:") ? p.type === "perfume" && String(p.genderId || "") === activeCategory.slice(7) : p.type === "cosmetic" && cats.includes(activeCategory.slice(9)));
    const price = p.price == null ? null : Number(p.price);
    const minOK = min === null || (Number.isFinite(price) && price >= min);
    const maxOK = max === null || (Number.isFinite(price) && price <= max);
    card.hidden = true;
    if (!catOK || !minOK || !maxOK) return;
    if (!activeSearch) {
      searchMatches.push({card, product:p, score:0});
      return;
    }
    const score = relevanceScore(p);
    if (score > 0) searchMatches.push({card, product:p, score});
  });
  if (activeSearch && sortMode === "default") {
    searchMatches.sort((a,b) => b.score - a.score);
  }
  const visibleCards = searchMatches.map(match => match.card);
  if (activeSearch) {
    if (visibleCards.length) {
      const heading = document.createElement("div");
      heading.className = "mayar-search-group-title";
      heading.textContent = "أفضل النتائج المطابقة لبحثك";
      grid.append(heading);
    }
    grid.append(...visibleCards);
    visibleCards.forEach(card => { card.hidden = false; });
  } else {
    searchMatches.forEach(({card}) => {
      card.hidden = false;
      grid.append(card);
    });
  }
  const hasVisible = visibleCards.length > 0;
  let empty = $("#mayarFilterEmpty");
  if (!empty) {
    empty = document.createElement("p");
    empty.id = "mayarFilterEmpty";
    empty.className = "mayar-filter-empty";
    empty.textContent = "لا توجد منتجات تطابق البحث أو الفلاتر المحددة."; 
    grid.insertAdjacentElement("afterend", empty);
  }
  empty.hidden = hasVisible;
}
function renderFilterToolbar(grid) {
  $("#mayarFilterToolbar")?.remove();
  const toolbar = document.createElement("section");
  toolbar.id = "mayarFilterToolbar";
  toolbar.className = "mayar-filter-toolbar";
  toolbar.innerHTML = '<div class="mayar-filter-heading">ابحث وحدد ما يناسبك</div><div class="mayar-filter-search"></div><div class="mayar-filter-fields"><label class="mayar-filter-sort"><span>ترتيب المنتجات</span><select id="mayarSort"><option value="default">الترتيب الافتراضي</option><option value="price-asc">السعر: من الأقل للأعلى</option><option value="price-desc">السعر: من الأعلى للأقل</option><option value="name">الاسم: أ–ي</option></select></label><label><span>السعر من (₺)</span><input id="mayarMinPrice" type="number" min="0" inputmode="numeric" placeholder="الأقل"></label><label><span>السعر إلى (₺)</span><input id="mayarMaxPrice" type="number" min="0" inputmode="numeric" placeholder="الأعلى"></label><button type="button" id="mayarClearFilters">مسح الفلاتر</button></div>';
  grid.parentElement.insertBefore(toolbar, grid);
  const headerSearch = $(".header-search-container");
  const searchSlot = toolbar.querySelector(".mayar-filter-search");
  if (headerSearch && searchSlot) searchSlot.append(headerSearch);
  $("#mayarSort").value = sortMode;
  toolbar.addEventListener("input", event => {
    if (event.target.id === "mayarMinPrice") minPriceFilter = event.target.value;
    if (event.target.id === "mayarMaxPrice") maxPriceFilter = event.target.value;
    applyFilters();
  });
  toolbar.addEventListener("change", event => {
    if (event.target.id === "mayarSort") sortMode = event.target.value;
    applyFilters();
  });
  $("#mayarClearFilters").addEventListener("click", () => {
    minPriceFilter = ""; maxPriceFilter = ""; sortMode = "default"; activeCategory = "all"; activeSearch = "";
    const search = $(".search-field"); if (search) search.value = "";
    $("#mayarMinPrice").value = ""; $("#mayarMaxPrice").value = ""; $("#mayarSort").value = "default";
    $("#mayarCategories")?.querySelectorAll(".mayar-category").forEach(button => button.classList.toggle("active", button.dataset.category === "all"));
    applyFilters();
  });
}

function layer(html) {
  let el = $("#mayarLayer");

  if (!el) {
    el = document.createElement("div");
    el.id = "mayarLayer";
    el.innerHTML = `<section class="mayar-box"><button class="mayar-x" aria-label="إغلاق">×</button><div id="mayarContent"></div></section>`;
    document.body.append(el);

    el.addEventListener("click", e => {
      if (e.target === el || e.target.closest(".mayar-x")) close();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") close();
    });
  }

  $("#mayarContent").innerHTML = html;
  el.classList.add("open");
  document.body.style.overflow = "hidden";
}

function close() {
  $("#mayarLayer")?.classList.remove("open");
  document.body.style.overflow = "";
}

function updateCounts() {
  const count = cart.reduce((n, x) => n + x.qty, 0);
  const barFavCount = $("#mayarBarFavCount");
  const barCartCount = $("#mayarBarCartCount");
  if (barFavCount) barFavCount.textContent = favorites.length;
  if (barCartCount) barCartCount.textContent = count;

  document.querySelectorAll(".header-user-actions .action-btn,.mobile-bottom-navigation .action-btn").forEach(button => {
    const icon = $("ion-icon", button)?.getAttribute("name") || "";

    if (icon.includes("heart")) {
      const c = $(".count", button);
      if (c) c.textContent = favorites.length;
      button.dataset.mayarAction = "favorites";
    }

    if (icon.includes("bag")) {
      const c = $(".count", button);
      if (c) c.textContent = count;
      button.dataset.mayarAction = "cart";
    }
  });

  document.querySelectorAll(".mayar-fav[data-id]").forEach(button => {
    const on = favorites.includes(button.dataset.id);
    button.classList.toggle("active", on);
    button.textContent = on ? "♥ في المفضلة" : "♡ المفضلة";
  });

  updateOrderBar();
}

function add(id, options = {}) {
  const p = getItem(id);
  if (!p) return;
  const intensityId = options.intensityId || p.defaultIntensityId || "";
  const sizeId = options.sizeId || p.defaultSizeId || "";
  const priceRow = p.type === "perfume"
    ? perfumePrices.find(x => String(x.perfume_id) === String(p.sourceId) &&
        String(x.intensity_id) === String(intensityId) &&
        String(x.size_id) === String(sizeId))
    : null;
  let unitPrice = p.type === "perfume"
    ? (priceRow ? Number(priceRow.price) : null)
    : (Number(p.price) || 0);
  if (p.type === "perfume" && (!Number.isFinite(unitPrice) || unitPrice < 0)) {
    toast("هذا الخيار غير متوفر حالياً، اختر تركيزاً وحجماً آخر");
    return;
  }
  const matchingBottles = p.type === "perfume"
    ? perfumeBottles.filter(x => x.active !== false && String(x.size_id) === String(sizeId))
    : [];
  const bottle = matchingBottles.length
    ? matchingBottles.find(x => String(x.id) === String(options.bottleId))
    : null;
  if (p.type === "perfume" && matchingBottles.length && !bottle) {
    toast("يرجى اختيار شكل العبوة");
    return;
  }
  const bottleDiff = bottle ? (Number(bottle.price_diff) || 0) : 0;
  unitPrice += bottleDiff;
  const intensity = perfumeIntensities.find(x => String(x.id) === String(intensityId));
  const size = perfumeSizes.find(x => String(x.id) === String(sizeId));
  const key = [id, intensityId, sizeId, bottle?.id || ""].join("|");
  const found = cart.find(x => x.key === key);
  if (found) found.qty++;
  else cart.push({
    id, key, qty:1, unitPrice,
    intensityId: intensityId || null,
    intensityName: intensity?.name || "",
    sizeId: sizeId || null,
    sizeName: size?.label || size?.name || "",
    bottleId: bottle?.id || null,
    bottleName: bottle?.name || "",
    bottleImage: bottle?.image_url || "",
    bottlePriceDiff: bottleDiff
  });
  save();
  updateCounts();
  toast("تمت إضافة المنتج إلى السلة");
}
function fav(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(x => x !== id);
    toast("تمت إزالة المنتج من المفضلة");
  } else {
    favorites.push(id);
    toast("تمت إضافة المنتج إلى المفضلة");
  }

  save();
  updateCounts();
}

function productUrl(id) {
  const url = new URL(window.location.href);
  url.searchParams.set("product", id);
  url.hash = "";
  return url.toString();
}

async function copyProductLink(id) {
  const url = productUrl(id);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const field = document.createElement("textarea");
      field.value = url;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    toast("تم نسخ رابط المنتج");
  } catch (error) {
    console.error("Copy product link failed:", error);
    toast("تعذر نسخ الرابط، حاول مرة أخرى");
  }
}

function details(id) {
  const p = getItem(id);
  if (!p) return;
  mayarStartProductView({ id: p.id, name: p.name });
  rememberRecentProduct(p.id);
  const isPerfume = p.type === "perfume";
  const intensityOptions = isPerfume ? perfumeIntensities.filter(x => x.active !== false) : [];
  const sizeOptions = isPerfume ? perfumeSizes.filter(x => x.active !== false) : [];
  // A customer may only select combinations that have an actual price row
  // for this exact perfume. Global size/intensity mappings alone are not enough.
  const availablePriceRows = isPerfume ? perfumePrices.filter(x =>
    String(x.perfume_id) === String(p.sourceId) &&
    intensityOptions.some(v => String(v.id) === String(x.intensity_id)) &&
    sizeOptions.some(v => String(v.id) === String(x.size_id))
  ) : [];
  const intensityOptionsForSize = sizeId => {
    const ids = new Set(availablePriceRows.filter(x => String(x.size_id) === String(sizeId)).map(x => String(x.intensity_id)));
    return intensityOptions.filter(x => ids.has(String(x.id)));
  };
  const sizeOptionsForIntensity = intensityId => {
    const ids = new Set(availablePriceRows.filter(x => String(x.intensity_id) === String(intensityId)).map(x => String(x.size_id)));
    return sizeOptions.filter(x => ids.has(String(x.id)));
  };
  const preferredRow = availablePriceRows.find(x =>
    String(x.size_id) === String(p.defaultSizeId) && String(x.intensity_id) === String(p.defaultIntensityId)
  ) || availablePriceRows.find(x => String(x.size_id) === String(p.defaultSizeId)) || availablePriceRows[0];
  const defaultSize = String(preferredRow?.size_id || "");
  const defaultIntensity = String(preferredRow?.intensity_id || "");
  let selectedBottleId = "";
  const getBasePrice = () => perfumePrices.find(x =>
    String(x.perfume_id) === String(p.sourceId) &&
    String(x.intensity_id) === String($("#mayarIntensity")?.value) &&
    String(x.size_id) === String($("#mayarSize")?.value)
  );
  const renderBottles = () => {
    const sizeId = $("#mayarSize")?.value;
    const options = perfumeBottles.filter(x =>
      x.active !== false && String(x.size_id) === String(sizeId)
    );
    if (!options.length) {
      selectedBottleId = "";
      const wrap = $("#mayarBottleWrap");
      if (wrap) wrap.hidden = true;
      return;
    }
    if (!options.some(x => String(x.id) === String(selectedBottleId))) {
      selectedBottleId = String(options[options.length - 1].id);
    }
    const wrap = $("#mayarBottleWrap");
    if (wrap) wrap.hidden = false;
    const container = $("#mayarBottleOptions");
    if (container) container.innerHTML = options.map(x => {
      const active = String(x.id) === String(selectedBottleId);
      const diff = Number(x.price_diff) || 0;
      return `<button type="button" class="mayar-bottle-option${active ? " active" : ""}" data-do="bottle" data-bottle-id="${esc(x.id)}" aria-pressed="${active}">
        ${x.image_url ? `<img src="${esc(imgUrl(x.image_url))}" alt="${esc(x.name)}" onerror="this.style.display='none'">` : `<span class="mayar-bottle-placeholder">◇</span>`}
        <span class="mayar-bottle-name">${esc(x.name)}</span>
        <small>${diff >= 0 ? "+" + money(diff) : money(diff)}</small>
      </button>`;
    }).join("");
  };
  layer(`<div class="mayar-detail">
    <img src="${esc(imgUrl(p.image))}" alt="${esc(p.name)}" onerror="this.style.visibility='hidden'">
    <div><p>${esc(categoryLabels(p.category).join("، "))}</p><h2>${esc(p.name)}</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    ${isPerfume ? `
      <label class="mayar-option-label" for="mayarIntensity">تركيز العطر</label>
      <select id="mayarIntensity" class="mayar-option">
        ${intensityOptionsForSize(defaultSize).map(x=>`<option value="${esc(x.id)}" ${String(x.id)===defaultIntensity?"selected":""}>${esc(x.name)}</option>`).join("")}
      </select>
      <label class="mayar-option-label" for="mayarSize">حجم العبوة</label>
      <select id="mayarSize" class="mayar-option">
        ${sizeOptionsForIntensity(defaultIntensity).map(x=>`<option value="${esc(x.id)}" ${String(x.id)===defaultSize?"selected":""}>${esc(x.label||x.name)}</option>`).join("")}
      </select>
      <div id="mayarBottleWrap" class="mayar-bottle-wrap" hidden>
        <label class="mayar-option-label">اختر شكل العبوة</label>
        <div id="mayarBottleOptions" class="mayar-bottle-options"></div>
      </div>
    ` : ""}
    <div class="mayar-price" id="mayarDetailPrice">${money(isPerfume ? getBasePrice()?.price : p.price)}</div>
    <div class="mayar-actions">
      <button class="mayar-add" data-do="add" data-id="${esc(id)}">أضف إلى السلة</button>
      <button class="mayar-fav" data-do="fav" data-id="${esc(id)}">♡ المفضلة</button>
      <button class="mayar-copy-link" data-do="copy-link" data-id="${esc(id)}">نسخ رابط المنتج</button>
    </div>
    <button class="mayar-close-bottom" type="button" data-do="close">Kapat</button>
    </div></div>`);
  if (isPerfume) {
    const updatePrice = () => {
      const row = getBasePrice();
      const validPrice = row && Number.isFinite(Number(row.price)) && Number(row.price) >= 0;
      const selectedBottle = perfumeBottles.find(x => String(x.id) === String(selectedBottleId));
      const bottleOptions = perfumeBottles.filter(x =>
        x.active !== false && String(x.size_id) === String($("#mayarSize")?.value)
      );
      const bottleRequired = bottleOptions.length > 0;
      const validBottle = !bottleRequired || !!selectedBottle;
      const total = validPrice ? Number(row.price) + (selectedBottle ? (Number(selectedBottle.price_diff) || 0) : 0) : null;
      const priceEl = $("#mayarDetailPrice");
      if (priceEl) priceEl.textContent = validPrice && validBottle ? money(total) : (!validBottle ? "يرجى اختيار شكل العبوة" : "هذا الخيار غير متوفر");
      const addButton = $("#mayarContent .mayar-add");
      if (addButton) addButton.disabled = !validPrice || !validBottle;
    };
    const refreshSelect = (select, options, labelOf, preferred) => {
      if (!select) return "";
      const previous = String(select.value || "");
      const next = options.some(x => String(x.id) === previous) ? previous :
        (options.some(x => String(x.id) === String(preferred)) ? String(preferred) : String(options[0]?.id || ""));
      select.innerHTML = options.map(x => `<option value="${esc(x.id)}">${esc(labelOf(x))}</option>`).join("");
      select.value = next;
      return next;
    };
    $("#mayarIntensity")?.addEventListener("change", () => {
      refreshSelect($("#mayarSize"), sizeOptionsForIntensity($("#mayarIntensity")?.value), x => x.label || x.name, defaultSize);
      renderBottles();
      updatePrice();
    });
    $("#mayarSize")?.addEventListener("change", () => {
      refreshSelect($("#mayarIntensity"), intensityOptionsForSize($("#mayarSize")?.value), x => x.name, defaultIntensity);
      renderBottles();
      updatePrice();
    });
    renderBottles();
    updatePrice();
  }
}
function showCart() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);
  const total = rows.reduce((sum,x) => sum + (Number(x.unitPrice ?? x.p.price)||0)*x.qty,0);
  layer(`<h2>سلة التسوق</h2>
    ${rows.length ? rows.map(x => `<div class="mayar-row">
      <img src="${esc(imgUrl(x.p.image))}" onerror="this.style.visibility='hidden'" alt="">
      <div><b>${esc(x.p.name)}</b>
      ${x.intensityName ? `<div>التركيز: ${esc(x.intensityName)}</div>` : ""}
      ${x.sizeName ? `<div>الحجم: ${esc(x.sizeName)}</div>` : ""}
      ${x.bottleName ? `<div>شكل العبوة: ${esc(x.bottleName)}</div>` : ""}
      <div class="mayar-row-meta">
        <div class="mayar-row-price">${money(x.unitPrice ?? x.p.price)}</div>
        <div class="mayar-qty-controls" aria-label="تغيير الكمية">
          <button type="button" data-do="minus" data-key="${esc(x.key||x.id)}" aria-label="تقليل الكمية">−</button>
          <span class="mayar-qty-value">${x.qty}</span>
          <button type="button" data-do="plus" data-key="${esc(x.key||x.id)}" aria-label="زيادة الكمية">+</button>
        </div>
      </div></div>
      <button data-do="remove" data-key="${esc(x.key||x.id)}">حذف</button>
    </div>`).join("") : `<div class="mayar-empty">سلتك فارغة حالياً</div>`}
    <div class="mayar-total">المجموع: ${money(total)}</div>
    ${rows.length ? "<button type=\"button\" data-do=\"clear-cart\" class=\"mayar-clear-cart\" style=\"width:100%;margin-top:12px;padding:11px 14px;border:1px solid #b84b55;border-radius:10px;background:#fff;color:#a52f3b;font-weight:700;cursor:pointer\">إفراغ السلة</button>" : ""}
    <p style="font-size:12px;color:#817780">يتم حفظ السلة على هذا الجهاز، ولن تُفرغ بعد إرسال الطلب.</p>`);
}

function showFav() {
  const rows = favorites.map(getItem).filter(Boolean);

  layer(`<h2>المفضلة</h2>
    ${rows.length ? rows.map(p => `<div class="mayar-row">
      <img src="${esc(imgUrl(p.image))}" onerror="this.style.visibility='hidden'" alt="">
      <div><b>${esc(p.name)}</b><div>${money(p.price)}</div>
      <button data-do="details" data-id="${esc(p.id)}">التفاصيل</button></div>
      <button data-do="fav" data-id="${esc(p.id)}">حذف</button>
    </div>`).join("") : `<div class="mayar-empty">لا توجد منتجات في المفضلة بعد</div>`}`);
}

// One shared observer schedules catalog images shortly before they enter the viewport.
let catalogImageObserver = null;

function observeCatalogImage(img) {
  if (!img || !img.dataset.src) return;

  if (!("IntersectionObserver" in window)) {
    img.src = img.dataset.src;
    delete img.dataset.src;
    return;
  }

  if (!catalogImageObserver) {
    catalogImageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        const source = target.dataset.src;
        if (source) {
          target.src = source;
          delete target.dataset.src;
        }
        catalogImageObserver.unobserve(target);
      });
    }, {
      root: null,
      rootMargin: window.matchMedia("(max-width: 768px)").matches ? "320px 0px" : "550px 0px",
      threshold: 0.01
    });
  }

  catalogImageObserver.observe(img);
}

function makeCard(p, index) {
  const card = document.createElement("div");
  card.className = "showcase";
  card.dataset.productId = String(p.id);

  const banner = document.createElement("div");
  banner.className = "showcase-banner";
  banner.style.cursor = "pointer";

  const image = document.createElement("img");
  image.className = "product-img default";
   image.width = 640;
   image.height = 640;
  image.alt = p.name;
  // Load only the first two visible product images eagerly; defer the rest.
  image.loading = index < 2 ? "eager" : "lazy";
  image.fetchPriority = index === 0 ? "high" : "auto";
  image.decoding = "async";
  image.setAttribute("sizes", "(max-width: 768px) 50vw, (max-width: 1100px) 33vw, 25vw");

  const src = imgUrl(p.image);
  const secondSrc = imgUrl(p.secondImage);

  if (src) {
    if (index < 2) {
      image.src = src;
    } else {
      // Do not start the request until the card is near the visible area.
      image.loading = "lazy";
      image.fetchPriority = "low";
      image.dataset.src = src;
    }
  } else {
    image.style.visibility = "hidden";
  }

  image.onerror = () => {
    image.onerror = null;
    image.style.visibility = "hidden";
  };

  if (secondSrc && secondSrc !== src) {
    const alternate = document.createElement("img");
    alternate.className = "product-img hover";
     alternate.width = 640;
     alternate.height = 640;
    alternate.alt = p.name;
    alternate.loading = "lazy";
    alternate.decoding = "async";
    alternate.dataset.src = secondSrc;
    alternate.onerror = () => alternate.remove();
    // Defer the optional second photo until a desktop user actually hovers this card.
    banner.addEventListener("mouseenter", () => {
      if (window.matchMedia("(hover:hover) and (pointer:fine)").matches && !alternate.src) {
        alternate.src = alternate.dataset.src;
      }
    }, { once: true });
    banner.append(image, alternate);
  } else {
    banner.append(image);
  }

  // The first two cards are already loading; all later cards use viewport-aware loading.
  if (index >= 2 && src) observeCatalogImage(image);

  banner.onclick = () => details(p.id);

  const content = document.createElement("div");
  content.className = "showcase-content";

  const category = document.createElement("div");
  category.className = "showcase-category";
  category.textContent = categoryLabels(p.category).join("، ");

  const link = document.createElement("a");
  link.href = "#";
  link.onclick = e => {
    e.preventDefault();
    details(p.id);
  };

  const title = document.createElement("h3");
  title.className = "showcase-title";
  title.textContent = p.name;
  link.append(title);

  const priceBox = document.createElement("div");
  priceBox.className = "price-box";

  const price = document.createElement("p");
  price.className = "price";
  price.textContent = money(p.price);
  priceBox.append(price);

  const actions = document.createElement("div");
  actions.className = "mayar-actions";

  const primaryAction = p.type === "perfume"
    ? `<button class="mayar-add" data-do="details" data-id="${esc(p.id)}">اختر التركيز والحجم</button>`
    : `<button class="mayar-add" data-do="add" data-id="${esc(p.id)}">أضف إلى السلة</button>`;

  actions.innerHTML = `
    ${primaryAction}
    <button class="mayar-fav" data-do="fav" data-id="${esc(p.id)}">♡ المفضلة</button>
    <button class="mayar-view" data-do="details" data-id="${esc(p.id)}">التفاصيل</button>
    <button class="mayar-copy-link" data-do="copy-link" data-id="${esc(p.id)}">نسخ الرابط</button>`;

  content.append(category,link,priceBox,actions);
  card.append(banner,content);

  return card;
}

/* ÖNE ÇIKAN ÜRÜN */
function renderFeaturedProduct(setting) {
  const section = $("#mayarFeatured");

  if (!section || !db) return;

  section.hidden = true;

  try {
    if (
      !setting ||
      !setting.id ||
      !["cosmetics", "perfumes"].includes(setting.type)
    ) {
      return;
    }

    const productId =
      (setting.type === "cosmetics" ? "c-" : "p-") +
      String(setting.id);

    const product = getItem(productId);

    if (!product) return;

    const imageUrl = imgUrl(product.image);

    if (!imageUrl) return;

    const image = $("#mayarFeaturedImage");
    const name = $("#mayarFeaturedName");
    const description = $("#mayarFeaturedDesc");
    const price = $("#mayarFeaturedPrice");
    const addButton = $("#mayarFeaturedAdd");

    if (!image || !name || !description || !price || !addButton) return;

    image.onerror = () => {
      section.hidden = true;
    };

    // The featured image is the page's LCP element: prioritize it before starting its request.
    image.loading = "eager";
    image.fetchPriority = "high";
    image.decoding = "async";
    image.src = imageUrl;
    image.alt = product.name;

    name.textContent = product.name;

    description.textContent =
      product.description ||
      "منتج مختار بعناية من MAYAR KOZMETIK";

    price.textContent = money(product.price);

    addButton.onclick = () => product.type === "perfume" ? details(product.id) : add(product.id);
    addButton.disabled = false;

    section.hidden = false;

  } catch (error) {
    console.error("Featured product loading error:", error);
    section.hidden = true;
  }
}

function cartTotal() {
  return cart.reduce((sum,row) => {
    const p = getItem(row.id);
    return sum + (p ? (Number(row.unitPrice ?? p.price)||0)*row.qty : 0);
  },0);
}

function updateOrderBar() {
  const total = $("#mayarBarTotal");
  const button = $("#mayarOrderButton");
  const progress = $("#mayarShippingProgress");
  const amount = cartTotal();

  if (total) total.textContent = money(amount);
  if (button) button.disabled = cart.length === 0;
  if (progress) {
    if (freeShippingThreshold && freeShippingThreshold > 0) {
      progress.hidden = false;
      const percent = Math.min(100, amount / freeShippingThreshold * 100);
      const remaining = Math.max(0, freeShippingThreshold - amount);
      progress.innerHTML = amount >= freeShippingThreshold
        ? '<strong>ممتاز! حصلت على شحن مجاني 🎉</strong><div class="track"><div class="fill" style="width:100%"></div></div>'
        : '<span>أضف بقيمة <strong>' + money(remaining) + '</strong> لتحصل على شحن مجاني</span><div class="track"><div class="fill" style="width:' + percent.toFixed(1) + '%"></div></div>';
    } else {
      progress.hidden = true;
      progress.textContent = "";
    }
  }
}

function createOrderBar() {
  if ($("#mayarOrderBar")) return;

  const bar = document.createElement("div");
  bar.id = "mayarOrderBar";

  bar.innerHTML = `<button class="mayar-bar-action" id="mayarBarFavorites" type="button" aria-label="المفضلة" title="المفضلة">♡<span class="count" id="mayarBarFavCount">0</span></button>
    <button class="mayar-bar-action" id="mayarBarCart" type="button" aria-label="السلة" title="السلة">🛍️<span class="count" id="mayarBarCartCount">0</span></button>
    <div class="total">المجموع: <b id="mayarBarTotal">0 ₺</b></div>
    <button id="mayarOrderButton" type="button">إرسال الطلب عبر واتساب</button>
    <div id="mayarShippingProgress" hidden></div>`;

  document.body.append(bar);
  $("#mayarOrderButton").addEventListener("click", sendWhatsAppOrder);
  $("#mayarBarFavorites").addEventListener("click", showFav);
  $("#mayarBarCart").addEventListener("click", showCart);

  updateOrderBar();
}

async function sendWhatsAppOrder() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);

  if (!rows.length) {
    toast("السلة فارغة");
    return;
  }

  // Recheck perfume prices against the latest catalog before recording the order.
  for (const row of rows) {
    if (row.p.type !== "perfume") continue;
    const currentPrice = perfumePrices.find(x =>
      String(x.perfume_id) === String(row.p.sourceId) &&
      String(x.intensity_id) === String(row.intensityId) &&
      String(x.size_id) === String(row.sizeId)
    );
    if (!currentPrice || !Number.isFinite(Number(currentPrice.price)) || Number(currentPrice.price) < 0) {
      toast("تغيّر سعر أحد خيارات العطور أو لم يعد متاحاً. افتح المنتج واختر الخيارات من جديد.");
      showCart();
      return;
    }
    row.unitPrice = Number(currentPrice.price) + (Number(row.bottlePriceDiff) || 0);
  }

  if (!db) {
    toast("قاعدة البيانات غير متصلة");
    return;
  }

  const wa = window.open("about:blank","_blank");
  const button = $("#mayarOrderButton");

  button.disabled = true;
  button.textContent = "جارٍ تجهيز الطلب...";

  try {
    const total = cartTotal();

    const orderItems = rows.map(x => ({
      product_id:x.id,
      name:x.p.name,
      quantity:x.qty,
      unit_price:Number(x.unitPrice ?? x.p.price)||0,
      intensity:x.intensityName||null,
      size:x.sizeName||null,
      bottle:x.bottleName||null,
      bottle_price_diff:Number(x.bottlePriceDiff)||0,
      line_total:(Number(x.unitPrice ?? x.p.price)||0)*x.qty
    }));

    const {data,error} = await db.rpc("create_store_order",{
      p_items:orderItems,p_total:total
    });

    if (error) throw error;

    const number = Number(data);

    if (!Number.isInteger(number) || number < 11111)
      throw new Error("Sipariş numarası alınamadı.");

    const shippingStatus = freeShippingThreshold && total >= freeShippingThreshold
      ? "مجاني 🎉"
      : "يُحدد عند تأكيد عنوان التوصيل";

    const message = [
      "✨ MAYAR KOZMETIK",
      "ملخص طلب جديد",
      "━━━━━━━━━━━━━━━━━━",
      "رقم الطلب: " + number,
      "",
      "تفاصيل المنتجات:",
      "",
      ...rows.flatMap((x,index) => [
        (index + 1) + ") " + x.p.name,
        ...(x.intensityName ? ["   • التركيز: " + x.intensityName] : []),
        ...(x.sizeName ? ["   • حجم العبوة: " + x.sizeName] : []),
        ...(x.bottleName ? ["   • شكل العبوة: " + x.bottleName] : []),
        "   • السعر: " + money(x.unitPrice ?? x.p.price),
        "   • الكمية: " + x.qty,
        "   • المجموع: " + money((Number(x.unitPrice ?? x.p.price)||0)*x.qty),
        ""
      ]),
      "━━━━━━━━━━━━━━━━━━",
      "إجمالي المنتجات: " + money(total),
      "الشحن: " + shippingStatus,
      "",
      "يرجى تأكيد الطلب وتفاصيل التوصيل.",
      "شكراً لثقتكم بـ MAYAR KOZMETIK 💛"
    ].join("\n");

    const url = "https://wa.me/" + WHATSAPP_NUMBER +
      "?text=" + encodeURIComponent(message);

    if (wa) wa.location.href = url;
    else location.href = url;

    // Keep the basket after sending the order; the customer can clear it manually.
    save();
    updateCounts();
    toast("تم تسجيل الطلب رقم " + number + " — بقيت المنتجات في سلتك");

  } catch (err) {
    if (wa) wa.close();

    console.error("MAYAR order error:",err);
    toast("تعذر تسجيل الطلب: " + (err.message || err));

  } finally {
    button.disabled = cart.length === 0;
    button.textContent = "إرسال الطلب عبر واتساب";
    updateOrderBar();
  }
}

function createBackToTop() {
  if ($("#mayarBackToTop")) return;
  const button = document.createElement("button");
  button.id = "mayarBackToTop";
  button.type = "button";
  button.setAttribute("aria-label", "العودة إلى أعلى الصفحة");
  button.title = "العودة إلى الأعلى";
  button.textContent = "↑";
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.body.append(button);
  const update = () => {
    const modalOpen = !!$("#mayarLayer.open");
    const scrolled = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0) > 180;
    button.classList.toggle("visible", scrolled && !modalOpen);
    button.hidden = modalOpen;
  };
  window.addEventListener("scroll", update, { passive: true });
  const observer = new MutationObserver(update);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  update();
}

function bind() {
  initMayarAnalytics();
  window.addEventListener("pagehide", mayarFinishProductView);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") mayarFinishProductView(); });
  document.addEventListener("click",event => {
    const button = event.target.closest("[data-do]");

    if (button) {
      event.preventDefault();

      const id = button.dataset.id;
      const action = button.dataset.do;

      if (action === "close") close();
      if (action === "add") add(id, {
        intensityId: $("#mayarIntensity")?.value,
        sizeId: $("#mayarSize")?.value,
        bottleId: $("#mayarBottleOptions .mayar-bottle-option.active")?.dataset.bottleId || ""
      });

      if (action === "fav") {
        fav(id);

        if ($("#mayarLayer")?.classList.contains("open") &&
            $("#mayarContent h2")?.textContent === "المفضلة") showFav();
      }

      if (action === "details") details(id);
      if (action === "copy-link") copyProductLink(id);
      if (action === "bottle") {
        const bottleId = button.dataset.bottleId;
        const selected = perfumeBottles.find(x => String(x.id) === String(bottleId));
        if (selected) {
          document.querySelectorAll(".mayar-bottle-option").forEach(el => {
            const active = el.dataset.bottleId === String(bottleId);
            el.classList.toggle("active", active);
            el.setAttribute("aria-pressed", String(active));
          });
          const price = $("#mayarDetailPrice");
          const p = getItem($("#mayarContent .mayar-add")?.dataset.id);
          const row = p && perfumePrices.find(x => String(x.perfume_id) === String(p.sourceId) && String(x.intensity_id) === String($("#mayarIntensity")?.value) && String(x.size_id) === String($("#mayarSize")?.value));
          const buttonAdd = $("#mayarContent .mayar-add");
          if (price && row) price.textContent = money(Number(row.price) + (Number(selected.price_diff) || 0));
          if (buttonAdd) buttonAdd.dataset.bottleId = bottleId;
        }
      }

      if (action === "plus" || action === "minus") {
        const key = button.dataset.key || id;
        const row = cart.find(x => (x.key || x.id) === key);

        if (row) {
          row.qty += action === "plus" ? 1 : -1;

          if (row.qty <= 0)
            cart = cart.filter(x => (x.key || x.id) !== key);

          save();
          updateCounts();
          showCart();
        }
      }

      if (action === "remove") {
        const key = button.dataset.key || id;
        cart = cart.filter(x => (x.key || x.id) !== key);
        save();
        updateCounts();
        showCart();
      }

      if (action === "clear-cart") {
        if (cart.length && window.confirm("هل تريد إفراغ سلة التسوق بالكامل؟")) {
          cart = [];
          save();
          updateCounts();
          updateOrderBar();
          showCart();
          toast("تم إفراغ السلة");
        }
      }

      return;
    }

    const header = event.target.closest("[data-mayar-action]");

    if (header) {
      if (header.dataset.mayarAction === "cart") showCart();
      if (header.dataset.mayarAction === "favorites") showFav();
    }
  });
}

async function start() {
  styles();
  bind();
  createOrderBar();
  createBackToTop();

  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
  document.body.dir = "rtl";

  const search = $(".search-field");

  if (search) {
    search.placeholder = "ابحث عن منتج...";

    search.addEventListener("input",() => {
      const command = search.value.trim().toLocaleLowerCase("en-US");
      if (command === "/version") {
        const version = "v1.0.3";
        const host = location.hostname.toLowerCase();
        const isDemo = host === "localhost" || host === "127.0.0.1" ||
          host.endsWith(".pages.dev") || /(^|[.-])(demo|staging|preview)([.-]|$)/.test(host);
        activeSearch = "";
        search.value = "";
        applyFilters();
        toast(isDemo ? "نسخة تجريبية — إصدار الموقع " + version : "إصدار الموقع " + version);
        return;
      }
      activeSearch = normalizeSearchText(search.value);
      applyFilters();
    });
  }

  const grid = $(".product-grid");

  if (!grid) {
    console.error("لم يتم العثور على product-grid");
    return;
  }

  if (!window.supabase?.createClient) {
    console.error("Supabase library is not loaded");
    return;
  }

  const title = grid.parentElement?.querySelector(":scope > .title");

  if (title)
    title.textContent = "منتجات MAYAR KOZMETIK";

  grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;padding:30px">جارٍ تحميل المنتجات...</p>`;

  db = window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

  try {
    // Ayarları ve katalog verilerini aynı anda iste; ilk açılışta seri beklemeyi önle.
    // Fetch the featured-product setting and its image independently from the full catalog.
    // This lets the browser start the LCP image request while the remaining catalog queries continue.
    // Reuse the last featured-product preview immediately on repeat visits.
    // Fresh database data below always replaces this temporary cached content.
    const featuredSection = $("#mayarFeatured");
    const featuredImage = $("#mayarFeaturedImage");
    const featuredName = $("#mayarFeaturedName");
    const featuredDesc = $("#mayarFeaturedDesc");
    const featuredPrice = $("#mayarFeaturedPrice");
    const featuredAddButton = $("#mayarFeaturedAdd");
    try {
      const cached = JSON.parse(localStorage.getItem("mayarFeaturedPreviewV1") || "null");
      if (cached && cached.imageUrl && featuredSection && featuredImage) {
        featuredImage.loading = "eager";
        featuredImage.fetchPriority = "high";
        featuredImage.decoding = "async";
        featuredImage.src = cached.imageUrl;
        featuredImage.alt = cached.name || "MAYAR KOZMETIK";
        if (featuredName) featuredName.textContent = cached.name || "";
        if (featuredDesc) featuredDesc.textContent = cached.description || "منتج مختار بعناية من MAYAR KOZMETIK";
        if (featuredPrice) featuredPrice.textContent = cached.priceText || "";
        if (featuredAddButton) featuredAddButton.disabled = true;
        featuredSection.hidden = false;
      }
    } catch (_) {}

    const featuredSettingPromise = db
      .from("store_settings")
      .select("value")
      .eq("key", "featured_product")
      .maybeSingle();

    const featuredPreviewPromise = featuredSettingPromise.then(async (result) => {
      if (result.error) return result;

      const setting = result.data?.value;
      if (!setting?.id || !["cosmetics", "perfumes"].includes(setting.type)) {
        const section = $("#mayarFeatured");
        if (section) section.hidden = true;
        try { localStorage.removeItem("mayarFeaturedPreviewV1"); } catch (_) {}
        return result;
      }

      const table = setting.type === "cosmetics" ? "whatsapp_products" : "perfumes";
      const { data: featuredRow, error } = await db
        .from(table)
        .select("*")
        .eq("id", setting.id)
        .maybeSingle();

      if (error || !featuredRow) return result;

      const rawImage = setting.type === "cosmetics"
        ? featuredRow.img
        : (featuredRow.image_url || featuredRow.img);
      const imageUrl = imgUrl(rawImage);
      const section = $("#mayarFeatured");
      const image = $("#mayarFeaturedImage");
      const addButton = $("#mayarFeaturedAdd");

      if (imageUrl && section && image) {
        image.loading = "eager";
        image.fetchPriority = "high";
        image.decoding = "async";
        const previewName = featuredRow.name_ar || featuredRow.name || "MAYAR KOZMETIK";
        const previewDescription = featuredRow.description_ar || featuredRow.description || "منتج مختار بعناية من MAYAR KOZMETIK";
        image.alt = previewName;
        image.src = imageUrl;
        const preview = {
          imageUrl,
          name: previewName,
          description: previewDescription,
          priceText: featuredRow.price != null ? money(featuredRow.price) : ""
        };
        try { localStorage.setItem("mayarFeaturedPreviewV1", JSON.stringify(preview)); } catch (_) {}
        if (featuredName) featuredName.textContent = previewName;
        if (featuredDesc) featuredDesc.textContent = previewDescription;
        if (featuredPrice && preview.priceText) featuredPrice.textContent = preview.priceText;
        if (addButton) addButton.disabled = true;
        section.hidden = false;
      }

      return result;
    }).catch((error) => {
      console.warn("Featured product preview could not be loaded:", error);
      return { data: null, error };
    });

    const [shippingSetting, featuredSetting, catalogResults] = await Promise.all([
      db.from("store_settings").select("value").eq("key", "free_shipping_threshold").maybeSingle(),
      featuredPreviewPromise,
      Promise.all([
        db.from("whatsapp_products").select("*"),
        db.from("perfumes").select("*"),
        db.from("categories").select("id,label,type,active,sort_order").eq("type","gender").eq("active",true).order("sort_order"),
        db.from("perfume_intensities").select("id,name,active,sort_order").eq("active",true).order("sort_order"),
        db.from("perfume_sizes").select("id,label,active,sort_order").eq("active",true).order("sort_order"),
        db.from("perfume_prices").select("id,perfume_id,intensity_id,size_id,price"),
        db.from("perfume_size_intensities").select("size_id,intensity_id"),
        db.from("perfume_bottles").select("id,name,size_id,image_url,price_diff,active,sort_order").eq("active",true).order("sort_order")
      ])
    ]);
    if (shippingSetting.error) {
      console.warn("Kargo ücretsiz eşik ayarı okunamadı; ürünler yüklenmeye devam edecek:", shippingSetting.error);
      freeShippingThreshold = null;
    } else {
      const configuredAmount = shippingSetting.data?.value;
      const threshold = configuredAmount && typeof configuredAmount === "object"
        ? configuredAmount.amount
        : configuredAmount;
      freeShippingThreshold = Number(threshold) > 0 ? Number(threshold) : null;
    }
    updateOrderBar();
    const [c,p,groupsResult,i,z,pr,sizeIntensityResult,bottleResult] = catalogResults;

    for (const result of [c,p,i,z,pr]) {
      if (result.error) throw result.error;
    }
    perfumeGroups = groupsResult.data || [];

    const cosmetics = (c.data||[])
      .filter(x=>x.active!==false)
      .map(x=>({
        id:"c-"+x.id,
        type:"cosmetic",
        name:x.name_ar||x.name||"منتج",
        image:x.img,
        secondImage:x.image2_url||x.img2||x.second_image_url||x.image_url_2||x.image_2||x.secondary_image||"",
        category:x.category||"مستحضرات التجميل",
        price:x.price==null?null:Number(x.price),
        description:x.description_ar||x.description||""
      }));

    perfumeIntensities = i.data || [];
    perfumeSizes = z.data || [];
    perfumePrices = pr.data || [];
    perfumeSizeIntensities = sizeIntensityResult?.error ? [] : (sizeIntensityResult?.data || []);
    perfumeBottles = bottleResult?.error ? [] : (bottleResult?.data || []);
    if (bottleResult?.error) console.warn("Şişe seçenekleri yüklenemedi:", bottleResult.error);
    // Index prices once instead of searching the full price list for every perfume.
    const validIntensityIds = new Set(perfumeIntensities.map(v=>String(v.id)));
    const validSizeIds = new Set(perfumeSizes.map(v=>String(v.id)));
    const firstPriceByPerfume = new Map();
    for (const priceRow of perfumePrices) {
      const perfumeId = String(priceRow.perfume_id);
      if (!firstPriceByPerfume.has(perfumeId) &&
          validIntensityIds.has(String(priceRow.intensity_id)) &&
          validSizeIds.has(String(priceRow.size_id))) {
        firstPriceByPerfume.set(perfumeId, priceRow);
      }
    }
    const perfumes=(p.data||[])
      .filter(x=>x.active!==false)
      .map(x=>{
        const row=firstPriceByPerfume.get(String(x.id));
        return {
          id:"p-"+x.id,
          sourceId:x.id,
          type:"perfume",
          genderId:x.gender_id == null ? "" : String(x.gender_id),
          genderLabel:perfumeGroups.find(g => String(g.id) === String(x.gender_id))?.label || "العطور",
          defaultIntensityId:row?.intensity_id || perfumeIntensities[0]?.id,
          defaultSizeId:row?.size_id || perfumeSizes[0]?.id,
          name:x.name_ar||x.name||"عطر",
          image:x.image_url||x.img,
          secondImage:x.image2_url||x.img2||x.second_image_url||x.image_url_2||x.image_2||x.secondary_image||"",
          category:perfumeGroups.find(g => String(g.id) === String(x.gender_id))?.label || "العطور",
          price:row ? Number(row.price) : null,
          description:x.description_ar||x.description||""
        };
      });

    items=[...cosmetics,...perfumes];
    activeCategory = "all";

    const sharedProductId = new URLSearchParams(window.location.search).get("product");
    if (sharedProductId && items.some(item => String(item.id) === sharedProductId)) details(sharedProductId);

    // The featured-product setting was fetched in parallel with catalog data.
    // Render its image immediately, without an extra database round trip.
    if (featuredSetting.error) {
      console.warn("Featured product setting could not be loaded:", featuredSetting.error);
    } else {
      renderFeaturedProduct(featuredSetting.data?.value);
    }

    grid.innerHTML="";

    if (!items.length) {
      grid.innerHTML=`<p style="grid-column:1/-1;text-align:center;padding:30px">لا توجد منتجات حالياً</p>`;
      updateCounts();
      return;
    }

    renderCategories();
    renderFilterToolbar(grid);

    items.forEach((p,index)=>grid.append(makeCard(p,index)));
    renderRecentProducts();

    applyFilters();
    updateCounts();

    console.log("MAYAR KOZMETIK:",items.length,"products loaded");

  } catch(error) {
    console.error("MAYAR product loading error:",error);

    grid.innerHTML=`<p style="grid-column:1/-1;text-align:center;padding:30px">تعذر تحميل المنتجات حالياً. يرجى المحاولة لاحقاً.</p>`;
  }
}

if (document.readyState==="loading") {
  document.addEventListener("DOMContentLoaded",start);
} else {
  start();
}
})();
