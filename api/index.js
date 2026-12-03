const crypto = require("crypto");
const path = require("path");
const { put, list, del } = require("@vercel/blob");
const BUNDLED_MENU = require("../data/menu.json");

const DATA_PREFIX = "dd-cms/";
const UPLOADS_PREFIX = "dd-uploads/";
const BUNDLED_IMAGE_FILES = [
  "cat-breakfast.jpg",
  "cat-burger-fries.jpg",
  "cat-chinese-combo.jpg",
  "cat-fried-rice.jpg",
  "cat-maggi.jpg",
  "cat-noodles.jpg",
  "cat-pasta.jpg",
  "cat-pizza.jpg",
  "cat-sandwich.jpg",
  "cat-south-indian.jpg",
  "cat-wraps.jpg",
  "dd-logo.jpg",
  "dish-chana-bhatura.jpg",
  "dish-dosa-brass.jpg",
  "dish-dosa-paper.jpg",
  "dish-hakka-noodles.jpg",
  "dish-idli-sambar.jpg",
  "dish-paratha.jpg",
  "dish-pasta-mix.jpg",
  "dish-pasta-red.jpg",
  "dish-pizza-cheese.jpg",
  "dish-pizza-overhead.jpg",
  "dish-pizza-slice.jpg",
  "dish-poha.jpg",
  "dish-sandwich-club.jpg",
  "dish-uttapam.jpg",
  "hero-feast.jpg"
];

function getSecretKey() {
  const raw = process.env.ADMIN_SESSION_SECRET || "dd-fallback-secret-change-me";
  return crypto.createHash("sha256").update(raw).digest();
}

function encryptJson(obj) {
  const key = getSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plain = Buffer.from(JSON.stringify(obj), "utf8");
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: enc.toString("base64")
  });
}

function decryptJson(payloadStr, fallback) {
  try {
    const parsed = JSON.parse(payloadStr);
    const key = getSecretKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(parsed.iv, "base64"));
    decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
    const plain = Buffer.concat([decipher.update(Buffer.from(parsed.data, "base64")), decipher.final()]);
    return JSON.parse(plain.toString("utf8"));
  } catch {
    return fallback;
  }
}

async function readLatestBlob(keyPrefix) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { blobs } = await list({ prefix: keyPrefix });
  if (!blobs || blobs.length === 0) return null;
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const res = await fetch(blobs[0].url, { cache: "no-store" });
  if (!res.ok) return null;
  return await res.text();
}

async function writeVersionedBlob(keyPrefix, content, contentType = "application/json") {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Vercel Blob storage is not configured.");
  }
  const existing = await list({ prefix: keyPrefix });
  const blob = await put(`${keyPrefix}v.json`, content, {
    access: "public",
    contentType,
    addRandomSuffix: true
  });
  if (existing && existing.blobs && existing.blobs.length > 0) {
    const oldUrls = existing.blobs.map((b) => b.url).filter((u) => u !== blob.url);
    if (oldUrls.length > 0) {
      del(oldUrls).catch(() => {});
    }
  }
  return blob;
}

async function getMenuData() {
  try {
    const raw = await readLatestBlob(`${DATA_PREFIX}menu/`);
    if (raw) return JSON.parse(raw);
  } catch {}
  const bundled = JSON.parse(JSON.stringify(BUNDLED_MENU));
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await writeVersionedBlob(`${DATA_PREFIX}menu/`, JSON.stringify(bundled));
    }
  } catch {}
  return bundled;
}

async function saveMenuData(menuObj) {
  await writeVersionedBlob(`${DATA_PREFIX}menu/`, JSON.stringify(menuObj));
}

async function getOrders() {
  const raw = await readLatestBlob(`${DATA_PREFIX}orders/`);
  if (!raw) return [];
  return decryptJson(raw, []);
}

async function saveOrders(orders) {
  await writeVersionedBlob(`${DATA_PREFIX}orders/`, encryptJson(orders));
}

async function getInquiries() {
  const raw = await readLatestBlob(`${DATA_PREFIX}inquiries/`);
  if (!raw) return [];
  return decryptJson(raw, []);
}

async function saveInquiries(inquiries) {
  await writeVersionedBlob(`${DATA_PREFIX}inquiries/`, encryptJson(inquiries));
}

