/* =====================================================================
   main.js — landing page interactivity
   - Mobile nav toggle
   - Header shadow on scroll
   - Reveal-on-scroll animations (IntersectionObserver)
   - Render products + posts from KCStore
   - Loading / empty / error states
   ===================================================================== */
(function (global) {
  'use strict';

  var store = global.KCStore;
  if (!store) {
    console.error('KCStore missing — store.js must load first.');
    return;
  }

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    initNav();
    initHeaderScroll();
    initReveal();
    renderProducts();
    renderUpdates();
  }

  /* ---------- Mobile nav ---------- */
  function initNav() {
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('navMenu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // close on link click
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });

    // close on outside click
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target) && !toggle.contains(e.target)) {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    // close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Header scroll shadow ---------- */
  function initHeaderScroll() {
    var header = document.getElementById('header');
    if (!header) return;
    var onScroll = function () {
      if (global.scrollY > 8) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    onScroll();
    global.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var targets = document.querySelectorAll(
      '.feature-card, .product-card, .update-card, .testimonial-card, .about-block, .section-head'
    );
    targets.forEach(function (el) { el.classList.add('reveal'); });

    if (!('IntersectionObserver' in global) || prefersReducedMotion()) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { io.observe(el); });

    // Safety net: if anything is still hidden after 2.5s, reveal it.
    // Guards against edge cases where IO never fires for an element.
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('in'); });
    }, 2500);
  }

  function prefersReducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- Products ---------- */
  function renderProducts() {
    var grid = document.getElementById('productsGrid');
    var err = document.getElementById('productsError');
    if (!grid) return;

    // Simulate a short load so the skeleton is visible (also covers the real async path)
    grid.setAttribute('aria-busy', 'true');

    setTimeout(function () {
      try {
        var products = store.getProducts();
        grid.innerHTML = '';
        grid.setAttribute('aria-busy', 'false');

        if (!products.length) {
          grid.innerHTML = '<p class="empty-state" style="grid-column:1/-1">No products available right now. Check back soon.</p>';
          return;
        }

        products.forEach(function (p, i) {
          grid.appendChild(productCard(p, i));
        });
      } catch (e) {
        grid.setAttribute('aria-busy', 'false');
        grid.innerHTML = '';
        if (err) {
          err.hidden = false;
          err.textContent = 'Could not load products. Please refresh the page.';
        }
        console.error(e);
      }
    }, 450);
  }

  function productCard(p, i) {
    var card = document.createElement('article');
    card.className = 'product-card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', p.name + ', ' + store.money(p.price) + ', ' + p.stock + ' in stock');

    var badge = '';
    if (p.stock === 0) badge = '<span class="product-badge out">Sold out</span>';
    else if (p.stock <= 5) badge = '<span class="product-badge low">Low stock</span>';

    card.innerHTML =
      '<div class="product-img">' + badge + store.productSVG(p.svgKey) + '</div>' +
      '<div class="product-body">' +
        '<span class="product-cat">' + escapeHTML(p.category) + '</span>' +
        '<h3 class="product-name">' + escapeHTML(p.name) + '</h3>' +
        '<p class="product-desc">' + escapeHTML(p.description) + '</p>' +
        '<div class="product-foot">' +
          '<span class="product-price">' + store.money(p.price) + '</span>' +
          '<span class="product-stock">' + (p.stock ? p.stock + ' left' : 'Restocking') + '</span>' +
        '</div>' +
      '</div>';

    return card;
  }

  /* ---------- Updates / microblog ---------- */
  function renderUpdates() {
    var grid = document.getElementById('updatesGrid');
    var err = document.getElementById('updatesError');
    if (!grid) return;

    grid.setAttribute('aria-busy', 'true');

    setTimeout(function () {
      try {
        var posts = store.getPosts();
        grid.innerHTML = '';
        grid.setAttribute('aria-busy', 'false');

        if (!posts.length) {
          grid.innerHTML = '<p class="empty-state" style="grid-column:1/-1">No journal posts yet.</p>';
          return;
        }

        // Show up to 3 most recent
        posts.slice(0, 3).forEach(function (post) {
          grid.appendChild(updateCard(post));
        });
        // Re-observe new cards for reveal
        initReveal();
      } catch (e) {
        grid.setAttribute('aria-busy', 'false');
        grid.innerHTML = '';
        if (err) {
          err.hidden = false;
          err.textContent = 'Could not load updates.';
        }
        console.error(e);
      }
    }, 600);
  }

  function updateCard(post) {
    var card = document.createElement('article');
    card.className = 'update-card reveal in';
    card.innerHTML =
      '<span class="update-date">' + store.formatDate(post.date) + '</span>' +
      '<h3 class="update-title">' + escapeHTML(post.title) + '</h3>' +
      '<p class="update-excerpt">' + escapeHTML(post.excerpt) + '</p>' +
      '<span class="update-tag">' + escapeHTML(post.tag || 'Studio') + '</span>';
    return card;
  }

  /* ---------- Utils ---------- */
  function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

})(window);
