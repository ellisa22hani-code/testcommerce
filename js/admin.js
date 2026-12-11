/* =====================================================================
   admin.js — Kiln & Clay admin dashboard
   - Demo login (localStorage flag, NOT secure auth)
   - Tabbed dashboard: Products + Journal (microblog)
   - Full CRUD with modal form + confirm-delete dialog
   - Search, empty states, loading states, toasts
   ===================================================================== */
(function (global) {
  'use strict';

  var store = global.KCStore;
  if (!store) {
    console.error('KCStore missing.');
    return;
  }

  document.addEventListener('DOMContentLoaded', init);

  /* ---------- State ---------- */
  var state = {
    tab: 'products',
    search: { products: '', microblog: '' },
    editing: null,        // item being edited in modal
    pendingDelete: null   // { type, id }
  };

  /* ---------- Field schemas for the modal form ---------- */
  var PRODUCT_FIELDS = [
    { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'Stoneware Mug' },
    { name: 'category', label: 'Category', type: 'select', required: true,
      options: ['Drinkware', 'Tableware', 'Decor'] },
    { name: 'price', label: 'Price (USD)', type: 'number', required: true, min: 0, step: 1, placeholder: '38' },
    { name: 'stock', label: 'Stock', type: 'number', required: true, min: 0, step: 1, placeholder: '12' },
    { name: 'glaze', label: 'Glaze', type: 'text', required: false, placeholder: 'Oat Speckle' },
    { name: 'svgKey', label: 'Icon style', type: 'select', required: true,
      options: ['mug', 'bowl', 'vase', 'cup', 'plate', 'planter', 'pourover', 'trio'] },
    { name: 'description', label: 'Description', type: 'textarea', required: true,
      placeholder: 'One short sentence describing the piece.' }
  ];

  var POST_FIELDS = [
    { name: 'title', label: 'Title', type: 'text', required: true, placeholder: 'December kiln load' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'tag', label: 'Tag', type: 'select', required: true,
      options: ['Studio', 'Process', 'Events', 'News'] },
    { name: 'excerpt', label: 'Excerpt', type: 'textarea', required: true,
      placeholder: 'A short update — two or three sentences.' }
  ];

  /* ---------- Init ---------- */
  function init() {
    // If already logged in, show dashboard
    if (store.isLoggedIn()) {
      showDashboard();
    } else {
      showAuth();
    }

    bindAuth();
    bindTabs();
    bindModal();
    bindConfirm();
    bindLogout();
  }

  /* ---------- View switching ---------- */
  function showAuth() {
    document.getElementById('authView').hidden = false;
    document.getElementById('dashboardView').hidden = true;
  }
  function showDashboard() {
    document.getElementById('authView').hidden = true;
    document.getElementById('dashboardView').hidden = false;
    renderCurrent();
  }

  /* ---------- Auth ---------- */
  function bindAuth() {
    var form = document.getElementById('loginForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearLoginError();

      var userEl = document.getElementById('loginUser');
      var passEl = document.getElementById('loginPass');
      var user = userEl.value.trim();
      var pass = passEl.value;
      var ok = true;

      if (user.length < 2) {
        showFieldError('userError', 'Enter a username.');
        userEl.classList.add('invalid');
        ok = false;
      } else { userEl.classList.remove('invalid'); }

      if (pass.length < 4) {
        showFieldError('passError', 'Password must be at least 4 characters.');
        passEl.classList.add('invalid');
        ok = false;
      } else { passEl.classList.remove('invalid'); }

      if (!ok) return;

      var btn = document.getElementById('loginBtn');
      btn.disabled = true;
      btn.querySelector('.btn-label').textContent = 'Signing in…';

      // Simulate latency
      setTimeout(function () {
        if (store.login(user, pass)) {
          showDashboard();
          toast('Welcome back, ' + user + '.');
        } else {
          btn.disabled = false;
          btn.querySelector('.btn-label').textContent = 'Sign in';
          showLoginError('Incorrect username or password. Try admin / ceramics.');
        }
      }, 450);
    });
  }

  function showFieldError(id, msg) {
    var el = document.getElementById(id);
    if (el) { el.textContent = msg; el.hidden = false; }
  }
  function clearLoginError() {
    var el = document.getElementById('loginError');
    if (el) el.hidden = true;
    ['userError', 'passError'].forEach(function (id) {
      var e = document.getElementById(id); if (e) e.hidden = true;
    });
  }
  function showLoginError(msg) {
    var el = document.getElementById('loginError');
    if (el) { el.textContent = msg; el.hidden = false; }
  }

  /* ---------- Tabs ---------- */
  function bindTabs() {
    var btns = document.querySelectorAll('.dash-nav-btn');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        switchTab(tab);
      });
    });

    // search
    var ps = document.getElementById('productSearch');
    if (ps) ps.addEventListener('input', function () {
      state.search.products = ps.value; renderProducts();
    });
    var ts = document.getElementById('postSearch');
    if (ts) ts.addEventListener('input', function () {
      state.search.microblog = ts.value; renderPosts();
    });

    // New button
    var nb = document.getElementById('newItemBtn');
    if (nb) nb.addEventListener('click', function () { openModal(null); });
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.dash-nav-btn').forEach(function (b) {
      var active = b.getAttribute('data-tab') === tab;
      b.classList.toggle('active', active);
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.getElementById('tab-products').hidden = (tab !== 'products');
    document.getElementById('tab-microblog').hidden = (tab !== 'microblog');

    var title = document.getElementById('dashTitle');
    var sub = document.getElementById('dashSub');
    var nb = document.getElementById('newItemBtn');
    if (tab === 'products') {
      title.textContent = 'Products';
      sub.textContent = 'Create, edit and remove pieces from the collection.';
      nb.textContent = '+ New product';
    } else {
      title.textContent = 'Journal';
      sub.textContent = 'Write, edit and remove studio updates.';
      nb.textContent = '+ New post';
    }
    renderCurrent();
  }

  function renderCurrent() {
    if (state.tab === 'products') renderProducts();
    else renderPosts();
  }

  /* ---------- Render products table ---------- */
  function renderProducts() {
    var body = document.getElementById('productsBody');
    var empty = document.getElementById('productsEmpty');
    var countEl = document.getElementById('productCount');
    if (!body) return;

    var items = store.getProducts();
    var q = (state.search.products || '').toLowerCase().trim();
    if (q) {
      items = items.filter(function (p) {
        return (p.name + ' ' + p.category + ' ' + (p.glaze || '')).toLowerCase().indexOf(q) >= 0;
      });
    }

    body.setAttribute('aria-busy', 'false');
    body.innerHTML = '';
    if (countEl) countEl.textContent = items.length + (items.length === 1 ? ' item' : ' items');

    if (!items.length) {
      empty.hidden = false;
      empty.querySelector('p').textContent = q ? 'No products match your search.' : 'No products yet. Create your first piece.';
      return;
    }
    empty.hidden = true;

    items.forEach(function (p) {
      body.appendChild(productRow(p));
    });
  }

  function productRow(p) {
    var tr = document.createElement('tr');
    var stockBadge = '';
    if (p.stock === 0) stockBadge = '<span class="badge-pill out">Out</span>';
    else if (p.stock <= 5) stockBadge = '<span class="badge-pill low">' + p.stock + ' left</span>';
    else stockBadge = '<span class="badge-pill ok">' + p.stock + ' in stock</span>';

    tr.innerHTML =
      '<td><div class="prod-name-cell"><span class="prod-thumb">' + store.productSVG(p.svgKey) + '</span>' +
        '<span><strong>' + escapeHTML(p.name) + '</strong><br/><span style="font-size:0.8rem;color:#5a6378">' + escapeHTML(p.glaze || '—') + '</span></span>' +
      '</div></td>' +
      '<td>' + escapeHTML(p.category) + '</td>' +
      '<td><strong>' + store.money(p.price) + '</strong></td>' +
      '<td>' + stockBadge + '</td>' +
      '<td class="col-actions"><div class="row-actions">' +
        '<button class="icon-btn" data-edit="' + p.id + '" aria-label="Edit ' + escapeHTML(p.name) + '">' + iconEdit() + '</button>' +
        '<button class="icon-btn danger" data-del="' + p.id + '" aria-label="Delete ' + escapeHTML(p.name) + '">' + iconTrash() + '</button>' +
      '</div></td>';

    tr.querySelector('[data-edit]').addEventListener('click', function () { openModal(p); });
    tr.querySelector('[data-del]').addEventListener('click', function () { confirmDelete('product', p); });
    return tr;
  }

  /* ---------- Render posts table ---------- */
  function renderPosts() {
    var body = document.getElementById('postsBody');
    var empty = document.getElementById('postsEmpty');
    var countEl = document.getElementById('postCount');
    if (!body) return;

    var items = store.getPosts().slice().sort(function (a, b) {
      return (b.date || '').localeCompare(a.date || '');
    });
    var q = (state.search.microblog || '').toLowerCase().trim();
    if (q) {
      items = items.filter(function (p) {
        return (p.title + ' ' + p.excerpt + ' ' + (p.tag || '')).toLowerCase().indexOf(q) >= 0;
      });
    }

    body.setAttribute('aria-busy', 'false');
    body.innerHTML = '';
    if (countEl) countEl.textContent = items.length + (items.length === 1 ? ' post' : ' posts');

    if (!items.length) {
      empty.hidden = false;
      empty.querySelector('p').textContent = q ? 'No posts match your search.' : 'No journal posts yet. Share a studio update.';
      return;
    }
    empty.hidden = true;

    items.forEach(function (p) {
      body.appendChild(postRow(p));
    });
  }

  function postRow(p) {
    var tr = document.createElement('tr');
    var excerpt = (p.excerpt || '').slice(0, 80);
    if ((p.excerpt || '').length > 80) excerpt += '…';
    tr.innerHTML =
      '<td><strong>' + escapeHTML(p.title) + '</strong> <span class="badge-pill ok" style="margin-left:6px">' + escapeHTML(p.tag || 'Studio') + '</span></td>' +
      '<td>' + store.formatDate(p.date) + '</td>' +
      '<td style="color:#5a6378;font-size:0.88rem">' + escapeHTML(excerpt) + '</td>' +
      '<td class="col-actions"><div class="row-actions">' +
        '<button class="icon-btn" data-edit="' + p.id + '" aria-label="Edit ' + escapeHTML(p.title) + '">' + iconEdit() + '</button>' +
        '<button class="icon-btn danger" data-del="' + p.id + '" aria-label="Delete ' + escapeHTML(p.title) + '">' + iconTrash() + '</button>' +
      '</div></td>';

    tr.querySelector('[data-edit]').addEventListener('click', function () { openModal(p); });
    tr.querySelector('[data-del]').addEventListener('click', function () { confirmDelete('post', p); });
    return tr;
  }

  /* ---------- Modal (shared CRUD form) ---------- */
  function bindModal() {
    var overlay = document.getElementById('modalOverlay');
    var close = document.getElementById('modalClose');
    var cancel = document.getElementById('modalCancel');
    var form = document.getElementById('modalForm');
    if (!overlay) return;

    close.addEventListener('click', closeModal);
    cancel.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) closeModal();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      saveFromModal();
    });
  }

  function openModal(item) {
    var fields = state.tab === 'products' ? PRODUCT_FIELDS : POST_FIELDS;
    state.editing = item ? Object.assign({}, item) : null;

    var title = document.getElementById('modalTitle');
    title.textContent = item
      ? ('Edit ' + (state.tab === 'products' ? 'product' : 'post'))
      : ('New ' + (state.tab === 'products' ? 'product' : 'post'));

    var container = document.getElementById('modalFields');
    container.innerHTML = '';
    fields.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'form-field';
      var val = item ? (item[f.name] != null ? item[f.name] : '') : (f.type === 'date' ? todayISO() : '');
      var label = '<label for="mf-' + f.name + '">' + f.label + (f.required ? ' <span style="color:#D87355">*</span>' : '') + '</label>';

      var input;
      if (f.type === 'select') {
        var opts = f.options.map(function (o) {
          var sel = String(val) === String(o) ? ' selected' : '';
          return '<option value="' + escapeHTML(o) + '"' + sel + '>' + escapeHTML(o) + '</option>';
        }).join('');
        input = '<select id="mf-' + f.name + '" name="' + f.name + '"' + (f.required ? ' required' : '') + '>' + opts + '</select>';
      } else if (f.type === 'textarea') {
        input = '<textarea id="mf-' + f.name + '" name="' + f.name + '" rows="3"' +
                (f.required ? ' required' : '') +
                (f.placeholder ? ' placeholder="' + escapeHTML(f.placeholder) + '"' : '') + '>' +
                escapeHTML(val) + '</textarea>';
      } else {
        input = '<input id="mf-' + f.name + '" name="' + f.name + '" type="' + f.type + '"' +
                (f.required ? ' required' : '') +
                (f.min != null ? ' min="' + f.min + '"' : '') +
                (f.step != null ? ' step="' + f.step + '"' : '') +
                (f.placeholder ? ' placeholder="' + escapeHTML(f.placeholder) + '"' : '') +
                ' value="' + escapeHTML(val) + '" />';
      }
      wrap.innerHTML = label + input + '<span class="field-error" id="err-' + f.name + '" hidden></span>';
      container.appendChild(wrap);
    });

    // clear modal error
    var mErr = document.getElementById('modalError');
    if (mErr) mErr.hidden = true;

    var overlay = document.getElementById('modalOverlay');
    overlay.hidden = false;
    // focus first field
    setTimeout(function () {
      var first = container.querySelector('input, select, textarea');
      if (first) first.focus();
    }, 50);
  }

  function closeModal() {
    var overlay = document.getElementById('modalOverlay');
    overlay.hidden = true;
    state.editing = null;
  }

  function saveFromModal() {
    var fields = state.tab === 'products' ? PRODUCT_FIELDS : POST_FIELDS;
    var data = {};
    var valid = true;

    fields.forEach(function (f) {
      var el = document.getElementById('mf-' + f.name);
      if (!el) return;
      var v = el.value.trim();
      var errEl = document.getElementById('err-' + f.name);
      el.classList.remove('invalid');
      if (errEl) { errEl.hidden = true; }

      if (f.required && !v) {
        valid = false;
        el.classList.add('invalid');
        if (errEl) { errEl.textContent = f.label + ' is required.'; errEl.hidden = false; }
        return;
      }
      if (f.type === 'number') {
        var num = Number(v);
        if (v && (isNaN(num) || num < 0)) {
          valid = false;
          el.classList.add('invalid');
          if (errEl) { errEl.textContent = 'Enter a valid number.'; errEl.hidden = false; }
          return;
        }
        data[f.name] = num;
      } else {
        data[f.name] = v;
      }
    });

    if (!valid) {
      var mErr = document.getElementById('modalError');
      if (mErr) { mErr.textContent = 'Please fix the highlighted fields.'; mErr.hidden = false; }
      return;
    }

    // preserve id when editing
    if (state.editing && state.editing.id) data.id = state.editing.id;

    if (state.tab === 'products') {
      store.saveProduct(data);
      toast('Product saved.', 'success');
      renderProducts();
    } else {
      store.savePost(data);
      toast('Post saved.', 'success');
      renderPosts();
    }
    closeModal();
  }

  /* ---------- Confirm delete ---------- */
  function bindConfirm() {
    var overlay = document.getElementById('confirmOverlay');
    var cancel = document.getElementById('confirmCancel');
    var ok = document.getElementById('confirmOk');
    if (!overlay) return;

    cancel.addEventListener('click', function () { overlay.hidden = true; state.pendingDelete = null; });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) { overlay.hidden = true; state.pendingDelete = null; }
    });
    ok.addEventListener('click', function () {
      if (!state.pendingDelete) return;
      var pd = state.pendingDelete;
      if (pd.type === 'product') {
        store.deleteProduct(pd.id);
        renderProducts();
        toast('Product deleted.', 'success');
      } else {
        store.deletePost(pd.id);
        renderPosts();
        toast('Post deleted.', 'success');
      }
      overlay.hidden = true;
      state.pendingDelete = null;
    });
  }

  function confirmDelete(type, item) {
    state.pendingDelete = { type: type, id: item.id };
    var overlay = document.getElementById('confirmOverlay');
    var text = document.getElementById('confirmText');
    var name = type === 'product' ? item.name : item.title;
    text.textContent = 'Delete "' + name + '"? This cannot be undone.';
    overlay.hidden = false;
    document.getElementById('confirmOk').focus();
  }

  /* ---------- Logout ---------- */
  function bindLogout() {
    var btn = document.getElementById('logoutBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      store.logout();
      showAuth();
      toast('Signed out.');
    });
  }

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg, kind) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.hidden = false;
    // force reflow then show
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.hidden = true; }, 400);
    }, 2400);
  }

  /* ---------- Icons ---------- */
  function iconEdit() {
    return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor"/></svg>';
  }
  function iconTrash() {
    return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7zm3-3h6v2H9V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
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
  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

})(window);
