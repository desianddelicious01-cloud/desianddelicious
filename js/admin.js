(function () {
  "use strict";

  const TOKEN_KEY = "dd_admin_session_token";
  const admState = {
    token: sessionStorage.getItem(TOKEN_KEY) || "",
    menu: null,
    orders: [],
    inquiries: [],
    images: [],
    activeTab: "overview"
  };

  const els = {
    loginScreen: document.getElementById("loginScreen"),
    adminDashboard: document.getElementById("adminDashboard"),
    adminLoginForm: document.getElementById("adminLoginForm"),
    adminPasswordInput: document.getElementById("adminPasswordInput"),
    togglePwVis: document.getElementById("togglePwVis"),
    loginErrorMsg: document.getElementById("loginErrorMsg"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    refreshAdminBtn: document.getElementById("refreshAdminBtn"),
    overviewStats: document.getElementById("overviewStats"),
    overviewRecentOrders: document.getElementById("overviewRecentOrders"),
    admMenuSearch: document.getElementById("admMenuSearch"),
    admMenuCatFilter: document.getElementById("admMenuCatFilter"),
    admMenuTableBody: document.getElementById("admMenuTableBody"),
    admCatTableBody: document.getElementById("admCatTableBody"),
    openNewDishBtn: document.getElementById("openNewDishBtn"),
    openNewCategoryBtn: document.getElementById("openNewCategoryBtn"),
    imageUploadInput: document.getElementById("imageUploadInput"),
    uploadImageBtn: document.getElementById("uploadImageBtn"),
    admImageLibrary: document.getElementById("admImageLibrary"),
    admImgCountBadge: document.getElementById("admImgCountBadge"),
    admHeroSlidesList: document.getElementById("admHeroSlidesList"),
    addHeroSlideBtn: document.getElementById("addHeroSlideBtn"),
    saveHeroSlidesBtn: document.getElementById("saveHeroSlidesBtn"),
    admSpecialsPicker: document.getElementById("admSpecialsPicker"),
    saveSpecialsBtn: document.getElementById("saveSpecialsBtn"),
    admGalleryList: document.getElementById("admGalleryList"),
    addGalleryItemBtn: document.getElementById("addGalleryItemBtn"),
    saveGalleryBtn: document.getElementById("saveGalleryBtn"),
    admOrdersContainer: document.getElementById("admOrdersContainer"),
    admInquiriesContainer: document.getElementById("admInquiriesContainer"),
    admConfigForm: document.getElementById("admConfigForm"),
    admChangePwForm: document.getElementById("admChangePwForm"),
    dishModalBackdrop: document.getElementById("dishModalBackdrop"),
    dishModalTitle: document.getElementById("dishModalTitle"),
    closeDishModalBtn: document.getElementById("closeDishModalBtn"),
    dishForm: document.getElementById("dishForm"),
    dishIdInput: document.getElementById("dishIdInput"),
    dishNameInput: document.getElementById("dishNameInput"),
    dishCategoryInput: document.getElementById("dishCategoryInput"),
    dishPricingType: document.getElementById("dishPricingType"),
    singlePriceRow: document.getElementById("singlePriceRow"),
    pizzaPriceRow: document.getElementById("pizzaPriceRow"),
    dishPriceInput: document.getElementById("dishPriceInput"),
    dishPriceMInput: document.getElementById("dishPriceMInput"),
    dishPriceLInput: document.getElementById("dishPriceLInput"),
    dishDescInput: document.getElementById("dishDescInput"),
    dishImageSelect: document.getElementById("dishImageSelect"),
    dishImagePreview: document.getElementById("dishImagePreview"),
    catModalBackdrop: document.getElementById("catModalBackdrop"),
    catModalTitle: document.getElementById("catModalTitle"),
    closeCatModalBtn: document.getElementById("closeCatModalBtn"),
    catForm: document.getElementById("catForm"),
    catIdInput: document.getElementById("catIdInput"),
    catNameInput: document.getElementById("catNameInput"),
    catDescInput: document.getElementById("catDescInput"),
    catImageSelect: document.getElementById("catImageSelect"),
    admToast: document.getElementById("admToast")
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function toast(msg) {
    els.admToast.textContent = msg;
    els.admToast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.admToast.classList.remove("is-visible"), 2400);
  }

  async function api(url, opts = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (admState.token) headers["X-Admin-Token"] = admState.token;
    const res = await fetch(url, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && url !== "/api/admin/login") {
      showLogin();
      throw new Error("Session expired. Please unlock again.");
    }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function showLogin() {
    admState.token = "";
    sessionStorage.removeItem(TOKEN_KEY);
    els.adminDashboard.hidden = true;
    els.loginScreen.hidden = false;
  }

  function showDashboard() {
    els.loginScreen.hidden = true;
    els.adminDashboard.hidden = false;
  }

  async function checkSession() {
    if (window.location.protocol === "file:") {
      els.loginErrorMsg.textContent = "Please open via http://localhost:5500/admin (run start-server.bat) to use the protected Admin backend.";
      els.loginErrorMsg.hidden = false;
      return;
    }
    try {
      const res = await api("/api/admin/session");
      if (res.authenticated) {
        showDashboard();
        await loadAllAdminData();
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  }

  async function loadAllAdminData() {
    const [overview, imgs] = await Promise.all([
      api("/api/admin/overview"),
      api("/api/admin/images")
    ]);
    admState.menu = overview.menu;
    admState.orders = (overview.orders || []).slice().reverse();
    admState.inquiries = (overview.inquiries || []).slice().reverse();
    admState.images = imgs.images || [];
    renderAll();
  }

  function switchTab(tabName) {
    admState.activeTab = tabName;
    document.querySelectorAll(".admin-tab").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === tabName);
    });
    document.querySelectorAll(".panel-section").forEach((sec) => {
      sec.hidden = sec.id !== `tab-${tabName}`;
    });
  }

  function buildImageOptionsHtml(selectedPath) {
    return admState.images.map((img) => {
      const sel = img.path === selectedPath ? "selected" : "";
      return `<option value="${esc(img.path)}" ${sel}>${esc(img.name)} (${img.width}x${img.height})</option>`;
    }).join("");
  }

  function renderAll() {
    if (!admState.menu) return;
    renderOverview();
    renderMenuManager();
    renderImageLibrary();
    renderShowcaseEditors();
    renderOrdersAndInquiries();
    renderSettingsForm();
  }

  function renderOverview() {
    const m = admState.menu;
    const pendingCount = admState.orders.filter((o) => o.status && o.status.includes("Pending")).length;
    const totalRevenue = admState.orders.reduce((sum, o) => sum + (Number(o.subtotal) || 0), 0);

    els.overviewStats.innerHTML = `
      <div class="stat-card"><div class="stat-label">Menu Dishes</div><div class="stat-value">${m.items.length}</div></div>
      <div class="stat-card"><div class="stat-label">Categories</div><div class="stat-value">${m.categories.length}</div></div>
      <div class="stat-card"><div class="stat-label">Food Photos</div><div class="stat-value">${admState.images.length}</div></div>
      <div class="stat-card"><div class="stat-label">Total Orders</div><div class="stat-value">${admState.orders.length}</div></div>
      <div class="stat-card"><div class="stat-label">Pending Orders</div><div class="stat-value">${pendingCount}</div></div>
      <div class="stat-card"><div class="stat-label">Order Volume</div><div class="stat-value">₹${totalRevenue}</div></div>
    `;

    const recent = admState.orders.slice(0, 5);
    if (recent.length === 0) {
      els.overviewRecentOrders.innerHTML = `<p style="color:var(--text-muted); margin:0;">No customer orders logged yet.</p>`;
      return;
    }
    els.overviewRecentOrders.innerHTML = `
      <table class="adm-table">
        <thead><tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          ${recent.map((o) => `
            <tr>
              <td><strong>${esc(o.orderId)}</strong></td>
              <td>${esc(o.customerName)} (${esc(o.customerPhone)})</td>
              <td><strong>₹${esc(o.subtotal)}</strong></td>
              <td>${esc(o.status)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  function renderMenuManager() {
    const cats = admState.menu.categories;
    const catMap = new Map(cats.map((c) => [c.id, c.name]));

    const currentFilter = els.admMenuCatFilter.value || "all";
    els.admMenuCatFilter.innerHTML = `<option value="all">All Categories (${admState.menu.items.length})</option>` +
      cats.map((c) => `<option value="${esc(c.id)}" ${c.id === currentFilter ? "selected" : ""}>${esc(c.name)}</option>`).join("");

    const q = (els.admMenuSearch.value || "").trim().toLowerCase();
    const filterCat = els.admMenuCatFilter.value || "all";

    const filtered = admState.menu.items.filter((it) => {
      if (filterCat !== "all" && it.categoryId !== filterCat) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || (it.description || "").toLowerCase().includes(q);
    });

    els.admMenuTableBody.innerHTML = filtered.map((it) => {
      const priceDisplay = it.sizes ? `M: ₹${it.sizes.M} / L: ₹${it.sizes.L}` : `₹${it.price}`;
      return `
        <tr>
          <td><img src="${esc(it.image)}" alt="" class="thumb-sm" /></td>
          <td>
            <strong>${esc(it.name)}</strong>
            ${it.description ? `<div style="font-size:0.74rem;color:var(--text-muted);">${esc(it.description)}</div>` : ""}
          </td>
          <td>${esc(catMap.get(it.categoryId) || it.categoryId)}</td>
          <td><strong>${esc(priceDisplay)}</strong></td>
          <td>
            <div style="display:flex;gap:0.4rem;">
              <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-edit-dish="${esc(it.id)}">Edit</button>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-dish="${esc(it.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    els.admCatTableBody.innerHTML = cats.map((c) => {
      const count = admState.menu.items.filter((i) => i.categoryId === c.id).length;
      return `
        <tr>
          <td><img src="${esc(c.image)}" alt="" class="thumb-sm" /></td>
          <td><strong>${esc(c.name)}</strong></td>
          <td style="font-size:0.8rem;color:var(--text-muted);">${esc(c.shortDesc)}</td>
          <td>${count}</td>
          <td>
            <div style="display:flex;gap:0.4rem;">
              <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-edit-cat="${esc(c.id)}">Edit</button>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-cat="${esc(c.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderImageLibrary() {
    els.admImgCountBadge.textContent = `${admState.images.length} images in assets/images/`;
    els.admImageLibrary.innerHTML = admState.images.map((img) => `
      <div class="img-lib-card">
        <img src="${esc(img.path)}" alt="${esc(img.name)}" loading="lazy" />
        <div class="img-lib-meta">
          <strong style="word-break:break-all; color:var(--navy);">${esc(img.name)}</strong>
          <span style="color:var(--text-muted);">${img.width}×${img.height}px &bull; ${img.sizeKB} KB</span>
          <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-copy-path="${esc(img.path)}">Copy Path</button>
        </div>
      </div>
    `).join("");
  }

  function renderShowcaseEditors() {
    const slides = admState.menu.heroSlides || [];
    els.admHeroSlidesList.innerHTML = slides.map((s, idx) => `
      <div class="form-grid-2" style="padding:0.85rem; background:var(--bg-primary); border:1px solid var(--gold-soft); border-radius:0.85rem;" data-hero-row="${idx}">
        <div class="field-group">
          <label class="field-label">Title</label>
          <input type="text" class="adm-input hero-f-title" value="${esc(s.title)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Badge</label>
          <input type="text" class="adm-input hero-f-badge" value="${esc(s.badge)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Price Label</label>
          <input type="text" class="adm-input hero-f-price" value="${esc(s.priceLabel)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Slide Image</label>
          <select class="adm-select hero-f-src">${buildImageOptionsHtml(s.src)}</select>
        </div>
        <div class="field-group">
          <label class="field-label">Quick-Add Dish (optional)</label>
          <select class="adm-select hero-f-item">
            <option value="">None (View Menu)</option>
            ${admState.menu.items.map((it) => `<option value="${esc(it.id)}" ${it.id === s.itemId ? "selected" : ""}>${esc(it.name)}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;align-items:flex-end;justify-content:flex-end;">
          <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-remove-hero="${idx}">Remove Slide</button>
        </div>
      </div>
    `).join("");

    const selectedSpecials = new Set(admState.menu.specialDishIds || []);
    els.admSpecialsPicker.innerHTML = admState.menu.items.map((it) => `
      <label class="special-pick-item">
        <input type="checkbox" value="${esc(it.id)}" ${selectedSpecials.has(it.id) ? "checked" : ""} />
        <span>${esc(it.name)}</span>
      </label>
    `).join("");

    const gal = admState.menu.gallery || [];
    els.admGalleryList.innerHTML = gal.map((g, idx) => `
      <div class="form-grid-2" style="padding:0.85rem; background:var(--bg-primary); border:1px solid var(--gold-soft); border-radius:0.85rem;" data-gal-row="${idx}">
        <div class="field-group">
          <label class="field-label">Photo Title</label>
          <input type="text" class="adm-input gal-f-title" value="${esc(g.title)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Category Tag</label>
          <input type="text" class="adm-input gal-f-cat" value="${esc(g.category)}" />
        </div>
        <div class="field-group">
          <label class="field-label">Image File</label>
          <select class="adm-select gal-f-src">${buildImageOptionsHtml(g.src)}</select>
        </div>
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:0.5rem;">
          <label style="display:inline-flex;align-items:center;gap:0.4rem;font-size:0.82rem;font-weight:600;">
            <input type="checkbox" class="gal-f-tall" ${g.tall ? "checked" : ""} /> Tall Pinterest Pin
          </label>
          <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-remove-gal="${idx}">Remove</button>
        </div>
      </div>
    `).join("");
  }

  function renderOrdersAndInquiries() {
    if (admState.orders.length === 0) {
      els.admOrdersContainer.innerHTML = `<p style="color:var(--text-muted); margin:0;">No orders placed yet.</p>`;
    } else {
      const statuses = ["Pending Kitchen Confirmation", "Preparing", "Out for Delivery", "Completed", "Cancelled"];
      els.admOrdersContainer.innerHTML = `
        <table class="adm-table">
          <thead>
            <tr><th>Order Ref</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${admState.orders.map((o) => `
              <tr>
                <td><strong>${esc(o.orderId)}</strong><div style="font-size:0.72rem;color:var(--text-muted);">${esc((o.createdAt || "").slice(0, 16).replace("T", " "))}</div></td>
                <td>
                  <strong>${esc(o.customerName)}</strong><br />
                  <span>${esc(o.customerPhone)}</span>
                  ${o.deliveryAddress ? `<div style="font-size:0.74rem;color:var(--text-muted);">${esc(o.deliveryAddress)}</div>` : ""}
                </td>
                <td style="font-size:0.78rem;">
                  ${(o.items || []).map((i) => `${esc(i.name)}${i.size ? ` (${i.size})` : ""} × ${i.qty}`).join("<br />")}
                </td>
                <td><strong>₹${esc(o.subtotal)}</strong><div style="font-size:0.72rem;color:var(--veg-green);">${o.freeDelivery ? "Free Delivery" : "Standard"}</div></td>
                <td>
                  <select class="adm-select" data-order-status="${esc(o.orderId)}" style="min-width:190px;">
                    ${statuses.map((st) => `<option value="${esc(st)}" ${o.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
                  </select>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    if (admState.inquiries.length === 0) {
      els.admInquiriesContainer.innerHTML = `<p style="color:var(--text-muted); margin:0;">No customer inquiries yet.</p>`;
    } else {
      els.admInquiriesContainer.innerHTML = `
        <table class="adm-table">
          <thead><tr><th>ID</th><th>Name &amp; Phone</th><th>Message</th><th>Action</th></tr></thead>
          <tbody>
            ${admState.inquiries.map((q) => `
              <tr>
                <td><strong>${esc(q.inquiryId)}</strong></td>
                <td><strong>${esc(q.name)}</strong><br /><span>${esc(q.phone)}</span></td>
                <td>${esc(q.message)}</td>
                <td><button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-inq="${esc(q.inquiryId)}">Dismiss</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
  }

  function renderSettingsForm() {
    const c = admState.menu.config;
    document.getElementById("cfgBrandName").value = c.brandName || "";
    document.getElementById("cfgTagline").value = c.tagline || "";
    document.getElementById("cfgHours").value = c.hours || "";
    document.getElementById("cfgThreshold").value = c.freeDeliveryThreshold ?? 150;
    document.getElementById("cfgPhone1").value = c.phones?.[0]?.display || "";
    document.getElementById("cfgPhone2").value = c.phones?.[1]?.display || "";
    document.getElementById("cfgInstagram").value = c.instagram?.handle || "";
    document.getElementById("cfgAddress").value = c.location?.fullAddress || "";
  }

  function openDishModal(dishId) {
    const isEdit = Boolean(dishId);
    const dish = isEdit ? admState.menu.items.find((i) => i.id === dishId) : null;
    els.dishModalTitle.textContent = isEdit ? `Edit: ${dish.name}` : "Add New Dish";
    els.dishCategoryInput.innerHTML = admState.menu.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
    els.dishImageSelect.innerHTML = buildImageOptionsHtml(dish ? dish.image : (admState.images[0]?.path || ""));

    if (dish) {
      els.dishIdInput.value = dish.id;
      els.dishNameInput.value = dish.name;
      els.dishCategoryInput.value = dish.categoryId;
      els.dishDescInput.value = dish.description || "";
      const isPizza = Boolean(dish.sizes);
      els.dishPricingType.value = isPizza ? "pizza" : "single";
      els.singlePriceRow.hidden = isPizza;
      els.pizzaPriceRow.hidden = !isPizza;
      els.dishPriceInput.value = dish.price || "";
      els.dishPriceMInput.value = dish.sizes?.M || "";
      els.dishPriceLInput.value = dish.sizes?.L || "";
      els.dishImagePreview.src = dish.image;
    } else {
      els.dishIdInput.value = "";
      els.dishNameInput.value = "";
      els.dishDescInput.value = "";
      els.dishPricingType.value = "single";
      els.singlePriceRow.hidden = false;
      els.pizzaPriceRow.hidden = true;
      els.dishPriceInput.value = "";
      els.dishPriceMInput.value = "";
      els.dishPriceLInput.value = "";
      els.dishImagePreview.src = els.dishImageSelect.value;
    }
    els.dishModalBackdrop.hidden = false;
  }

  function openCatModal(catId) {
    const cat = catId ? admState.menu.categories.find((c) => c.id === catId) : null;
    els.catModalTitle.textContent = cat ? `Edit Category: ${cat.name}` : "Add New Category";
    els.catImageSelect.innerHTML = buildImageOptionsHtml(cat ? cat.image : (admState.images[0]?.path || ""));
    els.catIdInput.value = cat ? cat.id : "";
    els.catNameInput.value = cat ? cat.name : "";
    els.catDescInput.value = cat ? cat.shortDesc : "";
    els.catModalBackdrop.hidden = false;
  }

  function bindEvents() {
    els.togglePwVis.addEventListener("click", () => {
      const show = els.adminPasswordInput.type === "password";
      els.adminPasswordInput.type = show ? "text" : "password";
      els.togglePwVis.textContent = show ? "Hide" : "Show";
    });

    els.adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      els.loginErrorMsg.hidden = true;
      els.loginSubmitBtn.disabled = true;
      els.loginSubmitBtn.textContent = "Verifying...";
      try {
        const res = await api("/api/admin/login", {
          method: "POST",
          body: JSON.stringify({ password: els.adminPasswordInput.value })
        });
        admState.token = res.token;
        sessionStorage.setItem(TOKEN_KEY, res.token);
        els.adminPasswordInput.value = "";
        showDashboard();
        await loadAllAdminData();
        toast("Welcome to D&D Admin Studio");
      } catch (err) {
        els.loginErrorMsg.textContent = err.message || "Incorrect password.";
        els.loginErrorMsg.hidden = false;
      } finally {
        els.loginSubmitBtn.disabled = false;
        els.loginSubmitBtn.textContent = "Unlock Admin Panel";
      }
    });

    els.logoutBtn.addEventListener("click", async () => {
      try { await api("/api/admin/logout", { method: "POST" }); } catch {}
      showLogin();
    });

    els.refreshAdminBtn.addEventListener("click", async () => {
      await loadAllAdminData();
      toast("Data refreshed");
    });

    document.addEventListener("click", async (e) => {
      const tabBtn = e.target.closest(".admin-tab[data-tab]");
      if (tabBtn) { switchTab(tabBtn.getAttribute("data-tab")); return; }

      const gotoBtn = e.target.closest("[data-goto-tab]");
      if (gotoBtn) { switchTab(gotoBtn.getAttribute("data-goto-tab")); return; }

      const editDish = e.target.closest("[data-edit-dish]");
      if (editDish) { openDishModal(editDish.getAttribute("data-edit-dish")); return; }

      const delDish = e.target.closest("[data-del-dish]");
      if (delDish) {
        const id = delDish.getAttribute("data-del-dish");
        if (!window.confirm("Delete this dish from the menu?")) return;
        await api(`/api/admin/menu/item?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadAllAdminData();
        toast("Dish deleted");
        return;
      }

      const editCat = e.target.closest("[data-edit-cat]");
      if (editCat) { openCatModal(editCat.getAttribute("data-edit-cat")); return; }

      const delCat = e.target.closest("[data-del-cat]");
      if (delCat) {
        const cid = delCat.getAttribute("data-del-cat");
        if (!window.confirm("Delete this empty category?")) return;
        try {
          await api(`/api/admin/menu/category?id=${encodeURIComponent(cid)}`, { method: "DELETE" });
          await loadAllAdminData();
          toast("Category deleted");
        } catch (err) { toast(err.message); }
        return;
      }

      const copyBtn = e.target.closest("[data-copy-path]");
      if (copyBtn) {
        const p = copyBtn.getAttribute("data-copy-path");
        navigator.clipboard?.writeText(p);
        toast(`Copied: ${p}`);
        return;
      }

      const remHero = e.target.closest("[data-remove-hero]");
      if (remHero) {
        admState.menu.heroSlides.splice(Number(remHero.getAttribute("data-remove-hero")), 1);
        renderShowcaseEditors();
        return;
      }

      const remGal = e.target.closest("[data-remove-gal]");
      if (remGal) {
        admState.menu.gallery.splice(Number(remGal.getAttribute("data-remove-gal")), 1);
        renderShowcaseEditors();
        return;
      }

      const delInq = e.target.closest("[data-del-inq]");
      if (delInq) {
        await api(`/api/admin/inquiries?id=${encodeURIComponent(delInq.getAttribute("data-del-inq"))}`, { method: "DELETE" });
        await loadAllAdminData();
        toast("Inquiry dismissed");
      }
    });

    els.admMenuSearch.addEventListener("input", renderMenuManager);
    els.admMenuCatFilter.addEventListener("change", renderMenuManager);
    els.openNewDishBtn.addEventListener("click", () => openDishModal(null));
    els.openNewCategoryBtn.addEventListener("click", () => openCatModal(null));
    els.closeDishModalBtn.addEventListener("click", () => { els.dishModalBackdrop.hidden = true; });
    els.closeCatModalBtn.addEventListener("click", () => { els.catModalBackdrop.hidden = true; });

    els.dishPricingType.addEventListener("change", () => {
      const isPizza = els.dishPricingType.value === "pizza";
      els.singlePriceRow.hidden = isPizza;
      els.pizzaPriceRow.hidden = !isPizza;
    });

    els.dishImageSelect.addEventListener("change", () => {
      els.dishImagePreview.src = els.dishImageSelect.value;
    });

    els.dishForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const isPizza = els.dishPricingType.value === "pizza";
      const payload = {
        id: els.dishIdInput.value || undefined,
        name: els.dishNameInput.value.trim(),
        categoryId: els.dishCategoryInput.value,
        description: els.dishDescInput.value.trim(),
        image: els.dishImageSelect.value
      };
      if (isPizza) {
        payload.sizes = { M: Number(els.dishPriceMInput.value), L: Number(els.dishPriceLInput.value) };
      } else {
        payload.price = Number(els.dishPriceInput.value);
      }
      try {
        await api("/api/admin/menu/item", { method: "POST", body: JSON.stringify(payload) });
        els.dishModalBackdrop.hidden = true;
        await loadAllAdminData();
        toast("Dish saved & published live!");
      } catch (err) { toast(err.message); }
    });

    els.catForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/admin/menu/category", {
          method: "POST",
          body: JSON.stringify({
            id: els.catIdInput.value || undefined,
            name: els.catNameInput.value.trim(),
            shortDesc: els.catDescInput.value.trim(),
            image: els.catImageSelect.value
          })
        });
        els.catModalBackdrop.hidden = true;
        await loadAllAdminData();
        toast("Category saved!");
      } catch (err) { toast(err.message); }
    });

    els.uploadImageBtn.addEventListener("click", async () => {
      const file = els.imageUploadInput.files?.[0];
      if (!file) { toast("Please select an image file first"); return; }
      if (file.size > 4 * 1024 * 1024) { toast("Image must be under 4 MB"); return; }
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          els.uploadImageBtn.disabled = true;
          els.uploadImageBtn.textContent = "Uploading...";
          const res = await api("/api/admin/upload-image", {
            method: "POST",
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
          });
          els.imageUploadInput.value = "";
          await loadAllAdminData();
          toast(`Uploaded ${res.name}!`);
        } catch (err) {
          toast(err.message);
        } finally {
          els.uploadImageBtn.disabled = false;
          els.uploadImageBtn.textContent = "Upload to Gallery";
        }
      };
      reader.readAsDataURL(file);
    });

    els.addHeroSlideBtn.addEventListener("click", () => {
      admState.menu.heroSlides.push({
        title: "New Featured Dish",
        badge: "100% Pure Veg",
        priceLabel: "₹100",
        src: admState.images[0]?.path || "assets/images/hero-feast.jpg",
        itemId: null,
        targetCategory: "all"
      });
      renderShowcaseEditors();
    });

    els.saveHeroSlidesBtn.addEventListener("click", async () => {
      const rows = Array.from(els.admHeroSlidesList.querySelectorAll("[data-hero-row]"));
      const heroSlides = rows.map((row) => ({
        title: row.querySelector(".hero-f-title").value.trim(),
        badge: row.querySelector(".hero-f-badge").value.trim(),
        priceLabel: row.querySelector(".hero-f-price").value.trim(),
        src: row.querySelector(".hero-f-src").value,
        itemId: row.querySelector(".hero-f-item").value || null,
        targetCategory: "all"
      }));
      await api("/api/admin/hero", { method: "PUT", body: JSON.stringify({ heroSlides }) });
      await loadAllAdminData();
      toast("Hero carousel updated live!");
    });

    els.saveSpecialsBtn.addEventListener("click", async () => {
      const checked = Array.from(els.admSpecialsPicker.querySelectorAll("input:checked")).map((i) => i.value);
      await api("/api/admin/specials", { method: "PUT", body: JSON.stringify({ specialDishIds: checked }) });
      await loadAllAdminData();
      toast("Special dishes updated!");
    });

    els.addGalleryItemBtn.addEventListener("click", () => {
      admState.menu.gallery.push({
        title: "Delicious Veg Dish",
        category: "Cafe",
        src: admState.images[0]?.path || "assets/images/hero-feast.jpg",
        tall: false
      });
      renderShowcaseEditors();
    });

    els.saveGalleryBtn.addEventListener("click", async () => {
      const rows = Array.from(els.admGalleryList.querySelectorAll("[data-gal-row]"));
      const gallery = rows.map((row) => ({
        title: row.querySelector(".gal-f-title").value.trim(),
        category: row.querySelector(".gal-f-cat").value.trim(),
        src: row.querySelector(".gal-f-src").value,
        tall: row.querySelector(".gal-f-tall").checked
      }));
      await api("/api/admin/gallery", { method: "PUT", body: JSON.stringify({ gallery }) });
      await loadAllAdminData();
      toast("Food Gallery updated!");
    });

    document.addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-order-status]");
      if (sel) {
        await api("/api/admin/orders", {
          method: "PUT",
          body: JSON.stringify({ orderId: sel.getAttribute("data-order-status"), status: sel.value })
        });
        await loadAllAdminData();
        toast("Order status updated");
      }
    });

    els.admConfigForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await api("/api/admin/config", {
        method: "PUT",
        body: JSON.stringify({
          brandName: document.getElementById("cfgBrandName").value.trim(),
          tagline: document.getElementById("cfgTagline").value.trim(),
          hours: document.getElementById("cfgHours").value.trim(),
          freeDeliveryThreshold: Number(document.getElementById("cfgThreshold").value),
          phone1: document.getElementById("cfgPhone1").value.trim(),
          phone2: document.getElementById("cfgPhone2").value.trim(),
          instagramHandle: document.getElementById("cfgInstagram").value.trim(),
          address: document.getElementById("cfgAddress").value.trim()
        })
      });
      await loadAllAdminData();
      toast("Brand & delivery settings saved!");
    });

    els.admChangePwForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/admin/change-password", {
          method: "POST",
          body: JSON.stringify({
            currentPassword: document.getElementById("pwCurrent").value,
            newPassword: document.getElementById("pwNew").value
          })
        });
        els.admChangePwForm.reset();
        toast("Private admin password updated!");
      } catch (err) { toast(err.message); }
    });
  }

  bindEvents();
  checkSession();
})();