async function getAdminAuth() {
  const raw = await readLatestBlob(`${DATA_PREFIX}auth/`);
  if (raw) {
    const dec = decryptJson(raw, null);
    if (dec && dec.salt && dec.passwordHash) return dec;
  }
  return {
    salt: process.env.ADMIN_SALT || "",
    passwordHash: process.env.ADMIN_PASSWORD_HASH || ""
  };
}

async function saveAdminAuth(authObj) {
  await writeVersionedBlob(`${DATA_PREFIX}auth/`, encryptJson(authObj));
}

function computeSaltedHash(salt, password) {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("base64");
}

function signToken() {
  const exp = Date.now() + 8 * 60 * 60 * 1000;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ exp, nonce })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecretKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getSecretKey()).update(payload).digest("base64url");
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof parsed.exp === "number" && Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

function extractToken(req) {
  const hdr = req.headers["x-admin-token"];
  if (hdr) return String(hdr);
  const cookie = req.headers.cookie || "";
  for (const part of cookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === "dd_admin_token") return decodeURIComponent(rest.join("="));
  }
  return "";
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 6 * 1024 * 1024) throw new Error("Payload exceeds 6 MB limit.");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function getBundledImagesList() {
  return BUNDLED_IMAGE_FILES.map((name) => ({
    name,
    path: `assets/images/${name}`,
    sizeKB: 75,
    width: 680,
    height: 510
  }));
}

