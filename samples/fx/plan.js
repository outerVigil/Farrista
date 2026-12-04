/* Farrista plan add-on: the business model in one block.
   Packages or build your own, per-item steppers, the itemised total, the 10/40/50 payment
   split, and a three.js courtyard preview driven by the same quantities. Palette comes from
   data attributes. */
(function () {
  'use strict';
  var script = document.currentScript || document.querySelector('script[src$="plan.js"]');
  if (!script) return;
  var d = script.dataset;
  var rs = document.documentElement.style;
  rs.setProperty('--pl-bg', d.bg || '#ffffff');
  rs.setProperty('--pl-ink', d.ink || '#111111');
  rs.setProperty('--pl-muted', d.muted || '#555555');
  rs.setProperty('--pl-accent', d.accent || '#9b2a2c');
  rs.setProperty('--pl-accent-ink', d.accentInk || '#ffffff');
  rs.setProperty('--pl-rule', d.rule || '#cccccc');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RUPEE = '₹';
  var UNIT = { chair: 20, table: 180, mandap: 2400, lights: 450 };
  var LABEL = { chair: 'Chairs', table: 'Draped tables', mandap: 'Floral mandap', lights: 'Diya lantern pillars' };
  var SINGULAR = { chair: 'chair', table: 'table', mandap: 'mandap', lights: 'lantern pillar' };
  var LIMITS = { chair: [0, 80], table: [0, 12], mandap: [0, 3], lights: [0, 10] };
  var KEYS = ['chair', 'table', 'mandap', 'lights'];
  var PACKAGES = [
    { id: 'haldi', name: 'Haldi and Mehendi', counts: { chair: 20, table: 3, mandap: 1, lights: 2 }, note: 'Bright, simple courtyard for the morning ceremony.' },
    { id: 'sangeet', name: 'Sangeet Night', counts: { chair: 40, table: 6, mandap: 1, lights: 3 }, note: 'Room for guests, with lanterns for the evening.' },
    { id: 'royal', name: 'Royal Mandap', counts: { chair: 64, table: 8, mandap: 2, lights: 4 }, note: 'Two mandaps and full seating for a large family.' },
    { id: 'lights', name: 'Courtyard Lights', counts: { chair: 16, table: 2, mandap: 0, lights: 6 }, note: 'Lanterns first, for a courtyard without a mandap.' }
  ];
  function inr(n) { return RUPEE + Math.round(n).toLocaleString('en-IN'); }

  var state = {
    counts: { chair: 24, table: 4, mandap: 1, lights: 2 },
    pkg: 'custom'
  };

  /* ---- section ---- */
  var sec = document.createElement('section');
  sec.className = 'pl-sec';
  sec.id = 'build';
  sec.setAttribute('aria-labelledby', 'pl-h');
  sec.innerHTML =
    '<div class="pl-wrap">' +
    '<h2 id="pl-h">' + (d.heading || 'Choose a package, or build your own.') + '</h2>' +
    '<p class="pl-lede">Packages use the same unit prices as building separately. Change any quantity and your plan becomes custom.</p>' +
    '<div class="pl-grid">' +
    '<div class="pl-col">' +
    '<fieldset class="pl-pkgs"><legend>Packages</legend><div id="pl-pkgs"></div></fieldset>' +
    '<div id="pl-items" class="pl-items"></div>' +
    '</div>' +
    '<div class="pl-col">' +
    '<figure class="pl-stage" id="pl-stage">' +
    '<canvas id="pl-canvas" role="img" aria-label="3D preview of your courtyard plan"></canvas>' +
    '<figcaption class="pl-fb">The 3D preview needs a browser with WebGL. The breakdown still shows the full plan.</figcaption>' +
    '</figure>' +
    '<div class="pl-cams" role="group" aria-label="Camera">' +
    '<button type="button" data-cam="overview" aria-pressed="true">Full courtyard</button>' +
    '<button type="button" data-cam="mandap" aria-pressed="false">Mandap</button>' +
    '<button type="button" data-cam="seating" aria-pressed="false">Seating</button>' +
    '</div>' +
    '<p class="pl-note">Drag to turn the courtyard. The 3D view shows the same quantities as your breakdown.</p>' +
    '</div>' +
    '</div>' +
    '<div class="pl-ledger-wrap">' +
    '<table class="pl-ledger"><thead><tr><th scope="col">Item</th><th scope="col" class="r">Qty</th><th scope="col" class="r">Unit</th><th scope="col" class="r">Amount</th></tr></thead><tbody id="pl-ledger"></tbody></table>' +
    '<div class="pl-total"><span>Farrista total</span><span class="big" id="pl-total">&#8377;0</span></div>' +
    '<div class="pl-split" aria-label="Payment split">' +
    '<div>Token, 10%<b id="pl-token">&#8377;0</b></div>' +
    '<div>Advance, 40%<b id="pl-adv">&#8377;0</b></div>' +
    '<div>Final, 50%<b id="pl-final">&#8377;0</b></div>' +
    '</div>' +
    '<button type="button" class="pl-btn" id="pl-hold">Hold this date</button>' +
    '<p class="pl-note">Sample only. Nothing is charged and no date is held.</p>' +
    '</div>' +
    '</div>';

  var before = document.querySelector(d.before || 'footer');
  if (before) before.parentNode.insertBefore(sec, before);
  else (document.querySelector('main') || document.body).appendChild(sec);

  /* ---- packages and steppers ---- */
  var pkgBox = document.getElementById('pl-pkgs');
  var itemsBox = document.getElementById('pl-items');
  var ledger = document.getElementById('pl-ledger');

  function buildPackages() {
    var rows = PACKAGES.map(function (p) {
      var t = KEYS.reduce(function (s, k) { return s + p.counts[k] * UNIT[k]; }, 0);
      return '<label class="pl-pkg"><input type="radio" name="pl-pkg" value="' + p.id + '"' + (state.pkg === p.id ? ' checked' : '') + '>' +
        '<span class="n">' + p.name + '</span><span class="p num">' + inr(t) + '</span>' +
        '<span class="dsc">' + p.note + ' ' + p.counts.chair + ' chairs, ' + p.counts.table + ' tables, ' + p.counts.mandap + ' mandap, ' + p.counts.lights + ' lanterns.</span></label>';
    });
    rows.push('<label class="pl-pkg"><input type="radio" name="pl-pkg" value="custom"' + (state.pkg === 'custom' ? ' checked' : '') + '>' +
      '<span class="n">My own plan</span><span class="p" aria-hidden="true"></span><span class="dsc">Set every quantity yourself below.</span></label>');
    pkgBox.innerHTML = rows.join('');
  }

  function renderItems() {
    itemsBox.innerHTML = KEYS.map(function (k) {
      return '<div class="pl-item"><div class="nm">' + LABEL[k] + '<small>' + inr(UNIT[k]) + ' each</small></div>' +
        '<div class="pl-stepper">' +
        '<button type="button" data-k="' + k + '" data-d="-1" aria-label="Remove one ' + SINGULAR[k] + '">&minus;</button>' +
        '<output class="num" id="pl-q-' + k + '">' + state.counts[k] + '</output>' +
        '<button type="button" data-k="' + k + '" data-d="1" aria-label="Add one ' + SINGULAR[k] + '">+</button></div></div>';
    }).join('');
  }

  pkgBox.addEventListener('change', function (e) {
    var v = e.target.value;
    state.pkg = v;
    if (v !== 'custom') {
      var p = PACKAGES.filter(function (x) { return x.id === v; })[0];
      Object.assign(state.counts, p.counts);
    }
    renderItems();
    update();
  });

  itemsBox.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]');
    if (!b) return;
    var k = b.dataset.k, lim = LIMITS[k];
    state.counts[k] = Math.min(lim[1], Math.max(lim[0], state.counts[k] + parseInt(b.dataset.d, 10)));
    state.pkg = 'custom';
    buildPackages();
    renderItems();
    update();
  });

  /* ---- breakdown and payment ---- */
  function update() {
    var total = 0;
    ledger.innerHTML = KEYS.map(function (k) {
      var qty = state.counts[k], amount = qty * UNIT[k];
      total += amount;
      return '<tr><td>' + LABEL[k] + '</td><td class="r num">' + qty + '</td>' +
        '<td class="r num">' + inr(UNIT[k]) + '</td><td class="r num">' + inr(amount) + '</td></tr>';
    }).join('');
    var token = Math.round(total * 0.1), adv = Math.round(total * 0.4);
    document.getElementById('pl-total').textContent = inr(total);
    document.getElementById('pl-token').textContent = inr(token);
    document.getElementById('pl-adv').textContent = inr(adv);
    document.getElementById('pl-final').textContent = inr(total - token - adv);
    var hold = document.getElementById('pl-hold');
    hold.disabled = false;
    hold.textContent = 'Hold this date';
    if (scene3d) scene3d.rebuild(state.counts);
  }

  document.getElementById('pl-hold').addEventListener('click', function () {
    this.textContent = 'Sample: no date is held';
    this.disabled = true;
  });

  /* ---- 3D preview (same layout as the Farrista studio) ---- */
  var canvas = document.getElementById('pl-canvas');
  var stage = document.getElementById('pl-stage');
  var scene3d = null;

  function createScene(canvasEl) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e1c1a);
    scene.fog = new THREE.Fog(0x1e1c1a, 20, 36);
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

    scene.add(new THREE.HemisphereLight(0xf5dfb8, 0x2a2118, 0.7));
    var sun = new THREE.DirectionalLight(0xffd9a0, 1.6);
    sun.position.set(9, 16, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    var ground = new THREE.Mesh(new THREE.CircleGeometry(20, 64), new THREE.MeshStandardMaterial({ color: 0x4a3d30, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    var aisle = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 11), new THREE.MeshStandardMaterial({ color: 0x8a1b2c, roughness: 0.9 }));
    aisle.rotation.x = -Math.PI / 2;
    aisle.position.set(0, 0.01, 2.2);
    aisle.receiveShadow = true;
    scene.add(aisle);

    var gold = new THREE.MeshStandardMaterial({ color: 0xd9a64a, roughness: 0.3, metalness: 0.35 });
    var brass = new THREE.MeshStandardMaterial({ color: 0xb08338, roughness: 0.4, metalness: 0.3 });
    var ivory = new THREE.MeshStandardMaterial({ color: 0xf4ecdf, roughness: 0.9 });
    var marble = new THREE.MeshStandardMaterial({ color: 0xeee8dd, roughness: 0.3 });
    var sindoor = new THREE.MeshStandardMaterial({ color: 0x9e2a3c, roughness: 0.85, side: THREE.DoubleSide });
    var glow = new THREE.MeshStandardMaterial({ color: 0xffd778, emissive: 0xffb347, emissiveIntensity: 1.4 });

    var chairSeat = new THREE.BoxGeometry(0.4, 0.025, 0.4);
    var chairCushion = new THREE.BoxGeometry(0.34, 0.035, 0.34);
    var chairBack = new THREE.BoxGeometry(0.34, 0.36, 0.02);
    var chairLeg = new THREE.CylinderGeometry(0.014, 0.02, 0.44, 8);
    var tableTop = new THREE.CylinderGeometry(0.8, 0.8, 0.02, 40);
    var tablePedestal = new THREE.CylinderGeometry(0.06, 0.14, 0.72, 16);
    var dais = new THREE.BoxGeometry(4, 0.4, 4);
    var pillar = new THREE.CylinderGeometry(0.07, 0.1, 2.9, 16);
    var canopy = new THREE.SphereGeometry(2.7, 40, 14, 0, Math.PI * 2, 0, Math.PI / 3);
    var drape = new THREE.PlaneGeometry(3, 1.6);
    var lanternBody = new THREE.CylinderGeometry(0.06, 0.12, 1.8, 16);
    var lanternFlame = new THREE.SphereGeometry(0.17, 14, 10);

    var group = new THREE.Group();
    scene.add(group);

    function chair(x, z, yaw) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = yaw;
      var seat = new THREE.Mesh(chairSeat, gold); seat.position.y = 0.45; seat.castShadow = true; g.add(seat);
      var cush = new THREE.Mesh(chairCushion, ivory); cush.position.y = 0.478; g.add(cush);
      var back = new THREE.Mesh(chairBack, gold); back.position.set(0, 0.66, -0.2); back.castShadow = true; g.add(back);
      [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(function (p) {
        var leg = new THREE.Mesh(chairLeg, gold); leg.position.set(p[0], 0.22, p[1]); leg.castShadow = true; g.add(leg);
      });
      return g;
    }
    function table(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      var top = new THREE.Mesh(tableTop, ivory); top.position.y = 0.75; top.receiveShadow = true; top.castShadow = true; g.add(top);
      var ped = new THREE.Mesh(tablePedestal, gold); ped.position.y = 0.37; ped.castShadow = true; g.add(ped);
      return g;
    }
    function mandap(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      var base = new THREE.Mesh(dais, marble); base.position.y = 0.2; base.castShadow = true; base.receiveShadow = true; g.add(base);
      [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].forEach(function (p) {
        var pl = new THREE.Mesh(pillar, gold); pl.position.set(p[0], 1.85, p[1]); pl.castShadow = true; g.add(pl);
      });
      var roof = new THREE.Mesh(canopy, ivory); roof.position.y = 1.95; roof.castShadow = true; g.add(roof);
      [[0, -1.5, 0], [1.5, 0, Math.PI / 2], [0, 1.5, 0], [-1.5, 0, Math.PI / 2]].forEach(function (p) {
        var dr = new THREE.Mesh(drape, sindoor); dr.position.set(p[0], 2.2, p[1]); dr.rotation.y = p[2]; g.add(dr);
      });
      var fire = new THREE.Mesh(lanternFlame, glow); fire.position.y = 0.7; g.add(fire);
      return g;
    }
    function lantern(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      var body = new THREE.Mesh(lanternBody, brass); body.position.y = 0.9; body.castShadow = true; g.add(body);
      var flame = new THREE.Mesh(lanternFlame, glow); flame.position.y = 1.98; g.add(flame);
      return g;
    }

    function rebuild(counts) {
      group.clear();
      var mandapSpots = [[0, -3.4], [-4.5, -2.6], [4.5, -2.6]];
      for (var i = 0; i < counts.mandap; i++) group.add(mandap(mandapSpots[i][0], mandapSpots[i][1]));

      var tables = [];
      for (i = 0; i < counts.table; i++) {
        var side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2);
        var pos = [side * 3.4, -0.6 + row * 2.6];
        tables.push(pos);
        group.add(table(pos[0], pos[1]));
      }

      var perTable = Math.ceil(counts.chair / Math.max(tables.length, 1));
      for (i = 0; i < counts.chair; i++) {
        if (tables.length) {
          var tp = tables[Math.floor(i / perTable)];
          var a = ((i % perTable) / perTable) * Math.PI * 2;
          // Back sits on local -z, so yaw -a - PI/2 turns the seat toward the table.
          group.add(chair(tp[0] + Math.cos(a) * 1.15, tp[1] + Math.sin(a) * 1.15, -a - Math.PI / 2));
        } else {
          var b = (i / counts.chair) * Math.PI * 2;
          group.add(chair(Math.cos(b) * 3.8, Math.sin(b) * 3.8 + 1.5, -b - Math.PI / 2));
        }
      }

      for (i = 0; i < counts.lights; i++) {
        var s = i % 2 === 0 ? -1 : 1, r = Math.floor(i / 2);
        group.add(lantern(s * 1.5, -0.2 + r * 2.9));
      }
    }

    var presets = {
      overview: { theta: 0.72, phi: 0.92, radius: 13.5, target: [0, 0.8, -0.6] },
      mandap: { theta: 0.2, phi: 1.05, radius: 7.2, target: [0, 1.2, -3.2] },
      seating: { theta: 1.15, phi: 0.85, radius: 8.6, target: [0, 0.6, 2.0] }
    };
    var orbit = { theta: presets.overview.theta, phi: presets.overview.phi, radius: presets.overview.radius, target: new THREE.Vector3(0, 0.8, -0.6) };
    var visible = true;

    sec.querySelectorAll('[data-cam]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sec.querySelectorAll('[data-cam]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        var p = presets[btn.dataset.cam];
        orbit.theta = p.theta; orbit.phi = p.phi; orbit.radius = p.radius;
        orbit.target.set(p.target[0], p.target[1], p.target[2]);
      });
    });

    var dragging = false, px = 0, py = 0;
    canvasEl.addEventListener('pointerdown', function (e) { dragging = true; px = e.clientX; py = e.clientY; canvasEl.setPointerCapture(e.pointerId); });
    canvasEl.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      orbit.theta += (e.clientX - px) * 0.008;
      orbit.phi = Math.max(0.35, Math.min(1.42, orbit.phi - (e.clientY - py) * 0.006));
      px = e.clientX; py = e.clientY;
    });
    canvasEl.addEventListener('pointerup', function () { dragging = false; });
    canvasEl.addEventListener('pointercancel', function () { dragging = false; });
    canvasEl.addEventListener('wheel', function (e) {
      e.preventDefault();
      orbit.radius = Math.max(5, Math.min(20, orbit.radius + e.deltaY * 0.01));
    }, { passive: false });

    function resize() {
      var w = canvasEl.clientWidth, h = canvasEl.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvasEl);
    resize();
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(canvasEl);

    (function loop() {
      requestAnimationFrame(loop);
      if (!visible) return;
      if (!dragging && !reduce) orbit.theta += 0.0016;
      var t = orbit.target, sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
      camera.position.set(t.x + orbit.radius * sp * Math.cos(orbit.theta), t.y + orbit.radius * cp, t.z + orbit.radius * sp * Math.sin(orbit.theta));
      camera.lookAt(t);
      renderer.render(scene, camera);
    })();

    return { rebuild: rebuild };
  }

  function startScene() {
    try {
      scene3d = createScene(canvas);
    } catch (err) {
      stage.classList.add('pl-nogl');
      scene3d = null;
    }
    update();
  }

  buildPackages();
  renderItems();
  update();

  if (window.THREE) {
    startScene();
  } else {
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
    s.onload = startScene;
    s.onerror = function () { stage.classList.add('pl-nogl'); };
    document.head.appendChild(s);
  }
})();
