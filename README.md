# Kiln & Clay — Handcrafted Ceramics (Demo E-commerce)

A modern, lightweight, responsive B2C e-commerce demo built with **vanilla JavaScript (ES6+), HTML5, and CSS3** — no frameworks, no build step, no package manager.

Open `index.html` directly in a browser, or serve the folder with any static server. That's it.

---

## Business concept

**Kiln & Clay** is a handcrafted ceramics studio. Target audience: design-conscious homeowners (25–45) who value craftsmanship over mass production. The site showcases a small-batch collection of mugs, bowls, vases and tableware, and ships with a studio journal (microblog) for kiln updates and process notes.

> This is a **demonstration site**, not a real store. No payments are processed. Testimonials are sample content, not verified reviews. The admin login is for demonstration only and is **not** production-secure authentication.

---

## Features

### Public landing page (`index.html`)
- **Header** — logo, three nav links (Shop, About, Journal), Admin link, primary CTA "Shop the Collection".
- **Hero** — five-second value proposition headline, two-sentence subheadline, primary CTA, SVG product mockup, live studio badge.
- **Features** — three-column grid highlighting hand-thrown craft, lead-free glazes, small batches.
- **About Us** — studio story with a bento-style visual block.
- **Product showcase** — live grid rendered from `localStorage` (with skeleton loading, empty and error states).
- **Studio Journal** — latest microblog posts, also from `localStorage`.
- **Social proof** — three clearly-labelled demonstration testimonials.
- **Footer** — navigation, contact info, copyright.

### Admin dashboard (`admin.html`)
- **Login** — demo auth (username `admin`, password `ceramics`). Stored as a localStorage flag. Clearly marked as not production-secure.
- **Products CRUD** — create, read, update, delete. Search + stock badges + thumbnail previews.
- **Journal CRUD** — same operations for microblog posts, with tags and dates.
- **Shared modal form**, confirm-delete dialog, toast notifications, empty/loading/error states.

### Graphic motion
- **Three.js background** loaded from a CDN — floating ceramic-form meshes (lathe, sphere, cylinder, torus) that drift, rotate, and react to scroll and pointer position.
- **WebGPU detected** and logged; **WebGL** used as the stable renderer (so the site works whenever WebGPU is unavailable).
- **CSS fallback** gradient background is shown if Three.js or WebGL fails to load.
- **`prefers-reduced-motion`** is respected — animations are reduced to a single static frame, and reveal transitions are disabled.

---

## Project structure

```
ecommerce-demo/
├── index.html              # Public landing page
├── admin.html              # Admin dashboard (login + CRUD)
├── css/
│   └── style.css           # Full design system + responsive + admin styles
├── js/
│   ├── store.js            # localStorage data layer + seed data + SVG icons
│   ├── three-bg.js         # Three.js scroll-responsive background
│   ├── main.js             # Landing page interactivity
│   └── admin.js            # Admin CRUD logic
├── assets/                 # (reserved for future image assets)
├── vercel.json             # Vercel static config (cleanUrls, headers)
├── netlify.toml            # Netlify config (publish root, security headers)
├── .nojekyll               # GitHub Pages: serve files verbatim
└── README.md               # This file
```

All asset paths are **relative** (`css/style.css`, `js/store.js`), so the site works on a GitHub project page (`username.github.io/<repo>/`) without modification.

---

## Run locally

### Option A — open the file
Double-click `index.html`. Most features work via the `file://` protocol. (Some browsers restrict `localStorage` on `file://`; if you see issues, use Option B.)

### Option B — static server (recommended)

Python 3:
```bash
cd ecommerce-demo
python3 -m http.server 8080
# open http://localhost:8080
```

Node (no install, via `npx`):
```bash
cd ecommerce-demo
npx serve .
# or: npx http-server -p 8080
```

VS Code: install the **Live Server** extension, then right-click `index.html` → "Open with Live Server".

---

## Admin access

1. Open `admin.html` (or click **Admin** in the site header).
2. Sign in with **`admin`** / **`ceramics`**.
3. Manage products and journal posts. Changes persist in your browser's `localStorage`. To reset to seed data, clear site data in your browser devtools (Application → Storage → Clear site data).

> **Security note:** this login stores a flag in `localStorage`. It is trivially bypassable and is **not** production-secure authentication. Never reuse real passwords. For a real deployment, use a proper backend with hashed credentials and session management.

---

## Deployment

The project deploys to Vercel, Netlify, and GitHub Pages **without code changes**. No build command is needed on any platform.

### 1. Vercel

1. Push the project to a Git repository (GitHub, GitLab, or Bitbucket).
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
3. Vercel auto-detects the static setup. Confirm:
   - **Framework Preset:** Other
   - **Build Command:** *(leave empty)*
   - **Output Directory:** *(leave empty — root is published)*
   - **Install Command:** *(leave empty)*
4. `vercel.json` is already included; it enables `cleanUrls` and adds security headers.
5. Click **Deploy**.

CLI alternative:
```bash
npm i -g vercel
cd ecommerce-demo
vercel          # preview
vercel --prod   # production
```

### 2. Netlify

1. Push the project to a Git repository.
2. Go to [app.netlify.com/start](https://app.netlify.com/start) and connect the repo.
3. Settings (auto-filled from `netlify.toml`, but verify):
   - **Base directory:** *(leave empty)*
   - **Build command:** *(leave empty)*
   - **Publish directory:** `.`
4. Click **Deploy site**.

CLI alternative:
```bash
npm i -g netlify-cli
cd ecommerce-demo
netlify deploy          # preview
netlify deploy --prod   # production
```

`netlify.toml` already configures the publish directory and security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).

### 3. GitHub Pages

1. Push the project to a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your branch (e.g. `main`) and folder (`/ (root)`).
5. Click **Save**. Your site will be live at:
   - User/org site: `https://<username>.github.io/`
   - Project site: `https://<username>.github.io/<repo>/`
6. The `.nojekyll` file is included so GitHub serves files verbatim (no Jekyll processing). Relative asset paths make the project-site URL work out of the box.

---

## Tech notes

- **No dependencies.** Three.js is loaded from a CDN via a single `<script>` tag. Everything else is hand-written ES6+.
- **No build step.** No bundler, no transpiler, no npm install. Plain files.
- **Accessibility:** semantic HTML5, ARIA labels, skip link, focus-visible outlines, keyboard-closable modals, accessible color contrast (cream/olive/terracotta on navy meets WCAG AA for body text).
- **Responsive:** mobile nav drawer, fluid type with `clamp()`, grids collapse to single column on small screens.
- **States:** loading skeletons, empty states, error messages, and toasts are implemented throughout.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables animations and renders a static Three.js frame.

---

## Browser support

Tested in current Chrome, Firefox, and Safari. WebGL is required for the animated background; if unavailable, the CSS gradient fallback is shown automatically. WebGPU is detected but not required.

---

## License

Demo project. All product names, testimonials, and contact details are fictional.