module.exports = async (req, res) => {
  try {
    const urlObj = new URL(req.url, "https://localhost");
    const routeParam = urlObj.searchParams.get("route");
    const routePath = routeParam
      ? `/api/${routeParam.replace(/^\/+/, "")}`
      : urlObj.pathname;
    const method = (req.method || "GET").toUpperCase();

    if (method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }

    // --- PUBLIC ROUTES ---
    if (routePath === "/api/health" && method === "GET") {
      const menu = await getMenuData();
      return sendJson(res, 200, {
        status: "ok",
        service: "Desi & Delicious Vercel Cloud API",
        categoriesCount: menu.categories.length,
        menuCount: menu.items.length,
        freeDeliveryThreshold: menu.config.freeDeliveryThreshold,
        blobConnected: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
        timestamp: new Date().toISOString()
      });
    }

    if (routePath === "/api/menu" && method === "GET") {
      const menu = await getMenuData();
      const cat = urlObj.searchParams.get("category");
      const q = (urlObj.searchParams.get("q") || "").trim().toLowerCase();
      if (!cat && !q) {
        return sendJson(res, 200, menu);
      }
      const filtered = menu.items.filter((it) => {
        const okCat = !cat || cat === "all" || it.categoryId === cat;
        const okQ = !q || it.name.toLowerCase().includes(q) || (it.description || "").toLowerCase().includes(q);
        return okCat && okQ;
      });
      return sendJson(res, 200, { categories: menu.categories, items: filtered, count: filtered.length });
    }

    if (routePath === "/api/orders" && method === "GET") {
      const id = urlObj.searchParams.get("id");
      const orders = await getOrders();
      if (id) {
        const found = orders.find((o) => o.orderId === id);
        return found ? sendJson(res, 200, found) : sendJson(res, 404, { error: "Order reference not found." });
      }
      return sendJson(res, 200, { count: orders.length });
    }

    if (routePath === "/api/orders" && method === "POST") {
      const body = await readBody(req);
      const customerName = String(body.customerName || "").trim();
      const customerPhone = String(body.customerPhone || "").replace(/[^0-9]/g, "");
      const deliveryAddress = String(body.deliveryAddress || "").trim();
      const notes = String(body.notes || "").trim();

      if (customerName.length < 2) return sendJson(res, 400, { error: "Please enter your full name." });
      if (customerPhone.length < 10 || customerPhone.length > 12) return sendJson(res, 400, { error: "Please enter a valid 10-digit mobile number." });
      if (!Array.isArray(body.items) || body.items.length === 0) return sendJson(res, 400, { error: "Your order basket is empty." });

      const menu = await getMenuData();
      const lookup = new Map(menu.items.map((i) => [i.id, i]));
      const verifiedItems = [];
      let subtotal = 0;

      for (const reqItem of body.items) {
        const item = lookup.get(String(reqItem.itemId));
        if (!item) return sendJson(res, 400, { error: `Unknown menu item: ${reqItem.itemId}` });
        const qty = Number(reqItem.qty);
        if (!Number.isInteger(qty) || qty < 1 || qty > 50) return sendJson(res, 400, { error: `Invalid quantity for ${item.name}` });

        let size = null;
        let unitPrice = 0;
        if (item.sizes) {
          const reqSize = String(reqItem.size || "M").toUpperCase();
          if (reqSize !== "M" && reqSize !== "L") return sendJson(res, 400, { error: "Invalid pizza size." });
          size = reqSize;
          unitPrice = Number(item.sizes[size]);
        } else {
          unitPrice = Number(item.price);
        }
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;
        verifiedItems.push({ itemId: item.id, name: item.name, size, qty, unitPrice, lineTotal });
      }

      const now = new Date();
      const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
      const rand = Math.floor(1000 + Math.random() * 9000);
      const threshold = Number(menu.config.freeDeliveryThreshold || 150);

      const orderRecord = {
        orderId: `DD-${stamp}-${rand}`,
        status: "Pending Kitchen Confirmation",
        customerName,
        customerPhone,
        deliveryAddress,
        notes,
        items: verifiedItems,
        subtotal,
        freeDelivery: subtotal > threshold,
        createdAt: now.toISOString()
      };

      const orders = await getOrders();
      orders.push(orderRecord);
      await saveOrders(orders);
      return sendJson(res, 201, orderRecord);
    }

    if (routePath === "/api/inquiries" && method === "POST") {
      const body = await readBody(req);
      const name = String(body.name || "").trim();
      const phone = String(body.phone || "").replace(/[^0-9]/g, "");
      const message = String(body.message || "").trim();
      if (name.length < 2 || phone.length < 10 || message.length < 3) {
        return sendJson(res, 400, { error: "Please provide name, 10-digit phone, and message." });
      }
      const inqRecord = {
        inquiryId: `INQ-${Date.now()}`,
        name,
        phone,
        message,
        createdAt: new Date().toISOString()
      };
      const inqs = await getInquiries();
      inqs.push(inqRecord);
      await saveInquiries(inqs);
      return sendJson(res, 201, inqRecord);
    }

    // --- ADMIN AUTH ---
    if (routePath === "/api/admin/login" && method === "POST") {
      const body = await readBody(req);
      const password = String(body.password || "");
      if (!password) return sendJson(res, 400, { error: "Password is required." });

      const auth = await getAdminAuth();
      const computed = computeSaltedHash(auth.salt, password);
      if (auth.passwordHash && computed.length === auth.passwordHash.length && crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(auth.passwordHash))) {
        const token = signToken();
        return sendJson(
          res,
          200,
          { authenticated: true, token },
          { "Set-Cookie": `dd_admin_token=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800` }
        );
      }
      return sendJson(res, 401, { error: "Incorrect private password." });
    }

    if (routePath === "/api/admin/logout" && method === "POST") {
      return sendJson(
        res,
        200,
        { authenticated: false },
        { "Set-Cookie": "dd_admin_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" }
      );
    }

    if (routePath === "/api/admin/session" && method === "GET") {
      return sendJson(res, 200, { authenticated: verifyToken(extractToken(req)) });
    }

    // --- PROTECTED ADMIN ROUTES ---
    if (routePath.startsWith("/api/admin/")) {
      if (!verifyToken(extractToken(req))) {
        return sendJson(res, 401, { error: "Admin authentication required." });
      }

      if (routePath === "/api/admin/change-password" && method === "POST") {
        const body = await readBody(req);
        const current = String(body.currentPassword || "");
        const next = String(body.newPassword || "");
        if (next.length < 6) return sendJson(res, 400, { error: "New password must be at least 6 characters." });

        const auth = await getAdminAuth();
        if (computeSaltedHash(auth.salt, current) !== auth.passwordHash) {
          return sendJson(res, 403, { error: "Current password is incorrect." });
        }
        const newSalt = crypto.randomBytes(16).toString("base64");
        const newHash = computeSaltedHash(newSalt, next);
        await saveAdminAuth({ salt: newSalt, passwordHash: newHash, updatedAt: new Date().toISOString() });
        return sendJson(res, 200, { ok: true, message: "Private admin password updated." });
      }

      if (routePath === "/api/admin/overview" && method === "GET") {
        const [menu, orders, inquiries, bundled, blobList] = await Promise.all([
          getMenuData(),
          getOrders(),
          getInquiries(),
          Promise.resolve(getBundledImagesList()),
          process.env.BLOB_READ_WRITE_TOKEN ? list({ prefix: UPLOADS_PREFIX }).catch(() => ({ blobs: [] })) : Promise.resolve({ blobs: [] })
        ]);
        return sendJson(res, 200, {
          menu,
          orders,
          inquiries,
          imageCount: bundled.length + (blobList.blobs ? blobList.blobs.length : 0)
        });
      }

      if (routePath === "/api/admin/images" && method === "GET") {
        const bundled = getBundledImagesList();
        let uploaded = [];
        if (process.env.BLOB_READ_WRITE_TOKEN) {
          const blobList = await list({ prefix: UPLOADS_PREFIX });
          uploaded = (blobList.blobs || []).map((b) => ({
            name: b.pathname.replace(UPLOADS_PREFIX, ""),
            path: b.url,
            sizeKB: Math.round((b.size / 1024) * 10) / 10,
            width: 800,
            height: 600
          }));
        }
        return sendJson(res, 200, { images: [...uploaded, ...bundled] });
      }

      if (routePath === "/api/admin/upload-image" && method === "POST") {
        const body = await readBody(req);
        const rawName = String(body.filename || "");
        const dataUrl = String(body.dataUrl || "");
        const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/);
        if (!rawName || !match) return sendJson(res, 400, { error: "Valid JPG, PNG, or WEBP image data is required." });

        const ext = match[1] === "jpeg" ? "jpg" : match[1];
        const buf = Buffer.from(match[2], "base64");
        if (buf.length < 100 || buf.length > 4 * 1024 * 1024) {
          return sendJson(res, 400, { error: "Image must be under 4 MB." });
        }
        const stem = path.basename(rawName, path.extname(rawName)).replace(/[^a-zA-Z0-9_-]/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "dish-photo";
        const safeName = `${stem}-${Date.now()}.${ext}`;
        const blob = await put(`${UPLOADS_PREFIX}${safeName}`, buf, {
          access: "public",
          contentType: `image/${match[1] === "jpg" ? "jpeg" : match[1]}`
        });
        return sendJson(res, 201, {
          name: safeName,
          path: blob.url,
          sizeKB: Math.round((buf.length / 1024) * 10) / 10
        });
      }

      if (routePath === "/api/admin/menu/item" && (method === "POST" || method === "PUT")) {
        const body = await readBody(req);
        const name = String(body.name || "").trim();
        const categoryId = String(body.categoryId || "").trim();
        const image = String(body.image || "").trim();
        const description = body.description ? String(body.description).trim() : undefined;
        if (name.length < 2 || !categoryId || !image) {
          return sendJson(res, 400, { error: "Dish name, category, and image are required." });
        }
        const isPizza = Boolean(body.sizes && (body.sizes.M || body.sizes.L));
        const newItem = {
          id: body.id ? String(body.id) : `dish-${Date.now()}`,
          categoryId,
          name
        };
        if (description) newItem.description = description;
        if (isPizza) {
          newItem.sizes = { M: Number(body.sizes.M), L: Number(body.sizes.L) };
        } else {
          const p = Number(body.price);
          if (!(p > 0)) return sendJson(res, 400, { error: "Price must be greater than 0." });
          newItem.price = p;
        }
        newItem.image = image;

        const menu = await getMenuData();
        const idx = menu.items.findIndex((i) => i.id === newItem.id);
        const updated = idx >= 0;
        if (updated) menu.items[idx] = newItem;
        else menu.items.push(newItem);
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true, item: newItem, updated });
      }

      if (routePath === "/api/admin/menu/item" && method === "DELETE") {
        const id = urlObj.searchParams.get("id");
        if (!id) return sendJson(res, 400, { error: "Missing item id." });
        const menu = await getMenuData();
        menu.items = menu.items.filter((i) => i.id !== id);
        menu.specialDishIds = (menu.specialDishIds || []).filter((sid) => sid !== id);
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true, deletedId: id });
      }

      if (routePath === "/api/admin/menu/category" && method === "POST") {
        const body = await readBody(req);
        const name = String(body.name || "").trim();
        if (name.length < 2) return sendJson(res, 400, { error: "Category name required." });
        const id = body.id ? String(body.id).trim() : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const shortDesc = body.shortDesc ? String(body.shortDesc).trim() : "Fresh 100% pure vegetarian selections";
        const image = body.image ? String(body.image).trim() : "assets/images/hero-feast.jpg";

        const menu = await getMenuData();
        const idx = menu.categories.findIndex((c) => c.id === id);
        if (idx >= 0) menu.categories[idx] = { id, name, shortDesc, image };
        else menu.categories.push({ id, name, shortDesc, image });
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true, categoryId: id });
      }

      if (routePath === "/api/admin/menu/category" && method === "DELETE") {
        const id = urlObj.searchParams.get("id");
        const menu = await getMenuData();
        if (menu.items.some((i) => i.categoryId === id)) {
          return sendJson(res, 400, { error: "Move or delete dishes in this category before deleting it." });
        }
        menu.categories = menu.categories.filter((c) => c.id !== id);
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true });
      }

      if (routePath === "/api/admin/config" && method === "PUT") {
        const body = await readBody(req);
        const menu = await getMenuData();
        if (body.brandName) menu.config.brandName = String(body.brandName);
        if (body.tagline) menu.config.tagline = String(body.tagline);
        if (body.hours) menu.config.hours = String(body.hours);
        if (body.freeDeliveryThreshold !== undefined) menu.config.freeDeliveryThreshold = Number(body.freeDeliveryThreshold);
        if (body.address) menu.config.location.fullAddress = String(body.address);
        if (body.phone1) {
          const raw1 = String(body.phone1).replace(/[^0-9]/g, "");
          menu.config.phones[0] = { display: String(body.phone1), raw: raw1, whatsapp: `91${raw1}` };
        }
        if (body.phone2) {
          const raw2 = String(body.phone2).replace(/[^0-9]/g, "");
          menu.config.phones[1] = { display: String(body.phone2), raw: raw2, whatsapp: `91${raw2}` };
        }
        if (body.instagramHandle) {
          const clean = String(body.instagramHandle).replace(/^@/, "");
          menu.config.instagram = { handle: `@${clean}`, url: `https://www.instagram.com/${clean}/` };
        }
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true, config: menu.config });
      }

      if (routePath === "/api/admin/hero" && method === "PUT") {
        const body = await readBody(req);
        const menu = await getMenuData();
        menu.heroSlides = Array.isArray(body.heroSlides) ? body.heroSlides : [];
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true });
      }

      if (routePath === "/api/admin/specials" && method === "PUT") {
        const body = await readBody(req);
        const menu = await getMenuData();
        menu.specialDishIds = Array.isArray(body.specialDishIds) ? body.specialDishIds : [];
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true });
      }

      if (routePath === "/api/admin/gallery" && method === "PUT") {
        const body = await readBody(req);
        const menu = await getMenuData();
        menu.gallery = Array.isArray(body.gallery) ? body.gallery : [];
        await saveMenuData(menu);
        return sendJson(res, 200, { ok: true });
      }

      if (routePath === "/api/admin/orders" && method === "PUT") {
        const body = await readBody(req);
        const orders = await getOrders();
        for (const o of orders) {
          if (o.orderId === body.orderId) o.status = String(body.status);
        }
        await saveOrders(orders);
        return sendJson(res, 200, { ok: true });
      }

      if (routePath === "/api/admin/inquiries" && method === "DELETE") {
        const id = urlObj.searchParams.get("id");
        const inqs = (await getInquiries()).filter((q) => q.inquiryId !== id);
        await saveInquiries(inqs);
        return sendJson(res, 200, { ok: true });
      }

      return sendJson(res, 404, { error: "Admin endpoint not found." });
    }

    return sendJson(res, 404, { error: "API route not found." });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Internal Server Error" });
  }
};
