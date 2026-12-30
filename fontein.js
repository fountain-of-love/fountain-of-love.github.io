/*
 * The fountain in the front door: an old stone fountain, drawn like an etching, with water that sprays across and falls
 * back into its basins, a fine mist of light that drifts out over the page (the wisdom it spreads), and now and then a
 * coin that is tossed in. Everything moves on a resting breath, never faster. A click on the hero tosses a coin too. See docs/signature.md, Part V.
 *
 * This site's own image, not part of the sjabloon (the same way as zon.js on yves-langeraert.github.io). It takes the
 * place of the sjabloon's image beside the title of the front door (the hero with beeld=eenmens, .onthaalhero) and draws
 * one canvas behind the whole band. The colours are the site's own (kleuren in site.yml): kleur for the water, blauw for
 * the ink of the stone, accent for the coin.
 *
 * Without motion (prefers-reduced-motion) the fountain is drawn still, with the arcs of its water, and no coin.
 * A fountain out of view does not move.
 */
(() => {
  const STIL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = 120;                        // gravity that shapes the arcs, in fountain units (a hundredth of its height) per s²
  const TRAAG = 3.5;                    // the light glides down the water this many times slower than water falls
  const ADEM = 5;                       // seconds of one breath of the streams: the sjabloon's tempo (2 s in, 3 s out)
  const G_MUNT = 30;                    // a gentler gravity for the coin and its splash: a slow, high arc
  const MUNT = { eerste: [5, 10], daarna: [40, 90] };     // seconds before the first coin, and between coins
  const PERKAMENT = [243, 232, 207];    // the parchment of the earlier site, behind the stone
  const WATER_LAAG = 24.6, WATER_HOOG = 62.3;             // the water surfaces of the lower basin and the upper bowl
  const TUIT = [0, 74.5];               // the spout at the top
  const RONDOM = Math.PI * 2;
  const willekeur = (a, b) => a + Math.random() * (b - a);
  const kant = () => (Math.random() < 0.5 ? -1 : 1);

  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    .onthaalhero.fontein{position:relative;isolation:isolate}
    .onthaalhero.fontein>.wrap{position:relative;z-index:1}
    .onthaalhero.fontein .held-beeld{visibility:hidden}
    .onthaalhero.fontein>canvas.fontein{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}` }));

  /* A colour of the site as [r, g, b]: the canvas turns any CSS colour into #rrggbb. */
  function rgb(ctx, css, standaard) {
    ctx.fillStyle = standaard; ctx.fillStyle = css || standaard;
    const h = ctx.fillStyle;
    return h.startsWith('#') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [0, 0, 0];
  }
  const tint = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  /* The path of water from (x0, y0) over an arc h units above its start to (x1, y1), under gravity g. Units, y up.
     T is the time of the whole fall; plaats(b, s) gives the point a fraction s along it. */
  function baan(x0, y0, x1, y1, h, g = G) {
    const vy = Math.sqrt(2 * g * h), T = vy / g + Math.sqrt(2 * (y0 + h - y1) / g);
    return { x0, y0, vx: (x1 - x0) / T, vy, T, g, eind: y1 };
  }
  const plaats = (b, s) => { const t = s * b.T; return [b.x0 + b.vx * t, b.y0 + b.vy * t - b.g * t * t / 2]; };
  const adem = t => (1 - Math.cos(t * RONDOM / ADEM)) / 2;   // 0 → 1 → 0 over one breath

  /* The streams of the fountain, fixed: a crown from the spout into the upper bowl, two wide arcs on each side that
     spray across into the lower basin, the overflow at the sides of the bowl, and a thin veil over its front edge.
     Each breathes with its own phase, spread by the golden ratio so no two rise together. */
  const STRALEN = [
    ...[5, 9, 13, 17].flatMap(x => [-1, 1].map(k => ({ van: TUIT, naar: [k * x, WATER_HOOG], h: 12 - x * 0.12, dik: 1 }))),
    ...[32, 37].flatMap(x => [-1, 1].map(k => ({ van: TUIT, naar: [k * x, WATER_LAAG], h: x === 32 ? 25 : 28, dik: 1.2, wijd: true }))),
    ...[25, 27.5, 30].flatMap(x => [-1, 1].map(k => ({ van: [k * 20.5, 61.8], naar: [k * x, WATER_LAAG], h: 0.8, dik: 0.8 }))),
    ...[-15, -10, -5, 0, 5, 10, 15].map(x => {
      const x1 = x * 1.25;
      return { van: [x, 62 - 3.6 * Math.sqrt(1 - (x / 21) ** 2)], naar: [x1, WATER_LAAG - 3.5 * Math.sqrt(1 - (x1 / 41) ** 2)], h: 0.4, dik: 0.7 };
    })
  ].map((s, i) => ({ ...s, fase: (i * 0.618) % 1 * ADEM, laag: s.naar[1] < 40 }));

  /* A stream as it stands at time t: a little higher and wider on the in-breath. */
  const nu = (s, t) => { const a = adem(t + s.fase); return baan(...s.van, s.naar[0] * (1 + 0.025 * a), s.naar[1], s.h * (1 + 0.07 * a)); };

  /* The stone, drawn once: plinth, lower basin, column, upper bowl and the vase with the spout, in ink on parchment. */
  function steen(ctx, p, u, inkt) {
    const lijn = (a) => { ctx.strokeStyle = tint(inkt, a); };
    const vul = tint(PERKAMENT, 1);
    const ovaal = (x, y, rx, ry, a0 = 0, a1 = RONDOM) => { const [cx, cy] = p(x, y); ctx.ellipse(cx, cy, rx * u, ry * u, 0, a0, a1); };
    const pad = (punten) => { ctx.beginPath(); punten.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](...p(x, y))); };
    /* Hatching: short lines that shade the right side of a shape, as an engraver does. */
    function arcering(x0, x1, y0, y1, stap = 1.6) {
      ctx.save(); ctx.clip(); lijn(0.22); ctx.lineWidth = Math.max(0.5, u * 0.12); ctx.beginPath();
      for (let x = x0; x < x1; x += stap) { ctx.moveTo(...p(x, y0)); ctx.lineTo(...p(x + 3, y1)); }
      ctx.stroke(); ctx.restore();
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.8, u * 0.22);

    /* The light of the square behind the fountain, and its shadow on the ground. */
    const [mx, my] = p(0, 45), licht = ctx.createRadialGradient(mx, my, 0, mx, my, 95 * u);
    licht.addColorStop(0, tint(PERKAMENT, 0.95)); licht.addColorStop(0.6, tint(PERKAMENT, 0.5)); licht.addColorStop(1, tint(PERKAMENT, 0));
    ctx.fillStyle = licht; ctx.beginPath(); ctx.arc(mx, my, 95 * u, 0, RONDOM); ctx.fill();
    ctx.fillStyle = tint(inkt, 0.07); ctx.beginPath(); ovaal(0, 0, 58, 4); ctx.fill();

    /* Two steps of the plinth. */
    for (const [w, y0, y1] of [[50, 0, 4], [46, 4, 8]]) {
      pad([[-w, y0], [w, y0], [w, y1], [-w, y1]]); ctx.closePath(); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
      pad([[w * 0.4, y0], [w, y0], [w, y1], [w * 0.4, y1]]); arcering(w * 0.4, w, y0, y1, 2.2);
    }
    /* The back of the lower basin's rim and its water. */
    ctx.beginPath(); ovaal(0, 24, 44, 6.5, Math.PI, RONDOM); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    ctx.beginPath(); ovaal(0, WATER_LAAG, 41, 5.5); ctx.fillStyle = tint(PERKAMENT, 1); ctx.fill();
    ctx.fillStyle = tint(inkt, 0.06); ctx.fill(); lijn(0.35); ctx.stroke();
    /* The column, fluted, with its base and capital. */
    pad([[-4, 22], [4, 22], [4, 54], [-4, 54]]); ctx.closePath(); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    pad([[1, 22], [4, 22], [4, 54], [1, 54]]); arcering(1, 4, 22, 54, 1.1);
    ctx.beginPath(); for (const x of [-2.4, -0.8, 0.8, 2.4]) { ctx.moveTo(...p(x, 28)); ctx.lineTo(...p(x, 51)); } lijn(0.4); ctx.stroke();
    for (const [y, w, d] of [[26, 6, 1.6], [53.5, 6.5, 1.4]]) { ctx.beginPath(); ovaal(0, y, w, d); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke(); }
    /* The upper bowl: its underside, its rim and its water. */
    ctx.beginPath(); ctx.moveTo(...p(-21, 62));
    ctx.bezierCurveTo(...p(-19, 56), ...p(-9, 54.5), ...p(-5, 54.5)); ctx.lineTo(...p(5, 54.5));
    ctx.bezierCurveTo(...p(9, 54.5), ...p(19, 56), ...p(21, 62)); ctx.closePath();
    ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke(); arcering(4, 21, 54, 62, 1.4);
    ctx.beginPath(); ovaal(0, 62, 21, 3.6); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    ctx.beginPath(); ovaal(0, WATER_HOOG, 19, 2.9); ctx.fillStyle = tint(inkt, 0.06); ctx.fill(); lijn(0.3); ctx.stroke();
    /* The vase that carries the spout. */
    pad([[-1.8, 62.3], [1.8, 62.3], [1.8, 66], [-1.8, 66]]); ctx.closePath(); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    ctx.beginPath(); ovaal(0, 69, 4.6, 3.6); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke(); arcering(1, 5, 65, 73, 1);
    pad([[-1.2, 72.4], [1.2, 72.4], [1.6, 74.2], [-1.6, 74.2]]); ctx.closePath(); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    /* The front of the lower basin: a fluted wall under the near half of the rim. */
    ctx.beginPath(); ctx.moveTo(...p(-44, 24)); ctx.bezierCurveTo(...p(-44, 14), ...p(-41, 9), ...p(-38, 8));
    ctx.lineTo(...p(38, 8)); ctx.bezierCurveTo(...p(41, 9), ...p(44, 14), ...p(44, 24)); ovaal(0, 24, 44, 6.5, 0, Math.PI);
    ctx.closePath(); ctx.fillStyle = vul; ctx.fill(); lijn(0.75); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.beginPath();
    for (let x = -38; x <= 38; x += 5.4) { ctx.moveTo(...p(x, 9)); ctx.quadraticCurveTo(...p(x * 1.08, 14), ...p(x * 1.1, 22)); }
    lijn(0.35); ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(...p(14, 24)); ctx.bezierCurveTo(...p(44, 18), ...p(44, 14), ...p(38, 8));
    ctx.lineTo(...p(14, 8)); ctx.closePath(); arcering(14, 44, 6, 26, 1.8);
    ctx.beginPath(); ovaal(0, 24, 44, 6.5, 0, Math.PI); lijn(0.85); ctx.stroke();
  }

  function fontein(band) {
    band.classList.add('fontein');
    const doek = document.createElement('canvas');
    doek.className = 'fontein';
    doek.setAttribute('role', 'img');
    doek.setAttribute('aria-label', 'An old stone fountain in a square, its water spraying across into its basin; now and then a coin is tossed in.');
    band.prepend(doek);
    const stenen = document.createElement('canvas');     // the stone, drawn once per size
    let ctx, b, h, u, cx, by, breed, water, inkt, goud;
    let spatten = [], kringen = [], nevel = [], munt = null, onder = null, glans = null, waar = [];
    let klok = 0, volgendeMunt = 0, vorig = 0, zichtbaar = false, beeld = 0;
    const p = (x, y) => [cx + x * u, by - y * u];        // fountain units (y up) to pixels

    function begin() {
      const dpr = Math.min(devicePixelRatio || 1, 2), naast = band.querySelector('.held-beeld');
      breed = naast && getComputedStyle(naast).display !== 'none';
      b = band.clientWidth;
      if (!breed) band.style.paddingBottom = `${Math.round(Math.min(b * 0.75, 300) + 24)}px`;   // room for it under the text
      else band.style.paddingBottom = '';
      h = band.clientHeight;
      if (!b || !h) return false;
      const H = breed ? Math.min(naast.getBoundingClientRect().width * 1.1, h * 0.8) : Math.min(b * 0.75, 300);
      u = H / 100;
      if (breed) {
        const r = naast.getBoundingClientRect(), o = band.getBoundingClientRect();
        cx = r.left - o.left + r.width / 2; by = Math.min(h * 0.94, r.top - o.top + r.height / 2 + H * 0.5);
      } else { cx = b / 2; by = h - 18; }
      for (const c of [doek, stenen]) { c.width = b * dpr; c.height = h * dpr; }
      ctx = doek.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = stenen.getContext('2d'); s.setTransform(dpr, 0, 0, dpr, 0, 0);
      const stijl = getComputedStyle(band);
      water = rgb(ctx, stijl.getPropertyValue('--kleur').trim(), '#0f5456');
      inkt = rgb(ctx, stijl.getPropertyValue('--blauw').trim(), '#122a33');
      goud = rgb(ctx, stijl.getPropertyValue('--accent').trim(), '#c9a24a');
      s.clearRect(0, 0, b, h);
      steen(s, p, u, inkt);
      spatten = []; kringen = []; nevel = []; munt = null; onder = null; glans = null; waar = STRALEN.map(() => 0);
      vorig = 0; volgendeMunt = willekeur(...MUNT.eerste);
      return true;
    }

    /* A coin, tossed from the visitor's side, low on the left, into the lower basin: a slow, high arc. */
    function werp() {
      if (munt || STIL) return;
      const x = kant() * willekeur(9, 24);
      munt = { ...baan(-80, -12, x, WATER_LAAG + willekeur(-2.5, 1.5), willekeur(78, 90), G_MUNT), t: 0, top: false };
    }

    function stap(dt) {
      klok += dt;
      /* The light along each stream: when it reaches the water, now and then a ripple, and from the wide arcs
         sometimes a speck of mist that drifts out across the page. */
      STRALEN.forEach((s, i) => {
        const v = waar[i];
        waar[i] = (v + dt / (nu(s, klok).T * TRAAG)) % 1;
        if (waar[i] >= v || !s.laag) return;
        const [x, y] = s.naar;
        if (Math.random() < 0.5) kringen.push({ x, y, t: 0, duur: 3.5, max: willekeur(2.5, 3.5), a: 0.22 });
        if (s.wijd && Math.random() < 0.7) nevel.push({ x, y: y + 2, vx: -willekeur(1.5, 4), vy: willekeur(0.4, 1.5), t: 0, duur: willekeur(9, 15), r: willekeur(0.4, 1) });
      });
      for (const k of kringen) k.t += dt;
      kringen = kringen.filter(k => k.t < k.duur);
      for (const n of nevel) { n.t += dt; n.x += n.vx * dt; n.y += n.vy * dt; }
      nevel = nevel.filter(n => n.t < n.duur);
      for (const d of spatten) d.t += dt;
      spatten = spatten.filter(d => d.t < d.T);

      volgendeMunt -= dt;
      if (volgendeMunt <= 0) { werp(); volgendeMunt = willekeur(...MUNT.daarna); }
      if (munt) {
        munt.t += dt;
        if (!munt.top && munt.t >= munt.vy / munt.g) { munt.top = true; const [x, y] = plaats(munt, munt.t / munt.T); glans = { x, y, t: 0 }; }
        if (munt.t >= munt.T) {                          // the coin lands: a soft splash, slow rings, and it sinks
          const [x, y] = plaats(munt, 1);
          for (let i = 0; i < 8; i++) spatten.push({ ...baan(x, y, x + willekeur(-6, 6), y + willekeur(-1, 1), willekeur(1.5, 4), G_MUNT), t: 0 });
          for (let i = 0; i < 3; i++) kringen.push({ x, y, t: -i * 0.6, duur: 4.5, max: 10 - i * 2, a: 0.45 });
          onder = { x, y, t: 0 };
          munt = null;
        }
      }
      if (glans) { glans.t += dt; if (glans.t > 1.4) glans = null; }
      if (onder) { onder.t += dt; if (onder.t > 4) onder = null; }
    }

    /* The streams: a wide, faint body of water with a finer line of light in it. */
    function stralen(t) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const banen = STRALEN.map(s => nu(s, t));
      for (const [breedte, a] of [[0.9, 0.09], [0.22, 0.26]]) {
        ctx.strokeStyle = tint(water, a);
        STRALEN.forEach((s, i) => {
          ctx.lineWidth = Math.max(0.6, u * breedte * s.dik);
          ctx.beginPath();
          for (let k = 0; k <= 28; k++) ctx[k ? 'lineTo' : 'moveTo'](...p(...plaats(banen[i], k / 28)));
          ctx.stroke();
        });
      }
      return banen;
    }

    function teken() {
      ctx.clearRect(0, 0, b, h);
      ctx.drawImage(stenen, 0, 0, b, h);
      /* The sinking coin, under the water. */
      if (onder) {
        const [x, y] = p(onder.x, onder.y);
        ctx.fillStyle = tint(goud, 0.6 * (1 - onder.t / 4));
        ctx.beginPath(); ctx.ellipse(x, y + onder.t * u * 0.4, 2.4 * u, 0.7 * u, 0, 0, RONDOM); ctx.fill();
      }
      /* Rings on the water, widening slowly. */
      ctx.lineWidth = Math.max(0.6, u * 0.14);
      for (const k of kringen) {
        if (k.t < 0) continue;
        const f = k.t / k.duur, [x, y] = p(k.x, k.y);
        ctx.strokeStyle = tint(water, k.a * (1 - f) ** 1.5);
        ctx.beginPath(); ctx.ellipse(x, y, k.max * Math.sqrt(f) * u + 1, k.max * Math.sqrt(f) * u * 0.28 + 0.5, 0, 0, RONDOM); ctx.stroke();
      }
      const banen = stralen(klok);
      /* Light gliding down each stream, three to a stream, appearing and fading. */
      STRALEN.forEach((s, i) => {
        for (let k = 0; k < 3; k++) {
          const f = (waar[i] + k / 3) % 1, [x, y] = p(...plaats(banen[i], f));
          ctx.fillStyle = tint(water, 0.4 * Math.sin(f * Math.PI));
          ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, u * 0.3 * s.dik), 0, RONDOM); ctx.fill();
        }
      });
      /* The splash of a coin. */
      ctx.fillStyle = tint(water, 0.35);
      for (const d of spatten) { const [x, y] = p(...plaats(d, d.t / d.T)); ctx.beginPath(); ctx.arc(x, y, Math.max(0.7, u * 0.25), 0, RONDOM); ctx.fill(); }
      /* The mist of light: gold and water, appearing and fading as it drifts. */
      nevel.forEach((n, i) => {
        const f = n.t / n.duur, [x, y] = p(n.x, n.y);
        ctx.fillStyle = tint(i % 2 ? goud : water, Math.sin(f * Math.PI) * 0.3);
        ctx.beginPath(); ctx.arc(x, y, n.r * u * 0.5 + 0.6, 0, RONDOM); ctx.fill();
      });
      /* The coin in flight, turning slowly, and its glint at the top of its arc. */
      if (munt) {
        const [x, y] = p(...plaats(munt, munt.t / munt.T)), rx = 2.6 * u * Math.max(0.12, Math.abs(Math.cos(munt.t * 2.5)));
        ctx.fillStyle = tint(goud, 1); ctx.strokeStyle = tint(goud.map(c => c * 0.7), 1); ctx.lineWidth = Math.max(0.6, u * 0.15);
        ctx.beginPath(); ctx.ellipse(x, y, rx, 2.6 * u, 0.2, 0, RONDOM); ctx.fill(); ctx.stroke();
      }
      if (glans) {
        const [x, y] = p(glans.x, glans.y), l = 6 * u * Math.sin(glans.t / 1.4 * Math.PI);
        ctx.strokeStyle = tint([255, 246, 214], 0.8); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.moveTo(x, y - l); ctx.lineTo(x, y + l); ctx.stroke();
      }
      /* Let the mist fade before the words, so the text stays easy to read. */
      const [rx] = p(-52, 0), [, ry] = p(0, 105);
      const rust = breed ? ctx.createLinearGradient(rx - 70 * u, 0, rx, 0) : ctx.createLinearGradient(0, ry - 30 * u, 0, ry);
      rust.addColorStop(0, 'rgba(0,0,0,0.85)'); rust.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = rust; ctx.fillRect(0, 0, breed ? rx : b, breed ? h : ry);
      ctx.globalCompositeOperation = 'source-over';
    }

    /* Still: the stone and its streams at rest, the way an etching would show them. */
    function stilBeeld() {
      ctx.clearRect(0, 0, b, h);
      ctx.drawImage(stenen, 0, 0, b, h);
      stralen(0);
    }

    function beweeg(tijd) {
      beeld = 0;
      if (!zichtbaar || document.hidden) { vorig = 0; return; }
      const dt = vorig ? Math.min(tijd - vorig, 50) / 1000 : 0;
      vorig = tijd;
      stap(dt); teken();
      beeld = requestAnimationFrame(beweeg);
    }
    const hervat = () => { if (zichtbaar && !document.hidden && !STIL && !beeld && ctx) beeld = requestAnimationFrame(beweeg); };
    function start() {
      if (!begin()) return;
      if (STIL) { stilBeeld(); return; }
      teken(); hervat();
    }

    band.addEventListener('click', e => { if (!e.target.closest('a,button,input,select,textarea,summary')) werp(); });
    new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; hervat(); }).observe(band);
    let wacht;
    new ResizeObserver(() => {
      if (!band.clientWidth || band.clientWidth === b) return;   // redraw only when the width really changed
      clearTimeout(wacht);
      if (!ctx) start(); else wacht = setTimeout(start, 200);
    }).observe(band);
    if (band.clientWidth) start();
    document.addEventListener('visibilitychange', hervat);
  }

  /* The sjabloon draws the pages after this script loads: give the front door its fountain once it appears. */
  const gedaan = new WeakSet();
  const vind = () => document.querySelectorAll('.onthaalhero').forEach(band => { if (!gedaan.has(band)) { gedaan.add(band); fontein(band); } });
  new MutationObserver(vind).observe(document.getElementById('inhoud'), { childList: true, subtree: true });
  vind();
})();
