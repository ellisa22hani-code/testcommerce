/* =====================================================================
   store.js — localStorage data layer for Kiln & Clay
   Provides a tiny "database" with seed data, CRUD helpers, and SVG
   generators for product illustrations (no image files needed).
   Used by both index.html and admin.html.
   ===================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEYS = {
    products: 'kc_products',
    posts: 'kc_posts',
    auth: 'kc_auth'
  };

  var DEMO_USER = { username: 'admin', password: 'ceramics' };

  /* ---------- Seed data ---------- */
  var SEED_PRODUCTS = [
    {
      id: 'p1',
      name: 'Stoneware Mug',
      category: 'Drinkware',
      price: 38,
      stock: 24,
      description: 'Wheel-thrown mug with a speckled oat glaze. Comfortable handle, generous 12oz pour.',
      glaze: 'Oat Speckle',
      svgKey: 'mug'
    },
    {
      id: 'p2',
      name: 'Ramen Bowl',
      category: 'Tableware',
      price: 64,
      stock: 12,
      description: 'Deep bowl with a terracotta interior. Holds broth, noodles, and a soft-boiled egg.',
      glaze: 'Terracotta',
      svgKey: 'bowl'
    },
    {
      id: 'p3',
      name: 'Bud Vase',
      category: 'Decor',
      price: 52,
      stock: 8,
      description: 'Slender neck, generous belly. Perfect for a single stem or dried flowers.',
      glaze: 'Olive Matte',
      svgKey: 'vase'
    },
    {
      id: 'p4',
      name: 'Espresso Cup',
      category: 'Drinkware',
      price: 28,
      stock: 3,
      description: 'Small but mighty. A double shot sits perfectly in this 4oz cup.',
      glaze: 'Navy Gloss',
      svgKey: 'cup'
    },
    {
      id: 'p5',
      name: 'Pasta Plate',
      category: 'Tableware',
      price: 46,
      stock: 18,
      description: 'Wide, shallow rim for catching sauce. Sold individually, stacks neatly.',
      glaze: 'Cream Matte',
      svgKey: 'plate'
    },
    {
      id: 'p6',
      name: 'Studio Planter',
      category: 'Decor',
      price: 89,
      stock: 0,
      description: 'Hand-pinched planter with a drainage hole and matching saucer. Restocked monthly.',
      glaze: 'Olive Speckle',
      svgKey: 'planter'
    },
    {
      id: 'p7',
      name: 'Pour-Over Set',
      category: 'Drinkware',
      price: 120,
      stock: 5,
      description: 'Dripper and carafe as a pair. Designed for a slow Sunday morning ritual.',
      glaze: 'Oat Speckle',
      svgKey: 'pourover'
    },
    {
      id: 'p8',
      name: 'Side Plate Trio',
      category: 'Tableware',
      price: 78,
      stock: 9,
      description: 'Set of three small plates, each slightly different. Dessert, bread, or keys.',
      glaze: 'Cream Matte',
      svgKey: 'trio'
    }
  ];

  var SEED_POSTS = [
    {
      id: 'm1',
      title: 'December kiln load is live',
      date: '2026-12-08',
      excerpt: 'Forty-two pieces came out of the kiln this morning. The oat speckle hit a new level of warmth — we attribute it to the longer slow-cool.',
      tag: 'Studio'
    },
    {
      id: 'm2',
      title: 'A note on lead-free glazes',
      date: '2026-11-22',
      excerpt: 'Every glaze we mix is food-safe and lead-free. Here is how we test each batch before it ever touches a dinner table.',
      tag: 'Process'
    },
    {
      id: 'm3',
      title: 'Holiday studio sale',
      date: '2026-11-05',
      excerpt: 'Mark your calendars: Dec 14–15, 10–4 at the studio. Seconds, samples, and a few one-of-a-kind pieces at studio prices.',
      tag: 'Events'
    }
  ];

  /* ---------- Storage helpers ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('store.read failed for', key, e);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('store.write failed for', key, e);
      return false;
    }
  }

  function ensureSeed() {
    if (read(STORAGE_KEYS.products, null) === null) {
      write(STORAGE_KEYS.products, SEED_PRODUCTS);
    }
    if (read(STORAGE_KEYS.posts, null) === null) {
      write(STORAGE_KEYS.posts, SEED_POSTS);
    }
  }

  /* ---------- Products API ---------- */
  function getProducts() {
    ensureSeed();
    return read(STORAGE_KEYS.products, []);
  }

  function getProduct(id) {
    return getProducts().filter(function (p) { return p.id === id; })[0] || null;
  }

  function saveProduct(product) {
    var items = getProducts();
    var idx = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === product.id) { idx = i; break; }
    }
    if (idx >= 0) {
      items[idx] = product;
    } else {
      product.id = 'p' + Date.now();
      items.unshift(product);
    }
    write(STORAGE_KEYS.products, items);
    return product;
  }

  function deleteProduct(id) {
    var items = getProducts().filter(function (p) { return p.id !== id; });
    write(STORAGE_KEYS.products, items);
  }

  /* ---------- Posts API ---------- */
  function getPosts() {
    ensureSeed();
    return read(STORAGE_KEYS.posts, []);
  }

  function getPost(id) {
    return getPosts().filter(function (p) { return p.id === id; })[0] || null;
  }

  function savePost(post) {
    var items = getPosts();
    var idx = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === post.id) { idx = i; break; }
    }
    if (idx >= 0) {
      items[idx] = post;
    } else {
      post.id = 'm' + Date.now();
      items.unshift(post);
    }
    write(STORAGE_KEYS.posts, items);
    return post;
  }

  function deletePost(id) {
    var items = getPosts().filter(function (p) { return p.id !== id; });
    write(STORAGE_KEYS.posts, items);
  }

  /* ---------- Auth (DEMO ONLY) ---------- */
  function login(username, password) {
    if (username === DEMO_USER.username && password === DEMO_USER.password) {
      write(STORAGE_KEYS.auth, { user: username, ts: Date.now() });
      return true;
    }
    return false;
  }

  function isLoggedIn() {
    var s = read(STORAGE_KEYS.auth, null);
    if (!s) return false;
    // Sessions persist for the demo; no expiry enforced.
    return true;
  }

  function logout() {
    try { localStorage.removeItem(STORAGE_KEYS.auth); } catch (e) {}
  }

  /* ---------- ID generator ---------- */
  function uid(prefix) {
    return (prefix || 'id') + Date.now() + Math.floor(Math.random() * 1000);
  }

  /* ---------- SVG product illustrations (inline, no image files) ---------- */
  function productSVG(key) {
    var svgs = {
      mug: '<svg viewBox="0 0 100 100"><defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C9A8"/><stop offset="1" stop-color="#8B865C"/></linearGradient></defs><rect x="28" y="32" width="38" height="46" rx="6" fill="url(#g1)" stroke="#0F1B36" stroke-width="2"/><path d="M66 40 Q80 40 80 55 Q80 70 66 70" fill="none" stroke="#0F1B36" stroke-width="3"/><ellipse cx="47" cy="32" rx="19" ry="4" fill="#0F1B36" opacity="0.2"/></svg>',
      bowl: '<svg viewBox="0 0 100 100"><defs><radialGradient id="g2" cx="0.5" cy="0.3"><stop offset="0" stop-color="#D87355"/><stop offset="1" stop-color="#B85A3E"/></radialGradient></defs><ellipse cx="50" cy="62" rx="36" ry="8" fill="#0F1B36" opacity="0.15"/><path d="M14 50 Q18 80 50 82 Q82 80 86 50 Z" fill="url(#g2)" stroke="#0F1B36" stroke-width="2"/><ellipse cx="50" cy="52" rx="36" ry="6" fill="#3a2a20" opacity="0.4"/></svg>',
      vase: '<svg viewBox="0 0 100 100"><defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A8A279"/><stop offset="1" stop-color="#6E6A48"/></linearGradient></defs><ellipse cx="50" cy="20" rx="12" ry="3" fill="#0F1B36" opacity="0.2"/><path d="M40 22 Q34 30 34 45 Q26 65 38 82 Q50 88 62 82 Q74 65 66 45 Q66 30 60 22 Z" fill="url(#g3)" stroke="#0F1B36" stroke-width="2"/></svg>',
      cup: '<svg viewBox="0 0 100 100"><rect x="34" y="38" width="32" height="34" rx="4" fill="#0F1B36" stroke="#0F1B36" stroke-width="2"/><ellipse cx="50" cy="38" rx="16" ry="3" fill="#2A3450"/><path d="M66 44 Q76 44 76 54 Q76 64 66 64" fill="none" stroke="#0F1B36" stroke-width="2.5"/></svg>',
      plate: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="55" rx="38" ry="10" fill="#0F1B36" opacity="0.12"/><ellipse cx="50" cy="50" rx="38" ry="9" fill="#EFE3D2" stroke="#0F1B36" stroke-width="2"/><ellipse cx="50" cy="50" rx="24" ry="5" fill="#D3BBA3" stroke="#0F1B36" stroke-width="1.5"/></svg>',
      planter: '<svg viewBox="0 0 100 100"><defs><linearGradient id="g6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8A279"/><stop offset="1" stop-color="#6E6A48"/></linearGradient></defs><path d="M30 40 L34 84 Q50 90 66 84 L70 40 Z" fill="url(#g6)" stroke="#0F1B36" stroke-width="2"/><ellipse cx="50" cy="40" rx="20" ry="4" fill="#3a2a20"/><path d="M44 40 Q42 28 48 22 M52 40 Q54 30 60 26" stroke="#2e7d52" stroke-width="2" fill="none"/></svg>',
      pourover: '<svg viewBox="0 0 100 100"><path d="M38 30 L42 70 Q50 76 58 70 L62 30 Z" fill="#E8C9A8" stroke="#0F1B36" stroke-width="2"/><path d="M42 30 Q50 24 58 30" fill="none" stroke="#0F1B36" stroke-width="2"/><ellipse cx="50" cy="30" rx="8" ry="2" fill="#0F1B36" opacity="0.3"/><rect x="46" y="56" width="8" height="3" fill="#0F1B36" opacity="0.4"/></svg>',
      trio: '<svg viewBox="0 0 100 100"><ellipse cx="30" cy="60" rx="20" ry="5" fill="#EFE3D2" stroke="#0F1B36" stroke-width="1.5"/><ellipse cx="30" cy="58" rx="20" ry="4" fill="#D3BBA3"/><ellipse cx="62" cy="55" rx="22" ry="5" fill="#EFE3D2" stroke="#0F1B36" stroke-width="1.5"/><ellipse cx="62" cy="53" rx="22" ry="4" fill="#D3BBA3"/><ellipse cx="46" cy="78" rx="18" ry="4" fill="#EFE3D2" stroke="#0F1B36" stroke-width="1.5"/></svg>'
    };
    return svgs[key] || svgs.mug;
  }

  /* ---------- Format helpers ---------- */
  function formatDate(iso) {
    try {
      var d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) { return iso; }
  }

  function money(n) {
    return '$' + Number(n).toFixed(0);
  }

  /* ---------- Public API ---------- */
  global.KCStore = {
    KEYS: STORAGE_KEYS,
    ensureSeed: ensureSeed,
    // products
    getProducts: getProducts,
    getProduct: getProduct,
    saveProduct: saveProduct,
    deleteProduct: deleteProduct,
    // posts
    getPosts: getPosts,
    getPost: getPost,
    savePost: savePost,
    deletePost: deletePost,
    // auth (demo)
    login: login,
    isLoggedIn: isLoggedIn,
    logout: logout,
    DEMO_USER: DEMO_USER,
    // utils
    uid: uid,
    productSVG: productSVG,
    formatDate: formatDate,
    money: money
  };

  // Seed on load
  try { ensureSeed(); } catch (e) {}
})(window);
