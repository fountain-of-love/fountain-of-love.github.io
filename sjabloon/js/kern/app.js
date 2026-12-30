/*
 * De app (presentatielaag): zet het model uit js/kern/site.js op de pagina. Identiteit, kop, pagina's, voet en routing.
 * Kent geen inhoud: alles wat specifiek is, komt uit het model. Gestart door js/start.js.
 */
const SiteApp = (() => {
  const alle = sel => document.querySelectorAll(sel);

  /* Identiteit: kleuren, naam, beeldmerk (js/kern/basis.js) en de omschrijving voor zoekmachines. */
  function identiteit(site) {
    pasIdentiteitToe(site);
    vulBeeldmerk(site);
    if (site.omschrijving) document.querySelector('meta[name=description]')?.setAttribute('content', site.omschrijving);
  }

  /* Het hoofdmenu: de pagina's met menu: true, elk met zijn icoon. */
  const menu = model => model.menu.map(p =>
    `<a href="#${esc(p.id)}" data-pagina="${esc(p.id)}">${p.icoon ? icoon(p.icoon) : ''}${esc(p.titel)}</a>`).join('');

  /* Een subnavigatie, wanneer een pagina drie of meer blokken met een kort label heeft. Ze staat na de hero. */
  function subnavigatie(p) {
    const ankers = p.blokken.filter(b => b.anker && b.kort);
    return ankers.length >= 3 ? `<nav class="band sub scroll" aria-label="Op deze pagina"><div class="wrap rij">${ankers.map(b =>
      `<a href="#${esc(b.anker)}">${esc(b.kort)}</a>`).join('')}</div></nav>` : '';
  }

  function pagina(p, site) {
    const banden = p.blokken.map(b => Bouwstenen.teken(b, site));
    banden.splice(p.blokken[0]?.soort === 'hero' ? 1 : 0, 0, subnavigatie(p));   // de subnavigatie staat na de hero
    const blokken = banden.join('');
    return `<section class="view" id="${esc(p.id)}" aria-label="${esc(p.titel)}">${blokken}</section>`;
  }

  /* De voet: beeldmerk, zin en stand; de pagina's; eigen kolommen; contact. */
  function voet(model) {
    const { site } = model;
    const link = ([tekst, href]) => { const a = Bouwstenen.adres(href, site); return a ? `<a href="${esc(a)}">${esc(tekst)}</a>` : ''; };
    const stand = [site.status && `${site.naam} is ${site.status}.`, site.laatstNagekeken && `Laatst nagekeken op ${datum(site.laatstNagekeken)}.`].filter(Boolean).join(' ');
    return `<div class="wrap voet">
      <div><div class="logo"><i data-merk></i><span data-naam></span></div>${site.voet?.zin ? `<p class="klein">${esc(site.voet.zin)}</p>` : ''}${stand ? `<p class="klein">${esc(stand)}</p>` : ''}</div>
      <div><b>Pagina's</b>${model.menu.map(p => `<a href="#${esc(p.id)}">${esc(p.titel)}</a>`).join('')}</div>
      ${(site.voet?.kolommen || []).map(k => `<div><b>${esc(k.titel)}</b>${k.links.map(link).join('')}</div>`).join('')}
      <div><b>Contact</b>${site.contact ? `<a href="mailto:${esc(site.contact)}">${esc(site.contact)}</a>` : '<span>Nog geen contactadres.</span>'}
        <span class="klein">${site.privacyverklaring ? `<a href="${esc(site.privacyverklaring)}">Privacyverklaring</a>` : 'Nog geen privacyverklaring: we verzamelen geen gegevens.'}</span></div>
    </div>`;
  }

  /* Fouten in de inhoud: zichtbaar bovenaan en in de console, zodat ze niet ongemerkt online gaan. */
  function toonFouten(fouten) {
    if (!fouten.length) return;
    fouten.forEach(f => console.error('Inhoud:', f));
    document.querySelector('main').insertAdjacentHTML('afterbegin', `<div class="band inhoudsfout" role="alert"><div class="wrap">
      <b>De inhoud bevat ${fouten.length === 1 ? 'een fout' : fouten.length + ' fouten'}</b><ul>${fouten.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div></div>`);
  }

  /* Routing: een hash is een pagina (#werking) of een anker binnen een pagina (#principes). Zonder hash: de voordeur.
   * Binnen dezelfde pagina glijdt de site naar het doel; een andere pagina verschijnt zacht, bovenaan of bij het doel. */
  function routing(model) {
    const toon = id => {
      alle('.view').forEach(v => v.classList.toggle('aan', v.id === id));
      alle('nav[aria-label=Hoofdmenu] a').forEach(a => a.toggleAttribute('aria-current', a.dataset.pagina === id));
      const p = model.paginas.find(x => x.id === id);
      document.title = id === model.voordeur ? model.site.naam : `${p.titel} · ${model.site.naam}`;
    };
    let eerste = true;
    const route = () => {
      const anker = decodeURIComponent(location.hash.slice(1));
      const id = model.paginaVan(anker) || model.voordeur;
      const doel = (anker && document.getElementById(anker)) || document.getElementById(id);
      const zelfde = !eerste && document.getElementById(id).classList.contains('aan');
      eerste = false;
      if (zelfde) { glijd(doel.id === id ? document.body : doel); return; }
      toon(id);
      if (doel.id === id) scrollTo(0, 0); else doel.scrollIntoView();
    };
    addEventListener('hashchange', route);
    glijdLinks({
      magGlijden: (doel, a) => doel.closest('.view')?.classList.contains('aan') && a.getAttribute('href') !== location.hash,
      naKlik: () => dispatchEvent(new HashChangeEvent('hashchange'))
    });
    route();
  }

  /* Matrices: een tegel opent haar uitleg onder de tabel; nog eens klikken of Escape sluit ze. Het adres wordt het anker
   * van de tegel, zodat ze te delen is, en wie met dat adres komt, vindt ze open. Zonder hashchange (replaceState): de
   * routing hoeft niet te glijden. Staat vóór de routing, zodat de uitleg al open is wanneer die ernaartoe gaat. */
  function matrices() {
    const zet = (knop, aan) => {
      knop.setAttribute('aria-expanded', aan);
      document.getElementById(knop.dataset.tegel).hidden = !aan;
    };
    const open = anker => {
      const knop = anker && document.querySelector(`[data-tegel="${CSS.escape(anker)}"]`);
      if (!knop) return null;
      knop.closest('.blok-matrix').querySelectorAll('[data-tegel][aria-expanded=true]').forEach(k => zet(k, false));
      zet(knop, true);
      return document.getElementById(anker);
    };
    const sluit = knop => {
      zet(knop, false);
      history.replaceState(null, '', '#' + knop.closest('.blok-matrix').id);
    };
    document.addEventListener('click', e => {
      const knop = e.target.closest('[data-tegel]');
      if (!knop) return;
      if (knop.getAttribute('aria-expanded') === 'true') { sluit(knop); return; }
      const uitleg = open(knop.dataset.tegel);
      history.replaceState(null, '', '#' + knop.dataset.tegel);
      if (uitleg.getBoundingClientRect().top > innerHeight * 0.8) uitleg.scrollIntoView({ block: 'nearest', behavior: rustig() ? 'auto' : 'smooth' });
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const knop = e.target.closest?.('.blok-matrix')?.querySelector('[data-tegel][aria-expanded=true]');
      if (knop) { sluit(knop); knop.focus(); }
    });
    const vanAdres = () => open(decodeURIComponent(location.hash.slice(1)));
    addEventListener('hashchange', vanAdres);
    vanAdres();
  }

  /* Schermritme: de hoogte van kop en subnavigatie als CSS-variabelen, zodat ankers eronder landen. */
  function meet() {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--kop', document.querySelector('.top').offsetHeight + 'px');
      const sub = document.querySelector('.view.aan>.sub');
      if (sub?.offsetHeight) document.documentElement.style.setProperty('--subnav', sub.offsetHeight + 'px');
    }).observe(document.body);
  }

  function start(model) {
    const { site } = model;
    document.querySelector('nav[aria-label=Hoofdmenu]').innerHTML = menu(model);
    document.querySelector('main').innerHTML = model.paginas.map(p => pagina(p, site)).join('');
    document.querySelector('footer').innerHTML = voet(model);
    document.querySelector('.top .logo').href = '#' + model.voordeur;
    identiteit(site);
    toonFouten(model.fouten);
    tekenSpiraal();
    vulIconen();
    meet();
    blijfAfwisselen();   // papier en zacht wisselen af per pagina (js/kern/basis.js)
    matrices();
    routing(model);
    alle('nav.sub').forEach(nav => Hier(nav.querySelectorAll('a[href^="#"]')));
  }

  return { start };
})();
