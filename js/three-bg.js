/* =====================================================================
   three-bg.js — lightweight scroll-responsive Three.js background
   - Uses WebGLRenderer (WebGL fallback; WebGPU detected & logged).
   - Floating ceramic-form shapes that drift and react to scroll.
   - Respects prefers-reduced-motion (renders static frame only).
   - Degrades gracefully if Three.js fails to load (CSS fallback shows).
   ===================================================================== */
(function (global) {
  'use strict';

  var canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Detect WebGPU support (informational); we always use WebGL for stability.
  var webgpuSupported = !!(navigator.gpu);
  if (webgpuSupported) {
    console.info('[Kiln & Clay] WebGPU detected. Using WebGL renderer for broad compatibility.');
  } else {
    console.info('[Kiln & Clay] WebGPU unavailable. Using WebGL renderer.');
  }

  // Bail if Three.js didn't load.
  if (typeof THREE === 'undefined') {
    console.warn('[Kiln & Clay] Three.js not loaded — using CSS background fallback.');
    return; // CSS #bg-fallback remains visible
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    console.warn('[Kiln & Clay] WebGL init failed — CSS fallback.', e);
    return;
  }

  renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
  renderer.setSize(global.innerWidth, global.innerHeight, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, global.innerWidth / global.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 8);

  // Palette mirrors the brand
  var COLORS = {
    cream: 0xD3BBA3,
    olive: 0x8B865C,
    terracotta: 0xD87355,
    navy: 0x0F1B36
  };

  // Lights
  var ambient = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambient);
  var key = new THREE.DirectionalLight(0xffffff, 0.7);
  key.position.set(5, 6, 7);
  scene.add(key);
  var rim = new THREE.DirectionalLight(0xD87355, 0.35);
  rim.position.set(-6, -3, 4);
  scene.add(rim);

  // ---- Build a cluster of "ceramic form" meshes ----
  var forms = [];
  var formCount = reduced ? 5 : 9;

  function makeForm(index) {
    var geom;
    var r = 0.35 + Math.random() * 0.5;
    var kind = index % 4;
    if (kind === 0) {
      // vase-like: lathe geometry
      var points = [];
      for (var i = 0; i <= 10; i++) {
        var t = i / 10;
        var y = (t - 0.5) * 2;
        var rad = r * (0.6 + 0.4 * Math.sin(t * Math.PI));
        points.push(new THREE.Vector2(Math.max(rad, 0.05), y));
      }
      geom = new THREE.LatheGeometry(points, 24);
    } else if (kind === 1) {
      geom = new THREE.SphereGeometry(r, 24, 18);
    } else if (kind === 2) {
      geom = new THREE.CylinderGeometry(r * 0.8, r, r * 1.6, 24);
    } else {
      geom = new THREE.TorusGeometry(r, r * 0.32, 16, 32);
    }

    var palette = [COLORS.cream, COLORS.olive, COLORS.terracotta];
    var color = palette[index % palette.length];
    var mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.55,
      metalness: 0.05,
      flatShading: false,
      transparent: true,
      opacity: 0.42
    });
    var mesh = new THREE.Mesh(geom, mat);

    // distribute across the field, biased away from the center-left
    // where the hero copy lives (keeps text legible)
    var xBias = (Math.random() < 0.5) ? -(2 + Math.random() * 4) : (2 + Math.random() * 4);
    mesh.position.set(
      xBias,
      (Math.random() - 0.5) * 7,
      -3 - Math.random() * 4
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    mesh.userData = {
      baseY: mesh.position.y,
      floatSpeed: 0.3 + Math.random() * 0.5,
      floatAmp: 0.2 + Math.random() * 0.35,
      rotSpeed: (Math.random() - 0.5) * 0.4,
      scrollFactor: 0.5 + Math.random() * 1.2
    };
    scene.add(mesh);
    forms.push(mesh);
  }

  for (var f = 0; f < formCount; f++) makeForm(f);

  // Soft particle dust
  var dustCount = reduced ? 40 : 120;
  var dustGeom = new THREE.BufferGeometry();
  var dustPos = new Float32Array(dustCount * 3);
  for (var d = 0; d < dustCount; d++) {
    dustPos[d * 3] = (Math.random() - 0.5) * 20;
    dustPos[d * 3 + 1] = (Math.random() - 0.5) * 14;
    dustPos[d * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  var dustMat = new THREE.PointsMaterial({
    color: COLORS.navy,
    size: 0.04,
    transparent: true,
    opacity: 0.22,
    sizeAttenuation: true
  });
  var dust = new THREE.Points(dustGeom, dustMat);
  scene.add(dust);

  // Mark canvas active so CSS fallback hides
  canvas.classList.add('active');

  // ---- Scroll & pointer state ----
  var scrollY = 0;
  var targetScroll = 0;
  var pointerX = 0, pointerY = 0;
  var targetPX = 0, targetPY = 0;

  function onScroll() {
    targetScroll = global.scrollY || global.pageYOffset || 0;
  }
  function onPointerMove(e) {
    targetPX = (e.clientX / global.innerWidth - 0.5) * 2;
    targetPY = (e.clientY / global.innerHeight - 0.5) * 2;
  }
  global.addEventListener('scroll', onScroll, { passive: true });
  global.addEventListener('pointermove', onPointerMove, { passive: true });

  // ---- Resize ----
  function onResize() {
    var w = global.innerWidth, h = global.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
  }
  global.addEventListener('resize', onResize);

  // ---- Visibility: pause when tab hidden ----
  var visible = true;
  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden;
    if (visible && !reduced) requestAnimationFrame(loop);
  });

  // ---- Animation loop ----
  var clock = new THREE.Clock();
  var maxScroll = Math.max(document.body.scrollHeight - global.innerHeight, 1);

  function loop() {
    if (!visible) return;
    if (reduced) {
      // Render one static frame then stop.
      renderer.render(scene, camera);
      return;
    }
    requestAnimationFrame(loop);

    var t = clock.getElapsedTime();
    maxScroll = Math.max(document.body.scrollHeight - global.innerHeight, 1);

    // smooth scroll & pointer
    scrollY += (targetScroll - scrollY) * 0.08;
    pointerX += (targetPX - pointerX) * 0.05;
    pointerY += (targetPY - pointerY) * 0.05;

    var scrollNorm = scrollY / maxScroll; // 0..1

    for (var i = 0; i < forms.length; i++) {
      var m = forms[i];
      var u = m.userData;
      m.position.y = u.baseY + Math.sin(t * u.floatSpeed + i) * u.floatAmp;
      m.position.x += (pointerX * 0.6 - m.position.x * 0.0) * 0.0; // keep x
      m.rotation.x += u.rotSpeed * 0.01;
      m.rotation.y += u.rotSpeed * 0.008;
      // scroll-driven vertical drift + z push
      m.position.z = -2 - scrollNorm * u.scrollFactor * 2;
    }

    // camera parallax with pointer + scroll
    camera.position.x = pointerX * 0.6;
    camera.position.y = -pointerY * 0.4 + scrollNorm * 1.2;
    camera.lookAt(0, scrollNorm * 0.4, 0);

    // dust drift
    dust.rotation.y = t * 0.02;
    dust.rotation.x = scrollNorm * 0.2;

    renderer.render(scene, camera);
  }

  // Start
  onResize();
  requestAnimationFrame(loop);

  // Expose for debug
  global.KCThree = { scene: scene, camera: camera, forms: forms };
})(window);
