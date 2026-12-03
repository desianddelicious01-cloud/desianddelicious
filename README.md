# desianddelicious

**Desi & Delicious – D&D Restaurant, Pizza & Cafe** (`Desi Bhi, Delicious Bhi`)  
100% Pure Vegetarian Restaurant Website, Digital Menu, WhatsApp Ordering & Private Admin CMS.

## Features
- **Interactive Digital Menu:** 75 pure vegetarian dishes across 11 categories (`Breakfast`, `Maggi`, `South Indian`, `Burger & Fries`, `Noodles`, `Pasta`, `Sandwich`, `Wraps`, `Pizza`, `Fried Rice`, `Chinese Combos`) with live search, category filtering, and Medium/Large pizza pricing.
- **Dynamic Hero Carousel & Pinterest-Style Masonry Gallery:** Auto-rotating dish highlights and responsive lightbox gallery.
- **Ordering & Delivery:** Live basket with Free Delivery progress above ₹150, WhatsApp itemized checkout, and server-validated order receipts.
- **Backend API & Private Admin Panel:** Password-protected `/admin` CMS (`server/server.ps1`) to edit dishes, prices, categories, images, hero slides, specials, gallery, orders, and brand settings.

## Local Run
Double-click `start-server.bat` or run:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server\server.ps1
```
- Website: `http://localhost:5500/`
- Admin Panel: `http://localhost:5500/admin`
