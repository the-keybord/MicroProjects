# ShopTak — Tak Coin Rewards & Product Catalogue (`shoptak`)

A playful, interactive web application and product catalogue where kids can browse and claim classroom rewards using **Tak Coins** (the reward tokens earned during robotics, 3D printing, and coding lessons).

Features an interactive **Three.js 3D spinning Tak Coin viewer** with `.stl` file support, a **Kids Tak Coin Wallet & Affordability Simulator**, and a comprehensive **Teacher / Admin Console** to manage products, pictures, stock, and incoming reward claims.

---

## 🌟 Key Features

### 1. 🪙 Interactive 3D Spinning Tak Coin
- **STL 3D Loader Support**: Automatically detects and loads `coin.stl` or `assets/coin.stl`.
- **Live Drag-and-Drop & Admin STL Uploader**: Upload your custom 3D coin `.stl` file directly in the browser—persists in local storage and IndexedDB.
- **Procedural 3D Coin Fallback**: If no custom STL is uploaded yet, renders a procedural 3D gold Tak Coin with beveled edges, ridges, and embossed insignia.
- **Interactive Physics & Sound**: Drag to orbit 3D camera, pinch/scroll to zoom, click to toss the coin with realistic angular velocity, confetti sparkles, and metallic sound effects synthesized via the Web Audio API (zero audio file dependencies).
- **Material Shader Switcher**: Switch finishes on the fly (🏆 Radiant Gold, 🥉 Lesson Bronze, 🥈 Polished Silver, ⚡ Neon Cyberpunk).

### 2. 💰 Kids Tak Wallet & Affordability Simulator
- Kids can select or enter how many Tak coins they earned today (e.g. 5, 10, 15, 25, 50 coins).
- Every product card dynamically responds:
  - **Green highlight & "You can get this!"** if affordable.
  - **"Need X more Tak Coins"** badge to motivate learning and engagement during lessons.

### 3. 🎁 Product Catalogue & Reward Bag
- **Category Filters**: 3D Prints, Robotics & Gadgets, Stickers & Badges, Treats & Snacks, Classroom Perks (e.g., Lesson DJ Pass, Seat Choice).
- **Search & Sort**: Instant keyword search, sorting by Featured, Price (Low to High, High to Low), and Alphabetical.
- **Detailed Preview Modal**: View high-resolution photos, stock count, and complete specs.
- **Reward Bag & Claim System**: Kids add items to their bag, type their name/group, and submit their claim with a celebratory fanfare and confetti burst.

### 4. ⚙️ Teacher & Admin Console
- **Product Management**: Add, edit, and delete catalogue items with custom pictures (direct file upload or image URLs), category tags, prices in Tak coins, stock levels, and promotional badges (`HOT`, `NEW`, `LIMITED`).
- **Claim Requests Queue**: Review incoming reward requests submitted by kids, mark items as "Handed Out / Delivered ✅", and export records.
- **3D Coin STL Settings**: Drop in your physical 3D model, change rotation speeds and materials.
- **Backend Schema & Sync**: Test PocketBase connectivity, view service user status, and download 1-click importable schema.

---

## ☁️ PocketBase Multi-Tenant Backend & Security

Compliant with the **MicroProjects Multi-Tenant Isolation Standard**:
- **Backend URL**: `https://db.zece.info`
- **Assigned Prefix**: `shoptak_`
- **Dedicated Service User**: `shoptak@zece.info` (Created in central `users` collection)
- **Least-Privilege API Rules**: All 5 rules (`list`, `view`, `create`, `update`, `delete`) on every collection are restricted to:
  ```text
  @request.auth.email = 'shoptak@zece.info'
  ```

### Collections Schema

1. **`shoptak_products`**
   - `title` (`text`, required) — Product name
   - `description` (`text`) — Product description
   - `price` (`number`, required) — Price in Tak Coins
   - `category` (`text`) — `3d-prints`, `robotics`, `stickers`, `snacks`, `perks`
   - `stock` (`number`) — Quantity available
   - `badge` (`text`) — e.g. `HOT`, `NEW`, `POPULAR`
   - `featured` (`bool`) — Highlight at top of catalogue
   - `image` (`file`) — Product photo (max 5 MB)
   - `image_url` (`text`) — Optional direct image URL
   - `sort_order` (`number`)

2. **`shoptak_categories`**
   - `name` (`text`, required)
   - `slug` (`text`, required)
   - `icon` (`text`)
   - `color` (`text`)
   - `sort_order` (`number`)

3. **`shoptak_orders`**
   - `kid_name` (`text`, required) — Student's name
   - `group_name` (`text`) — Lesson class or time slot
   - `items` (`json`, required) — Array of claimed rewards `[{ id, title, price, qty }]`
   - `total_coins` (`number`, required) — Total Tak coins
   - `status` (`text`, required) — `pending`, `delivered`, `cancelled`
   - `notes` (`text`)

4. **`shoptak_settings`**
   - `key` (`text`, required)
   - `value` (`json`)

> 💡 **Quick Schema Import**: A pre-formatted `pb_schema.json` is included in this directory. Import it in 1 click at `https://db.zece.info/_/` -> **Settings** -> **Import collections**.

---

## 🚀 Deployment & Local Testing

The project is completely self-contained with **zero build steps, zero node_modules, and zero composer dependencies**.

### Local Testing

Using Python:
```bash
python -m http.server 8080 -d shoptak
```

Or using PHP:
```bash
php -S localhost:8080 -t shoptak
```

Then open `http://localhost:8080` in your web browser.

### Hosting Options

- **Option A: Static Web Hosting** (GitHub Pages, Cloudflare Pages, Netlify)  
  Upload the contents of the `shoptak` folder. `index.html` runs natively in any browser and handles auth & persistence via `pb.js`.

- **Option B: Shared PHP Hosting** (cPanel, Apache, LiteSpeed)  
  Upload the `shoptak` folder. `index.php` automatically provides server-side token caching in `sys_get_temp_dir()` and serves the application.
