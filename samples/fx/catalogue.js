/* Farrista catalogue add-on.
   Reads its palette and options from its own <script> data attributes, builds a catalogue
   section and a Book side panel, and inserts them into the host page. */
(function () {
  'use strict';
  var script = document.currentScript || document.querySelector('script[src$="catalogue.js"]');
  if (!script) return;
  var d = script.dataset;
  var root = document.documentElement.style;
  root.setProperty('--fx-bg', d.bg || '#ffffff');
  root.setProperty('--fx-ink', d.ink || '#111111');
  root.setProperty('--fx-muted', d.muted || '#555555');
  root.setProperty('--fx-accent', d.accent || '#9b2a2c');
  root.setProperty('--fx-accent-ink', d.accentInk || '#ffffff');
  root.setProperty('--fx-rule', d.rule || '#cccccc');

  var assets = d.assets || '../assets/';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var RUPEE = '₹';
  var UNIT = { chair: 20, table: 180, mandap: 2400, lights: 450 };
  var NAME = { chair: 'Banquet chairs', table: 'Draped tables', mandap: 'Floral mandap', lights: 'Diya lantern pillars' };
  var KEYS = ['chair', 'table', 'mandap', 'lights'];

  var SETUPS = [
    { id: 'haldi', name: 'Haldi and Mehendi', kind: 'Daytime set-up', blurb: 'A bright, simple courtyard for the morning.', desc: 'A single mandap under light drapes, three draped tables for family and two lantern pillars at the entrance.', counts: { chair: 20, table: 3, mandap: 1, lights: 2 }, video: 'decor-ceiling-drapes.mp4', still: 'farrista-mandap-courtyard.jpg' },
    { id: 'sangeet', name: 'Sangeet Night', kind: 'Evening set-up', blurb: 'Room for guests, lanterns for the evening.', desc: 'Six draped tables, a mandap for the ceremony and three lantern pillars that come into their own after dark.', counts: { chair: 40, table: 6, mandap: 1, lights: 3 }, video: 'diya-floral-offering.mp4', still: 'farrista-mandap-courtyard.jpg' },
    { id: 'royal', name: 'Royal Mandap', kind: 'Grand set-up', blurb: 'Two mandaps and full seating for a large family.', desc: 'Two mandaps, eight draped tables and four lantern pillars, for a courtyard of guests and a full programme.', counts: { chair: 64, table: 8, mandap: 2, lights: 4 }, video: 'wedding-table-decor-720.mp4', still: 'farrista-mandap-courtyard.jpg' },
    { id: 'lights', name: 'Courtyard Lights', kind: 'Night set-up', blurb: 'Lanterns first, for a courtyard without a mandap.', desc: 'Six lantern pillars and two draped tables, for the light without a full mandap.', counts: { chair: 16, table: 2, mandap: 0, lights: 6 }, video: 'hands-offering-diya.mp4', still: 'farrista-mandap-courtyard.jpg' }
  ];

  function inr(n) { return RUPEE + Math.round(n).toLocaleString('en-IN'); }
  function sum(c) { return KEYS.reduce(function (t, k) { return t + c[k] * UNIT[k]; }, 0); }
  function byId(id) { return SETUPS.filter(function (s) { return s.id === id; })[0]; }

  /* ---- catalogue section ---- */
  var sec = document.createElement('section');
  sec.className = 'fx-cat';
  sec.id = 'book';
  sec.setAttribute('aria-labelledby', 'fx-h');
  sec.innerHTML =
    '<div class="fx-wrap">' +
    '<h2 id="fx-h">' + (d.heading || 'Book a set-up from the catalogue') + '</h2>' +
    '<p class="fx-lede">' + (d.lede || 'Open any set-up to see its footage, every item and the total, before you hold a date.') + '</p>' +
    '<div class="fx-grid">' +
    SETUPS.map(function (s) {
      var media = '<video src="' + assets + s.video + '" poster="' + assets + s.still + '" muted loop playsinline preload="none" aria-hidden="true" data-fx-play></video>';
      return '<article class="fx-card">' +
        '<div class="fx-media">' + media + '</div>' +
        '<div class="fx-body"><span class="fx-kind">' + s.kind + '</span><h3>' + s.name + '</h3><p>' + s.blurb + '</p>' +
        '<div class="fx-foot"><span class="fx-price">' + inr(sum(s.counts)) + '</span>' +
        '<button type="button" class="fx-btn" data-fx-book="' + s.id + '" aria-haspopup="dialog">Book</button></div></div></article>';
    }).join('') +
    '</div></div>';

  var before = document.querySelector(d.before || 'footer');
  if (before) {
    before.parentNode.insertBefore(sec, before);
  } else {
    (document.querySelector('main') || document.body).appendChild(sec);
  }

  /* ---- Book side panel ---- */
  var dlg = document.createElement('dialog');
  dlg.className = 'fx-panel';
  dlg.id = 'fx-panel';
  dlg.setAttribute('aria-labelledby', 'fx-ptitle');
  dlg.innerHTML =
    '<div class="fx-inner">' +
    '<div class="fx-head"><div><h2 id="fx-ptitle">Set-up</h2><p class="fx-kind" id="fx-pkind"></p></div>' +
    '<button type="button" class="fx-close" id="fx-close">Close</button></div>' +
    '<div class="fx-pmedia" id="fx-pmedia"></div>' +
    '<p class="fx-desc" id="fx-pdesc"></p>' +
    '<table class="fx-lines"><thead><tr><th scope="col">Item</th><th scope="col" class="r">Qty</th><th scope="col" class="r">Unit</th><th scope="col" class="r">Amount</th></tr></thead><tbody id="fx-plines"></tbody></table>' +
    '<div class="fx-total"><span>Total</span><span class="big" id="fx-ptotal">&#8377;0</span></div>' +
    '<div class="fx-split" aria-label="Payment split">' +
    '<div>Token, 10%<b id="fx-ptoken">&#8377;0</b></div>' +
    '<div>Advance, 40%<b id="fx-padv">&#8377;0</b></div>' +
    '<div>Final, 50%<b id="fx-pfinal">&#8377;0</b></div></div>' +
    '<button type="button" class="fx-btn fx-hold" id="fx-hold">Hold this date</button>' +
    '<p class="fx-note">Sample only. Nothing is charged and no date is held.</p>' +
    '</div>';
  document.body.appendChild(dlg);

  var mediaEl = document.getElementById('fx-pmedia');
  var lastFocus = null;

  function fill(s) {
    document.getElementById('fx-ptitle').textContent = s.name;
    document.getElementById('fx-pkind').textContent = s.kind;
    document.getElementById('fx-pdesc').textContent = s.desc;
    mediaEl.innerHTML = '<video src="' + assets + s.video + '" poster="' + assets + s.still + '" muted loop playsinline preload="metadata" aria-hidden="true"></video>';
    document.getElementById('fx-plines').innerHTML = KEYS.filter(function (k) { return s.counts[k] > 0; }).map(function (k) {
      return '<tr><td>' + NAME[k] + '</td><td class="r">' + s.counts[k] + '</td><td class="r">' + inr(UNIT[k]) +
        '</td><td class="r">' + inr(s.counts[k] * UNIT[k]) + '</td></tr>';
    }).join('');
    var t = sum(s.counts), token = Math.round(t * 0.1), adv = Math.round(t * 0.4);
    document.getElementById('fx-ptotal').textContent = inr(t);
    document.getElementById('fx-ptoken').textContent = inr(token);
    document.getElementById('fx-padv').textContent = inr(adv);
    document.getElementById('fx-pfinal').textContent = inr(t - token - adv);
    var hold = document.getElementById('fx-hold');
    hold.disabled = false;
    hold.textContent = 'Hold this date';
  }

  function open(id, trigger) {
    var s = byId(id);
    if (!s) return;
    lastFocus = trigger || null;
    fill(s);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var v = mediaEl.querySelector('video');
    if (v && !reduce) v.play().catch(function () {});
    document.getElementById('fx-close').focus();
  }
  function close() {
    var v = mediaEl.querySelector('video');
    if (v) v.pause();
    if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
    if (lastFocus) lastFocus.focus();
  }

  sec.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-fx-book]');
    if (b) open(b.dataset.fxBook, b);
  });
  document.getElementById('fx-close').addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.addEventListener('close', function () { var v = mediaEl.querySelector('video'); if (v) v.pause(); });
  document.getElementById('fx-hold').addEventListener('click', function () {
    this.textContent = 'Sample: no date is held';
    this.disabled = true;
  });

  /* card footage plays on hover, desktop only; poster shows otherwise */
  if (!reduce && fine) {
    [].forEach.call(sec.querySelectorAll('[data-fx-play]'), function (v) {
      var card = v.closest('.fx-card');
      card.addEventListener('pointerenter', function () {
        if (v.preload === 'none') { v.preload = 'metadata'; v.load(); }
        v.play().catch(function () {});
      });
      card.addEventListener('pointerleave', function () { v.pause(); });
    });
  }
})();
