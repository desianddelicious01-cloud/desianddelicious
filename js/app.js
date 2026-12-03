(function () {
  "use strict";

  let CONFIG = window.DD_CONFIG;
  let HERO_SLIDES = window.DD_HERO_SLIDES || [];
  let CATEGORIES = window.DD_CATEGORIES;
  let MENU_ITEMS = window.DD_MENU_ITEMS;
  let CRAVINGS = window.DD_CRAVINGS;
  let SPECIAL_IDS = window.DD_SPECIAL_DISH_IDS;
  let GALLERY = window.DD_GALLERY;

  let CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));
  let ITEM_MAP = new Map(MENU_ITEMS.map((item) => [item.id, item]));
  const STORAGE_KEY = "dd_cart_v1";

  const state = {
    activeCategory: "breakfast",
    searchQuery: "",
    pizzaSizes: {},
    cart: loadCart(),
    lightboxIndex: 0,
    heroSlideIdx: 0
  };

  MENU_ITEMS.forEach((item) => {
    if (item.sizes) state.pizzaSizes[item.id] = "M";
  });

  const els = {
    header: document.getElementById("siteHeader"),
    navLinks: document.querySelectorAll(".nav-link"),
    navCartBtn: document.getElementById("navCartBtn"),
    navCartCount: document.getElementById("navCartCount"),
    mobileMenuOpen: document.getElementById("mobileMenuOpen"),
    mobileMenuClose: document.getElementById("mobileMenuClose"),
    mobileBackdrop: document.getElementById("mobileBackdrop"),
    mobileDrawer: document.getElementById("mobileDrawer"),
    heroCarousel: document.getElementById("heroCarousel"),
    heroSlides: document.getElementById("heroSlides"),
    heroSlideOverlay: document.getElementById("heroSlideOverlay"),
    heroSlideDots: document.getElementById("heroSlideDots"),
    heroPrevBtn: document.getElementById("heroPrevBtn"),
    heroNextBtn: document.getElementById("heroNextBtn"),
    cravingGrid: document.getElementById("cravingGrid"),
    menuSearchInput: document.getElementById("menuSearchInput"),
    menuSearchClear: document.getElementById("menuSearchClear"),
    menuTabs: document.getElementById("menuTabs"),
    menuActiveHeading: document.getElementById("menuActiveHeading"),
    menuCountPill: document.getElementById("menuCountPill"),
    menuGrid: document.getElementById("menuGrid"),
    menuEmpty: document.getElementById("menuEmpty"),
    resetMenuBtn: document.getElementById("resetMenuBtn"),
    specialsGrid: document.getElementById("specialsGrid"),
    galleryMasonry: document.getElementById("galleryMasonry"),
    igGrid: document.getElementById("igGrid"),
    footerCategoryLinks: document.getElementById("footerCategoryLinks"),
    inlineCartList: document.getElementById("inlineCartList"),
    inlineCartTotal: document.getElementById("inlineCartTotal"),
    inlineDeliveryText: document.getElementById("inlineDeliveryText"),
    inlineDeliveryBar: document.getElementById("inlineDeliveryBar"),
    clearCartInlineBtn: document.getElementById("clearCartInlineBtn"),
    inlineWhatsappCheckout: document.getElementById("inlineWhatsappCheckout"),
    sectionWhatsappOrderBtn: document.getElementById("sectionWhatsappOrderBtn"),
    cartBackdrop: document.getElementById("cartBackdrop"),
    cartDrawer: document.getElementById("cartDrawer"),
    cartCloseBtn: document.getElementById("cartCloseBtn"),
    drawerCartList: document.getElementById("drawerCartList"),
    drawerCartTotal: document.getElementById("drawerCartTotal"),
    drawerDeliveryText: document.getElementById("drawerDeliveryText"),
    drawerDeliveryBar: document.getElementById("drawerDeliveryBar"),
    drawerWhatsappCheckout: document.getElementById("drawerWhatsappCheckout"),
    lightbox: document.getElementById("lightbox"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCaption: document.getElementById("lightboxCaption"),
    lightboxClose: document.getElementById("lightboxClose"),
    lightboxPrev: document.getElementById("lightboxPrev"),
    lightboxNext: document.getElementById("lightboxNext"),
    backToTopBtn: document.getElementById("backToTopBtn"),
    floatingWhatsappBtn: document.getElementById("floatingWhatsappBtn"),
    toast: document.getElementById("toastNotification"),
    backendOrderForm: document.getElementById("backendOrderForm"),
    orderCustomerName: document.getElementById("orderCustomerName"),
    orderCustomerPhone: document.getElementById("orderCustomerPhone"),
    orderDeliveryAddress: document.getElementById("orderDeliveryAddress"),
    orderNotes: document.getElementById("orderNotes"),
    submitBackendOrderBtn: document.getElementById("submitBackendOrderBtn"),
    orderReceiptBox: document.getElementById("orderReceiptBox"),
    inquiryForm: document.getElementById("inquiryForm"),
    inqName: document.getElementById("inqName"),
    inqPhone: document.getElementById("inqPhone"),
    inqMessage: document.getElementById("inqMessage"),
    submitInquiryBtn: document.getElementById("submitInquiryBtn"),
    inquiryStatus: document.getElementById("inquiryStatus"),
    mobileStickyBar: document.getElementById("mobileStickyBar"),
    mobileBarSummary: document.getElementById("mobileBarSummary"),
    mobileBarDelivery: document.getElementById("mobileBarDelivery"),
    mobileBarBtn: document.getElementById("mobileBarBtn")
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore private browsing or storage errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCartKey(itemId, size) {
    return size ? `${itemId}:${size}` : itemId;
  }

  function getItemPrice(item, size) {
    return item.sizes ? item.sizes[size || "M"] : item.price;
  }

  let toastTimer = null;
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2000);
  }

  /* ========================================================================
     Hero Dynamic Menu Showcase Carousel
     ======================================================================== */
  let heroTimer = null;

  function renderHeroCarousel() {
    if (!els.heroSlides || HERO_SLIDES.length === 0) return;

    els.heroSlides.innerHTML = HERO_SLIDES.map((s, idx) => `
      <div class="hero-slide ${idx === 0 ? "is-active" : ""}" data-slide-idx="${idx}">
        <img src="${escapeHtml(s.src)}" alt="${escapeHtml(s.title)}" ${idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} />
      </div>
    `).join("");

    els.heroSlideDots.innerHTML = HERO_SLIDES.map((s, idx) => `
      <button type="button" class="hero-dot ${idx === 0 ? "is-active" : ""}" data-dot-idx="${idx}" aria-label="Show ${escapeHtml(s.title)}"></button>
    `).join("");

    updateHeroSlideUI(0);
    startHeroAutoPlay();

    els.heroPrevBtn.addEventListener("click", () => {
      setHeroSlide(state.heroSlideIdx - 1);
      restartHeroAutoPlay();
    });

    els.heroNextBtn.addEventListener("click", () => {
      setHeroSlide(state.heroSlideIdx + 1);
      restartHeroAutoPlay();
    });

    els.heroSlideDots.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-dot-idx]");
      if (!dot) return;
      setHeroSlide(Number(dot.getAttribute("data-dot-idx")));
      restartHeroAutoPlay();
    });

    if (els.heroCarousel) {
      els.heroCarousel.addEventListener("mouseenter", stopHeroAutoPlay);
      els.heroCarousel.addEventListener("mouseleave", startHeroAutoPlay);
    }
  }

  function setHeroSlide(idx) {
    const total = HERO_SLIDES.length;
    if (total === 0) return;
    state.heroSlideIdx = (idx + total) % total;
    updateHeroSlideUI(state.heroSlideIdx);
  }

  function updateHeroSlideUI(idx) {
    const slide = HERO_SLIDES[idx];
    if (!slide) return;

    els.heroSlides.querySelectorAll(".hero-slide").forEach((el, i) => {
      el.classList.toggle("is-active", i === idx);
    });
    els.heroSlideDots.querySelectorAll(".hero-dot").forEach((el, i) => {
      el.classList.toggle("is-active", i === idx);
    });

    const actionBtn = slide.itemId
      ? `<button type="button" class="hero-slide-cta" data-hero-add="${escapeHtml(slide.itemId)}">+ Quick Add</button>`
      : `<button type="button" class="hero-slide-cta" data-hero-explore="all">View Menu</button>`;

    els.heroSlideOverlay.innerHTML = `
      <div>
        <span class="hero-slide-badge">${escapeHtml(slide.badge)}</span>
        <h2 class="hero-slide-title">${escapeHtml(slide.title)}</h2>
      </div>
      <div class="hero-slide-actions">
        <span class="hero-slide-price">${escapeHtml(slide.priceLabel)}</span>
        ${actionBtn}
      </div>
    `;
  }

  function startHeroAutoPlay() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stopHeroAutoPlay();
    heroTimer = window.setInterval(() => {
      setHeroSlide(state.heroSlideIdx + 1);
    }, 3600);
  }

  function stopHeroAutoPlay() {
    if (heroTimer) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function restartHeroAutoPlay() {
    stopHeroAutoPlay();
    startHeroAutoPlay();
  }

  /* ========================================================================
     Bespoke Vector Artwork (Fallback for Pasta, Wraps, Veg Poha, Uttapam)
     ======================================================================== */
  function getDishArtMarkup(svgKey, title) {
    const label = escapeHtml(title || "Pure Veg Dish");
    const icons = {
      pasta: `
        <svg viewBox="0 0 220 150" role="img" aria-label="${label}">
          <ellipse cx="110" cy="122" rx="76" ry="15" fill="#102F48" opacity="0.14"/>
          <path d="M40 78 C40 116, 180 116, 180 78 Z" fill="#FFFFFF" stroke="#061A2B" stroke-width="3"/>
          <ellipse cx="110" cy="78" rx="70" ry="20" fill="#FFF7E5" stroke="#061A2B" stroke-width="3"/>
          <ellipse cx="110" cy="79" rx="58" ry="14" fill="#FDE68A"/>
          <g stroke="#D97706" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M72 78 Q90 66 106 78"/>
            <path d="M98 73 Q115 62 132 76"/>
            <path d="M120 82 Q138 72 150 82"/>
            <path d="M84 85 Q102 74 118 86"/>
          </g>
          <circle cx="94" cy="74" r="5" fill="#DC2626"/>
          <circle cx="128" cy="74" r="5" fill="#DC2626"/>
          <circle cx="112" cy="82" r="4.5" fill="#15803D"/>
          <path d="M108 58 Q103 44 112 36 Q121 44 115 58 Z" fill="#15803D"/>
          <path d="M115 59 Q126 49 133 56 Q126 65 115 62 Z" fill="#16A34A"/>
        </svg>`,
      "pasta-red": `
        <svg viewBox="0 0 220 150" role="img" aria-label="${label}">
          <ellipse cx="110" cy="122" rx="76" ry="15" fill="#102F48" opacity="0.14"/>
          <path d="M40 78 C40 116, 180 116, 180 78 Z" fill="#FFFFFF" stroke="#061A2B" stroke-width="3"/>
          <ellipse cx="110" cy="78" rx="70" ry="20" fill="#FEE2E2" stroke="#061A2B" stroke-width="3"/>
          <ellipse cx="110" cy="79" rx="58" ry="14" fill="#EF4444" opacity="0.88"/>
          <g stroke="#FBBF24" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M72 78 Q90 66 106 78"/>
            <path d="M98 73 Q115 62 132 76"/>
            <path d="M120 82 Q138 72 150 82"/>
            <path d="M84 85 Q102 74 118 86"/>
          </g>
          <circle cx="110" cy="76" r="4.5" fill="#FFFFFF"/>
          <path d="M108 58 Q103 44 112 36 Q121 44 115 58 Z" fill="#15803D"/>
        </svg>`,
      wraps: `
        <svg viewBox="0 0 220 150" role="img" aria-label="${label}">
          <ellipse cx="110" cy="124" rx="76" ry="13" fill="#102F48" opacity="0.14"/>
          <g transform="rotate(-14 110 78)">
            <rect x="46" y="54" width="128" height="44" rx="22" fill="#FDE68A" stroke="#061A2B" stroke-width="3"/>
            <path d="M62 54 L88 98 M95 54 L121 98 M128 54 L154 98" stroke="#B45309" stroke-width="2.5" opacity="0.55"/>
            <ellipse cx="54" cy="76" rx="14" ry="20" fill="#FFFBEB" stroke="#061A2B" stroke-width="2.5"/>
            <circle cx="52" cy="70" r="6" fill="#15803D"/>
            <circle cx="57" cy="80" r="6" fill="#F97316"/>
            <circle cx="49" cy="82" r="5" fill="#F5B91B"/>
          </g>
        </svg>`,
      poha: `
        <svg viewBox="0 0 220 150" role="img" aria-label="${label}">
          <ellipse cx="110" cy="122" rx="70" ry="14" fill="#102F48" opacity="0.14"/>
          <circle cx="110" cy="80" r="48" fill="#FFFFFF" stroke="#061A2B" stroke-width="3"/>
          <circle cx="110" cy="80" r="36" fill="#FACC15"/>
          <circle cx="96" cy="74" r="4" fill="#15803D"/>
          <circle cx="120" cy="70" r="4.5" fill="#92400E"/>
          <circle cx="114" cy="90" r="4" fill="#15803D"/>
          <circle cx="136" cy="86" r="9" fill="#FEF08A" stroke="#CA8A04" stroke-width="1.5"/>
        </svg>`,
      uttapam: `
        <svg viewBox="0 0 220 150" role="img" aria-label="${label}">
          <ellipse cx="110" cy="124" rx="72" ry="13" fill="#102F48" opacity="0.14"/>
          <circle cx="110" cy="78" r="46" fill="#FFFFFF" stroke="#061A2B" stroke-width="3"/>
          <circle cx="110" cy="78" r="34" fill="#FDE68A" stroke="#D97706" stroke-width="2.5"/>
          <circle cx="98" cy="72" r="4" fill="#EF4444"/>
          <circle cx="120" cy="74" r="4" fill="#15803D"/>
          <circle cx="108" cy="88" r="4" fill="#F59E0B"/>
          <circle cx="122" cy="88" r="3.5" fill="#EF4444"/>
        </svg>`
    };
    const svg = icons[svgKey] || icons.pasta;
    return `<div class="dish-art">${svg}</div>`;
  }

  function renderMediaHTML(itemOrCat, altText) {
    return `<img src="${escapeHtml(itemOrCat.image)}" alt="${escapeHtml(altText)}" />`;
  }

  /* ========================================================================
     Cravings, Specials, Gallery & Footer
     ======================================================================== */
  function renderCravings() {
    els.cravingGrid.innerHTML = CRAVINGS.map((c) => `
      <button type="button" class="craving-card" data-target-category="${escapeHtml(c.targetCategory)}">
        <div class="craving-media">
          ${renderMediaHTML(c, c.title)}
        </div>
        <div class="craving-body">
          <h3 class="craving-title">${escapeHtml(c.title)}</h3>
          <p class="craving-sub">${escapeHtml(c.subtitle)}</p>
          <span class="craving-cta">
            ${escapeHtml(c.cta)}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </span>
        </div>
      </button>
    `).join("");

    els.cravingGrid.querySelectorAll(".craving-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        jumpToMenuCategory(btn.getAttribute("data-target-category"));
      });
    });
  }

  function renderSpecials() {
    els.specialsGrid.innerHTML = SPECIAL_IDS.map((id) => {
      const item = ITEM_MAP.get(id);
      if (!item) return "";
      const cat = CATEGORY_MAP.get(item.categoryId);
      const activeSize = item.sizes ? (state.pizzaSizes[item.id] || "M") : null;
      const priceText = item.sizes
        ? `₹${item.sizes.M} (M) / ₹${item.sizes.L} (L)`
        : `₹${item.price}`;

      return `
        <article class="special-card">
          <div class="special-media">
            ${renderMediaHTML(item, item.name)}
            <span class="menu-card-veg-badge" title="100% Pure Vegetarian">
              <span class="veg-symbol" aria-hidden="true"></span>
            </span>
          </div>
          <div class="special-body">
            <div class="special-top">
              <span class="special-tag">${escapeHtml(cat ? cat.name : "")}</span>
              <span class="menu-price-pill">${escapeHtml(priceText)}</span>
            </div>
            <h3 class="special-title">${escapeHtml(item.name)}</h3>
            <p class="special-desc">
              ${escapeHtml(item.description || (cat ? cat.shortDesc : "Freshly prepared pure vegetarian dish."))}
            </p>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.65rem;">
              <button type="button" class="btn btn-gold" style="padding: 0.55rem 1.1rem; font-size: 0.84rem; flex: 1;" data-quick-add="${escapeHtml(item.id)}">
                + Add to Order${activeSize ? ` (${activeSize})` : ""}
              </button>
              <button type="button" class="btn btn-outline-navy" style="padding: 0.55rem 0.9rem; font-size: 0.8rem;" data-jump-cat="${escapeHtml(item.categoryId)}">
                View Menu
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderGallery() {
    els.galleryMasonry.innerHTML = GALLERY.map((g, idx) => `
      <button type="button" class="gallery-item ${g.tall ? "is-tall" : ""}" data-gallery-idx="${idx}" aria-label="View ${escapeHtml(g.title)}">
        <img src="${escapeHtml(g.src)}" alt="${escapeHtml(g.title)} at Desi & Delicious" />
        <span class="gallery-pin-badge">View Dish</span>
        <span class="gallery-overlay">
          <span class="gallery-overlay-cat">${escapeHtml(g.category)}</span>
          <span class="gallery-overlay-title">${escapeHtml(g.title)}</span>
        </span>
      </button>
    `).join("");

    els.galleryMasonry.querySelectorAll(".gallery-item").forEach((item) => {
      item.addEventListener("click", () => {
        openLightbox(Number(item.getAttribute("data-gallery-idx")));
      });
    });

    const igItems = GALLERY.slice(0, 6);
    els.igGrid.innerHTML = igItems.map((g) => `
      <a href="${escapeHtml(CONFIG.instagram.url)}" target="_blank" rel="noopener noreferrer" class="ig-tile" aria-label="View ${escapeHtml(g.title)} on Instagram @desindelicious1">
        <img src="${escapeHtml(g.src)}" alt="${escapeHtml(g.title)}" />
        <span class="ig-tile-hover" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
        </span>
      </a>
    `).join("");
  }

  function renderFooterCategories() {
    els.footerCategoryLinks.innerHTML = CATEGORIES.map((cat) => `
      <li><button type="button" data-footer-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.name)}</button></li>
    `).join("");
  }

  /* ========================================================================
     Interactive Digital Menu (Zero-Lag In-Place Updates)
     ======================================================================== */
  function renderMenuTabs() {
    const allTab = `<button type="button" class="menu-tab ${state.activeCategory === "all" ? "is-active" : ""}" role="tab" aria-selected="${state.activeCategory === "all"}" data-cat="all">All Menu</button>`;
    const catTabs = CATEGORIES.map((cat) => {
      const active = state.activeCategory === cat.id;
      return `<button type="button" class="menu-tab ${active ? "is-active" : ""}" role="tab" aria-selected="${active}" data-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.name)}</button>`;
    }).join("");
    els.menuTabs.innerHTML = allTab + catTabs;
  }

  function getFilteredItems() {
    const query = state.searchQuery.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      // When typing a search query, search across ALL 75 items automatically
      const matchesCat = query ? true : (state.activeCategory === "all" || item.categoryId === state.activeCategory);
      if (!matchesCat) return false;
      if (!query) return true;
      const catName = (CATEGORY_MAP.get(item.categoryId)?.name || "").toLowerCase();
      return (
        item.name.toLowerCase().includes(query) ||
        catName.includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    });
  }

  function buildMenuCardFooterHtml(item, selectedSize) {
    const activePrice = getItemPrice(item, selectedSize);
    const cartKey = getCartKey(item.id, selectedSize);
    const inCartQty = state.cart[cartKey]?.qty || 0;

    const actionHtml = inCartQty > 0
      ? `
        <div class="qty-stepper" aria-label="Quantity controls for ${escapeHtml(item.name)}">
          <button type="button" class="qty-btn" data-qty-delta="-1" data-item-id="${escapeHtml(item.id)}" data-size="${selectedSize || ""}" aria-label="Decrease quantity">-</button>
          <span class="qty-val">${inCartQty}</span>
          <button type="button" class="qty-btn" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}" data-size="${selectedSize || ""}" aria-label="Increase quantity">+</button>
        </div>
      `
      : `
        <button type="button" class="add-to-cart-btn" data-add-item="${escapeHtml(item.id)}" data-size="${selectedSize || ""}">
          + Add
        </button>
      `;

    return `
      <span class="menu-price-pill">₹${activePrice}</span>
      ${actionHtml}
    `;
  }

  function updateCardInPlace(itemId) {
    const item = ITEM_MAP.get(itemId);
    if (!item) return;
    const card = els.menuGrid.querySelector(`.menu-card[data-card-id="${itemId}"]`);
    if (!card) return;

    const selectedSize = item.sizes ? (state.pizzaSizes[item.id] || "M") : null;
    if (item.sizes) {
      card.querySelectorAll(".size-option-btn").forEach((btn) => {
        btn.classList.toggle("is-selected", btn.getAttribute("data-size") === selectedSize);
      });
    }
    const footer = card.querySelector(".menu-card-footer");
    if (footer) {
      footer.innerHTML = buildMenuCardFooterHtml(item, selectedSize);
    }
  }

  function renderMenuGrid() {
    const items = getFilteredItems();
    const catObj = CATEGORY_MAP.get(state.activeCategory);
    const query = state.searchQuery.trim();

    if (query) {
      els.menuActiveHeading.textContent = `Search results for "${query}"`;
    } else {
      els.menuActiveHeading.textContent = catObj ? catObj.name : "Complete Menu";
    }
    els.menuCountPill.textContent = `${items.length} ${items.length === 1 ? "Item" : "Items"}`;

    if (items.length === 0) {
      els.menuGrid.innerHTML = "";
      els.menuGrid.hidden = true;
      els.menuEmpty.hidden = false;
      return;
    }

    els.menuEmpty.hidden = true;
    els.menuGrid.hidden = false;
    els.menuGrid.classList.toggle("menu-grid--dense", items.length > 6 && state.activeCategory !== "pizza");

    els.menuGrid.innerHTML = items.map((item) => {
      const cat = CATEGORY_MAP.get(item.categoryId);
      const isPizza = Boolean(item.sizes);
      const selectedSize = isPizza ? (state.pizzaSizes[item.id] || "M") : null;

      const sizePickerHtml = isPizza
        ? `
          <div class="pizza-size-picker" role="group" aria-label="Select size for ${escapeHtml(item.name)}">
            <button type="button" class="size-option-btn ${selectedSize === "M" ? "is-selected" : ""}" data-pizza-id="${escapeHtml(item.id)}" data-size="M">
              <span>Medium (M)</span>
              <span>₹${item.sizes.M}</span>
            </button>
            <button type="button" class="size-option-btn ${selectedSize === "L" ? "is-selected" : ""}" data-pizza-id="${escapeHtml(item.id)}" data-size="L">
              <span>Large (L)</span>
              <span>₹${item.sizes.L}</span>
            </button>
          </div>
        `
        : "";

      return `
        <article class="menu-card ${isPizza ? "menu-card--pizza" : ""}" data-card-id="${escapeHtml(item.id)}">
          <div class="menu-card-media">
            ${renderMediaHTML(item, item.name)}
            <span class="menu-card-cat-tag">${escapeHtml(cat ? cat.name : "")}</span>
            <span class="menu-card-veg-badge" title="100% Pure Vegetarian">
              <span class="veg-symbol" aria-hidden="true"></span>
            </span>
          </div>

          <div class="menu-card-body">
            <div class="menu-card-title-row">
              <h4 class="menu-card-title">${escapeHtml(item.name)}</h4>
            </div>
            ${item.description ? `<p class="menu-card-desc">${escapeHtml(item.description)}</p>` : ""}
            ${sizePickerHtml}
            <div class="menu-card-footer">
              ${buildMenuCardFooterHtml(item, selectedSize)}
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function jumpToMenuCategory(catId) {
    state.activeCategory = catId || "all";
    state.searchQuery = "";
    els.menuSearchInput.value = "";
    els.menuSearchClear.hidden = true;
    renderMenuTabs();
    renderMenuGrid();

    const activeTab = els.menuTabs.querySelector(`.menu-tab[data-cat="${state.activeCategory}"]`);
    if (activeTab) {
      activeTab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    document.getElementById("menu").scrollIntoView({ behavior: "smooth" });
  }

  /* ========================================================================
     Cart Management & WhatsApp Order Builder
     ======================================================================== */
  function updateCartQty(itemId, size, delta) {
    const key = getCartKey(itemId, size);
    const current = state.cart[key]?.qty || 0;
    const next = current + delta;
    if (next <= 0) {
      delete state.cart[key];
    } else {
      state.cart[key] = { itemId, size: size || null, qty: next };
    }
    saveCart();
    renderCartUI();
    updateCardInPlace(itemId);
  }

  function getCartEntries() {
    const entries = [];
    let subtotal = 0;
    let totalCount = 0;

    Object.entries(state.cart).forEach(([key, entry]) => {
      const item = ITEM_MAP.get(entry.itemId);
      if (!item || entry.qty <= 0) return;
      const unitPrice = getItemPrice(item, entry.size);
      const lineTotal = unitPrice * entry.qty;
      subtotal += lineTotal;
      totalCount += entry.qty;
      entries.push({ key, item, size: entry.size, qty: entry.qty, unitPrice, lineTotal });
    });

    return { entries, subtotal, totalCount };
  }

  function renderCartListHtml(entries) {
    if (entries.length === 0) {
      return `
        <div style="text-align: center; padding: 2rem 1rem; color: var(--text-muted);">
          <p style="font-weight: 600; color: var(--navy); margin: 0 0 0.35rem;">Your basket is empty</p>
          <p style="font-size: 0.84rem; margin: 0;">Tap <strong>+ Add</strong> on any dish in our menu to build your order.</p>
        </div>
      `;
    }

    return entries.map(({ item, size, qty, unitPrice, lineTotal }) => `
      <div class="cart-row">
        <div>
          <div class="cart-row-name">
            ${escapeHtml(item.name)}${size ? ` (${size === "M" ? "Medium" : "Large"})` : ""}
          </div>
          <div class="cart-row-meta">₹${unitPrice} &times; ${qty} = <strong>₹${lineTotal}</strong></div>
        </div>
        <div class="qty-stepper">
          <button type="button" class="qty-btn" data-qty-delta="-1" data-item-id="${escapeHtml(item.id)}" data-size="${size || ""}" aria-label="Remove one">-</button>
          <span class="qty-val">${qty}</span>
          <button type="button" class="qty-btn" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}" data-size="${size || ""}" aria-label="Add one">+</button>
        </div>
      </div>
    `).join("");
  }

  function renderCartUI() {
    const { entries, subtotal, totalCount } = getCartEntries();
    els.navCartCount.textContent = String(totalCount);
    els.inlineCartTotal.textContent = `₹${subtotal}`;
    els.drawerCartTotal.textContent = `₹${subtotal}`;
    els.clearCartInlineBtn.hidden = entries.length === 0;

    const listHtml = renderCartListHtml(entries);
    els.inlineCartList.innerHTML = listHtml;
    els.drawerCartList.innerHTML = listHtml;

    const threshold = CONFIG.freeDeliveryThreshold;
    const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
    const remaining = Math.max(0, threshold - subtotal);
    const deliveryMsg = subtotal === 0
      ? `Add items worth ₹${threshold}+ to qualify for Free Home Delivery!`
      : remaining === 0
        ? "Yay! Your order qualifies for FREE Home Delivery (above ₹150)!"
        : `Add ₹${remaining} more to unlock FREE Home Delivery (orders above ₹${threshold}).`;

    els.inlineDeliveryText.textContent = deliveryMsg;
    els.drawerDeliveryText.textContent = deliveryMsg;
    els.inlineDeliveryBar.style.width = `${pct}%`;
    els.drawerDeliveryBar.style.width = `${pct}%`;

    // Sync Mobile Sticky Basket Bar
    if (els.mobileStickyBar) {
      const showBar = totalCount > 0;
      els.mobileStickyBar.classList.toggle("is-visible", showBar);
      els.mobileStickyBar.setAttribute("aria-hidden", String(!showBar));
      els.mobileBarSummary.textContent = `${totalCount} ${totalCount === 1 ? "item" : "items"} • ₹${subtotal}`;
      els.mobileBarDelivery.textContent = subtotal > threshold
        ? "FREE Home Delivery unlocked!"
        : `Add ₹${remaining} more for Free Delivery`;
    }
  }

  async function handleBackendOrderSubmit(e) {
    e.preventDefault();
    const { entries } = getCartEntries();
    if (entries.length === 0) {
      showToast("Please add at least one dish to your basket first");
      return;
    }

    const customerName = els.orderCustomerName.value.trim();
    const customerPhone = els.orderCustomerPhone.value.trim();
    const deliveryAddress = els.orderDeliveryAddress.value.trim();
    const notes = els.orderNotes.value.trim();

    if (customerName.length < 2) {
      showToast("Please enter your full name");
      els.orderCustomerName.focus();
      return;
    }
    if (customerPhone.replace(/[^0-9]/g, "").length < 10) {
      showToast("Please enter a valid 10-digit mobile number");
      els.orderCustomerPhone.focus();
      return;
    }

    const payload = {
      customerName,
      customerPhone,
      deliveryAddress,
      notes,
      items: entries.map((en) => ({
        itemId: en.item.id,
        size: en.size,
        qty: en.qty
      }))
    };

    els.submitBackendOrderBtn.disabled = true;
    els.submitBackendOrderBtn.textContent = "Verifying & Saving...";

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save order.");
      }

      const itemsSummary = data.items
        .map((it) => `${it.name}${it.size ? ` (${it.size})` : ""} × ${it.qty} = ₹${it.lineTotal}`)
        .join("<br />");

      els.orderReceiptBox.innerHTML = `
        <strong>Order Receipt Logged: #${escapeHtml(data.orderId)}</strong><br />
        <span>Customer: ${escapeHtml(data.customerName)} (${escapeHtml(data.customerPhone)})</span><br />
        ${data.deliveryAddress ? `<span>Address: ${escapeHtml(data.deliveryAddress)}</span><br />` : ""}
        <div style="margin: 0.45rem 0; padding: 0.45rem 0; border-top: 1px dashed rgba(6,26,43,0.2); border-bottom: 1px dashed rgba(6,26,43,0.2);">
          ${itemsSummary}
        </div>
        <div><strong>Verified Total: ₹${data.subtotal}</strong> &bull; ${data.freeDelivery ? "Qualifies for FREE Delivery" : "Free Delivery applies above ₹150"}</div>
        <div style="margin-top: 0.5rem;">
          <button type="button" class="btn btn-whatsapp" data-whatsapp-receipt="${escapeHtml(data.orderId)}" style="padding: 0.45rem 0.9rem; font-size: 0.78rem;">
            Send Receipt #${escapeHtml(data.orderId)} on WhatsApp
          </button>
        </div>
      `;
      els.orderReceiptBox.hidden = false;
      showToast(`Order #${data.orderId} saved!`);
    } catch (err) {
      if (window.location.protocol === "file:") {
        showToast("Opened locally without server — use Send Order on WhatsApp below!");
      } else {
        showToast(err.message || "Could not reach backend server");
      }
    } finally {
      els.submitBackendOrderBtn.disabled = false;
      els.submitBackendOrderBtn.textContent = "Confirm Order & Get Receipt";
    }
  }

  async function handleInquirySubmit(e) {
    e.preventDefault();
    const name = els.inqName.value.trim();
    const phone = els.inqPhone.value.trim();
    const message = els.inqMessage.value.trim();

    if (name.length < 2 || phone.replace(/[^0-9]/g, "").length < 10 || message.length < 3) {
      els.inquiryStatus.textContent = "Please enter your name, 10-digit phone number, and message.";
      els.inquiryStatus.style.color = "#B91C1C";
      els.inquiryStatus.hidden = false;
      return;
    }

    els.submitInquiryBtn.disabled = true;
    els.submitInquiryBtn.textContent = "Sending...";

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, message })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send inquiry.");

      els.inquiryStatus.textContent = `Message saved (${data.inquiryId})! For urgent requests, call 97798-73685.`;
      els.inquiryStatus.style.color = "#15803D";
      els.inquiryStatus.hidden = false;
      els.inquiryForm.reset();
    } catch (err) {
      els.inquiryStatus.textContent = window.location.protocol === "file:"
        ? "Please run start-server.bat or call 97798-73685 directly."
        : (err.message || "Unable to send inquiry.");
      els.inquiryStatus.style.color = "#B91C1C";
      els.inquiryStatus.hidden = false;
    } finally {
      els.submitInquiryBtn.disabled = false;
      els.submitInquiryBtn.textContent = "Send Message";
    }
  }

  function openWhatsAppOrder() {
    const { entries, subtotal } = getCartEntries();
    let text = "Hello Desi & Delicious! I would like to place an order.";

    if (entries.length > 0) {
      const lines = entries.map(
        ({ item, size, qty, lineTotal }) =>
          `- ${item.name}${size ? ` (${size})` : ""} x ${qty} = ₹${lineTotal}`
      );
      const deliveryNote = subtotal > CONFIG.freeDeliveryThreshold
        ? "Qualifies for FREE delivery (above ₹150)"
        : `Subtotal: ₹${subtotal} (Free delivery applies on orders above ₹150)`;

      text = `Hello Desi & Delicious! I would like to place an order:\n\n${lines.join("\n")}\n\nEstimated Total: ₹${subtotal}\n${deliveryNote}\n\nPlease confirm availability.`;
    }

    const phone = CONFIG.phones[0].whatsapp;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  /* ========================================================================
     Drawers, Lightbox & Scroll Effects
     ======================================================================== */
  function setMobileDrawer(open) {
    els.mobileDrawer.classList.toggle("is-open", open);
    els.mobileBackdrop.classList.toggle("is-open", open);
    els.mobileDrawer.setAttribute("aria-hidden", String(!open));
    els.mobileBackdrop.setAttribute("aria-hidden", String(!open));
    els.mobileMenuOpen.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  function setCartDrawer(open) {
    els.cartDrawer.classList.toggle("is-open", open);
    els.cartBackdrop.classList.toggle("is-open", open);
    els.cartDrawer.setAttribute("aria-hidden", String(!open));
    els.cartBackdrop.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  function openLightbox(index) {
    state.lightboxIndex = (index + GALLERY.length) % GALLERY.length;
    const item = GALLERY[state.lightboxIndex];
    els.lightboxImg.src = item.src;
    els.lightboxImg.alt = item.title;
    els.lightboxCaption.textContent = `${item.title} — ${item.category}`;
    els.lightbox.classList.add("is-open");
    els.lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    els.lightbox.classList.remove("is-open");
    els.lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function setupScrollBehaviors() {
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-revealed"));
    }

    const sections = ["home", "about", "menu", "gallery", "location"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          els.header.classList.toggle("is-scrolled", y > 24);
          els.backToTopBtn.classList.toggle("is-visible", y > 520);

          let activeId = "home";
          sections.forEach((sec) => {
            if (y >= sec.offsetTop - 130) activeId = sec.id;
          });
          els.navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${activeId}`);
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* ========================================================================
     Event Delegation & Listeners
     ======================================================================== */
  function bindEvents() {
    let searchTimer = null;
    els.menuSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      els.menuSearchClear.hidden = state.searchQuery.length === 0;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(renderMenuGrid, 90);
    });

    els.menuSearchClear.addEventListener("click", () => {
      state.searchQuery = "";
      els.menuSearchInput.value = "";
      els.menuSearchClear.hidden = true;
      renderMenuGrid();
      els.menuSearchInput.focus();
    });

    els.resetMenuBtn.addEventListener("click", () => jumpToMenuCategory("all"));

    els.menuTabs.addEventListener("click", (e) => {
      const tab = e.target.closest(".menu-tab");
      if (!tab) return;
      state.activeCategory = tab.getAttribute("data-cat");
      renderMenuTabs();
      renderMenuGrid();
    });

    els.footerCategoryLinks.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-footer-cat]");
      if (btn) jumpToMenuCategory(btn.getAttribute("data-footer-cat"));
    });

    document.addEventListener("click", (e) => {
      const heroAdd = e.target.closest("[data-hero-add]");
      if (heroAdd) {
        const id = heroAdd.getAttribute("data-hero-add");
        const item = ITEM_MAP.get(id);
        if (item) {
          const size = item.sizes ? (state.pizzaSizes[id] || "M") : null;
          updateCartQty(id, size, 1);
          showToast(`Added ${item.name}${size ? ` (${size})` : ""}`);
        }
        return;
      }

      const heroExplore = e.target.closest("[data-hero-explore]");
      if (heroExplore) {
        jumpToMenuCategory("all");
        return;
      }

      const quickAdd = e.target.closest("[data-quick-add]");
      if (quickAdd) {
        const id = quickAdd.getAttribute("data-quick-add");
        const item = ITEM_MAP.get(id);
        if (item) {
          const size = item.sizes ? (state.pizzaSizes[id] || "M") : null;
          updateCartQty(id, size, 1);
          showToast(`Added ${item.name}${size ? ` (${size})` : ""} to your order`);
        }
        return;
      }

      const jumpCat = e.target.closest("[data-jump-cat]");
      if (jumpCat) {
        jumpToMenuCategory(jumpCat.getAttribute("data-jump-cat"));
        return;
      }

      const sizeBtn = e.target.closest("[data-pizza-id][data-size]");
      if (sizeBtn) {
        const pizzaId = sizeBtn.getAttribute("data-pizza-id");
        state.pizzaSizes[pizzaId] = sizeBtn.getAttribute("data-size");
        updateCardInPlace(pizzaId);
        renderSpecials();
        return;
      }

      const addBtn = e.target.closest("[data-add-item]");
      if (addBtn) {
        const itemId = addBtn.getAttribute("data-add-item");
        const size = addBtn.getAttribute("data-size") || null;
        const item = ITEM_MAP.get(itemId);
        updateCartQty(itemId, size, 1);
        if (item) showToast(`Added ${item.name}${size ? ` (${size})` : ""}`);
        return;
      }

      const qtyBtn = e.target.closest("[data-qty-delta]");
      if (qtyBtn) {
        const itemId = qtyBtn.getAttribute("data-item-id");
        const size = qtyBtn.getAttribute("data-size") || null;
        updateCartQty(itemId, size, Number(qtyBtn.getAttribute("data-qty-delta")));
      }
    });

    els.navCartBtn.addEventListener("click", () => setCartDrawer(true));
    els.cartCloseBtn.addEventListener("click", () => setCartDrawer(false));
    els.cartBackdrop.addEventListener("click", () => setCartDrawer(false));
    els.clearCartInlineBtn.addEventListener("click", () => {
      state.cart = {};
      saveCart();
      renderCartUI();
      renderMenuGrid();
      showToast("Order basket cleared");
    });

    els.inlineWhatsappCheckout.addEventListener("click", openWhatsAppOrder);
    els.drawerWhatsappCheckout.addEventListener("click", openWhatsAppOrder);
    els.sectionWhatsappOrderBtn.addEventListener("click", openWhatsAppOrder);
    els.floatingWhatsappBtn.addEventListener("click", openWhatsAppOrder);

    if (els.backendOrderForm) {
      els.backendOrderForm.addEventListener("submit", handleBackendOrderSubmit);
    }
    if (els.inquiryForm) {
      els.inquiryForm.addEventListener("submit", handleInquirySubmit);
    }
    if (els.mobileBarBtn) {
      els.mobileBarBtn.addEventListener("click", () => setCartDrawer(true));
    }
    document.addEventListener("click", (e) => {
      const recBtn = e.target.closest("[data-whatsapp-receipt]");
      if (recBtn) {
        const orderId = recBtn.getAttribute("data-whatsapp-receipt");
        const { entries, subtotal } = getCartEntries();
        const lines = entries.map(({ item, size, qty, lineTotal }) => `- ${item.name}${size ? ` (${size})` : ""} x ${qty} = ₹${lineTotal}`);
        const name = els.orderCustomerName.value.trim();
        const addr = els.orderDeliveryAddress.value.trim();
        const msg = `Hello Desi & Delicious!\nOrder Ref: #${orderId}\nName: ${name}${addr ? `\nAddress: ${addr}` : ""}\n\n${lines.join("\n")}\n\nTotal: ₹${subtotal}\nPlease confirm!`;
        window.open(`https://wa.me/${CONFIG.phones[0].whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
      }
    });

    els.mobileMenuOpen.addEventListener("click", () => setMobileDrawer(true));
    els.mobileMenuClose.addEventListener("click", () => setMobileDrawer(false));
    els.mobileBackdrop.addEventListener("click", () => setMobileDrawer(false));
    document.querySelectorAll(".mobile-nav-item").forEach((item) => {
      item.addEventListener("click", () => setMobileDrawer(false));
    });

    els.lightboxClose.addEventListener("click", closeLightbox);
    els.lightboxPrev.addEventListener("click", () => openLightbox(state.lightboxIndex - 1));
    els.lightboxNext.addEventListener("click", () => openLightbox(state.lightboxIndex + 1));
    els.lightbox.addEventListener("click", (e) => {
      if (e.target === els.lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (els.lightbox.classList.contains("is-open")) closeLightbox();
        if (els.cartDrawer.classList.contains("is-open")) setCartDrawer(false);
        if (els.mobileDrawer.classList.contains("is-open")) setMobileDrawer(false);
      } else if (els.lightbox.classList.contains("is-open")) {
        if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
        if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
      }
    });

    els.backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  async function syncWithBackendCMS() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("/api/menu", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) return;

      if (data.config) CONFIG = data.config;
      if (Array.isArray(data.heroSlides) && data.heroSlides.length > 0) HERO_SLIDES = data.heroSlides;
      CATEGORIES = data.categories;
      MENU_ITEMS = data.items;
      if (Array.isArray(data.cravings)) CRAVINGS = data.cravings;
      if (Array.isArray(data.specialDishIds)) SPECIAL_IDS = data.specialDishIds;
      if (Array.isArray(data.gallery)) GALLERY = data.gallery;

      CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));
      ITEM_MAP = new Map(MENU_ITEMS.map((item) => [item.id, item]));
      MENU_ITEMS.forEach((item) => {
        if (item.sizes && !state.pizzaSizes[item.id]) state.pizzaSizes[item.id] = "M";
      });

      if (state.activeCategory !== "all" && !CATEGORY_MAP.has(state.activeCategory)) {
        state.activeCategory = CATEGORIES[0]?.id || "all";
      }

      renderHeroCarousel();
      renderCravings();
      renderMenuTabs();
      renderMenuGrid();
      renderSpecials();
      renderGallery();
      renderFooterCategories();
      renderCartUI();
    } catch {
      // Keep static fallback if backend unreachable
    }
  }

  function init() {
    renderHeroCarousel();
    renderCravings();
    renderMenuTabs();
    renderMenuGrid();
    renderSpecials();
    renderGallery();
    renderFooterCategories();
    renderCartUI();
    bindEvents();
    setupScrollBehaviors();
    syncWithBackendCMS();
  }

  init();
})();
