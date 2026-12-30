/*
 * Bouwstenen (presentatielaag): elke soort blok uit paginas/*.md wordt hier één band op de pagina.
 * Een blok is gewone data; deze functies maken er HTML van, met esc() voor elke tekst. Wat elke soort vraagt,
 * staat in docs/SJABLOON.md; hoe ze eruitzien, live in design/bouwstenen.html.
 *
 * Velden die elke soort kent: anker (adres en ankerpunt), kort (label in de subnavigatie), boven (bovenschrift),
 * titel, intro (alinea's; de eerste leest als lead), slot (een slotzin met accentlijn), verder ([href, tekst]).
 */
const Bouwstenen = (() => {
  /* Een titel mag één nadruk dragen: *zo* wordt <em>zo</em>. De rest is gewone, ontsnapte tekst. */
  const nadruk = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const lijstVan = x => x == null ? [] : [].concat(x);
  const alineas = (lijst, klasse = '') => lijstVan(lijst).map(t => `<p${klasse ? ` class="${klasse}"` : ''}>${esc(t)}</p>`).join('');

  /* Een href uit de inhoud: een gewoon adres, of een sleutel uit SITE (contact, broncode, licentie, privacyverklaring).
   * Bestaat de sleutel (nog) niet, dan is er geen adres: null. */
  function adres(href, site) {
    if (href === 'contact') return site.contact ? 'mailto:' + site.contact : null;
    if (['broncode', 'licentie', 'privacyverklaring'].includes(href)) return site[href] || null;
    return href;
  }

  /* Knoppen: [tekst, href, 'vol'?]. Een knop zonder adres verdwijnt; voor contact zegt de site dan waarom. */
  function Knoppen(knoppen, site) {
    const lijst = lijstVan(knoppen), getoond = lijst.filter(([, href]) => adres(href, site));
    const zonderContact = lijst.some(([, href]) => href === 'contact') && !site.contact;
    return (getoond.length ? `<div class="rij">${getoond.map(([tekst, href, vol]) =>
      `<a class="btn${vol ? ' vol' : ''}" href="${esc(adres(href, site))}">${esc(tekst)}</a>`).join('')}</div>` : '')
      + (zonderContact ? '<p class="statusnoot">Er is nog geen contactadres.</p>' : '');
  }

  const Aanhef = b => (b.boven || b.titel || b.intro) ? `<div class="aanhef">
    ${b.boven ? `<p class="boven">${esc(b.boven)}</p>` : ''}${b.titel ? `<h2>${nadruk(b.titel)}</h2>` : ''}
    ${lijstVan(b.intro).map((t, i) => `<p${i ? '' : ' class="lead"'}>${esc(t)}</p>`).join('')}</div>` : '';
  const Slotzin = b => b.slot ? `<p class="pijnslot">${esc(b.slot)}</p>` : '';
  const Verder = (b, klasse = '') => b.verder ? `<p class="doorgang${klasse}"><a href="${esc(b.verder[0])}">${esc(b.verder[1])}${icoon('pijl')}</a></p>` : '';

  /* Eén band: de vaste schil rond elk blok. */
  const Band = (b, inhoud, klasse = '') =>
    `<div class="band blok-${b.soort}${klasse ? ' ' + klasse : ''}"${b.anker ? ` id="${esc(b.anker)}"` : ''}><div class="wrap">${inhoud}</div></div>`;
  /* Een band met de gewone opbouw: aanhef, het eigen deel, slotzin, verder. */
  const Gewoon = (b, kern, klasse) => Band(b, Aanhef(b) + kern + Slotzin(b) + Verder(b), klasse);

  /* De beelden naast de titel van een lichte hero (beeld: eenmens, weegschaal of kompas). Elk tekent zichzelf; de beweging
   * staat in css/site.css. */
  const schaal = x => `<g transform="translate(${x} 0)"><g class="tegen-a"><g class="tegen-b">
      <path class="koord" d="M0 0L-19 44M0 0L19 44"/><path class="schotel" d="M-25 44h50a25 13 0 0 1-50 0Z"/></g></g></g>`;
  /* Een zaad zoals in een zonnebloem: stip i staat op i × de gulden hoek (137,508°), op een straal die met √i groeit.
   * Van stip `eerste` tot `laatste`, zodat het midden vrij blijft; de buitenste stip ligt op `straal`. Elke 13de stip
   * draagt het accent. De stippen worden iets groter naar buiten en verschijnen in zes golven van binnen naar buiten. */
  function zaad({ eerste = 4, laatste = 104, straal = 85, klein = 1.5, groot = 2.8 } = {}) {
    const hoek = 137.508 * Math.PI / 180, stap = straal / Math.sqrt(laatste), een = x => Math.round(x * 10) / 10;
    let stippen = '';
    for (let i = eerste; i <= laatste; i++) {
      const deel = (i - eerste) / (laatste - eerste), r = stap * Math.sqrt(i);
      const golf = 1 + Math.min(5, Math.floor(deel * 6)), accent = i % 13 === 0 ? ' accent' : '';
      stippen += `<circle class="zaadstip golf${golf}${accent}" cx="${een(r * Math.cos(i * hoek))}" cy="${een(r * Math.sin(i * hoek))}" r="${een(klein + (groot - klein) * deel)}"/>`;
    }
    return stippen;
  }
  /* De vier windstreken van een oude atlas: een fijne lijn door het midden, met een pijlpunt aan elk einde. */
  const windstreken = [0, 90, 180, 270].map(graden =>
    `<path transform="rotate(${graden})" d="M0 0V-96M-4-88L0-96L4-88"/>`).join('');
  const BEELDEN = {
    /* Eén mens: een warme stip met zachte kringen die rustig ademen. */
    eenmens: `<svg class="held-beeld eenmens" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle class="kring3" r="88"/><circle class="kring2" r="60"/><circle class="kring1" r="34"/><circle class="stip" r="7"/></svg>`,
    /* Een weegschaal die evenwicht zoekt en het nooit helemaal vindt: de balk wiegt, de schalen hangen mee. */
    weegschaal: `<svg class="held-beeld wiegende-weegschaal" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle class="kring" r="88"/>
      <path class="voet" d="M0-52V66M-30 70h60"/>
      <g transform="translate(0 -52)"><g class="wieg-a"><g class="wieg-b">
        <path class="balk" d="M-68 0H68"/>${schaal(-68)}${schaal(68)}</g></g></g>
      <circle class="spil" cy="-52" r="5"/></svg>`,
    /* Het zaadkompas: de kaart (vier windstreken), het patroon dat zich herhaalt (een zaad in de gulden hoek) en
     * het vuur in het midden, met drie kringen die rustig ademen. Wat veel tradities delen, geen bijzonder heilig teken. */
    kompas: `<svg class="held-beeld kompas" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle class="kring3" r="92"/><circle class="kring2" r="64"/><circle class="kring1" r="36"/>
      <g class="windstreken">${windstreken}</g>
      <g class="zaad">${zaad()}</g>
      <circle class="gloed" r="13"/><circle class="vuur" r="8"/><circle class="kern" r="3.5"/></svg>`
  };

  /* Een portiek (zuilen): gelijke zuilen onder één dak, in groepen. De maten zijn eenheden van de viewBox; de SVG schaalt mee.
   * rand: links en rechts, breed: een zuil, tussen: zuilen in één groep, kloof: tussen groepen, overstek: kap en voet. */
  const MAAT = { rand: 28, breed: 40, tussen: 16, kloof: 52, overstek: 6, kap: 10, schacht: 220, fronton: 84, balk: 44, trede: 12 };

  /* Opeenvolgende zuilen met dezelfde groep vormen één groep, in de volgorde van de bron; elke zuil krijgt haar x. */
  function groepeer(zuilen) {
    const groepen = [];
    let x = MAAT.rand;
    for (const z of zuilen) {
      const laatste = groepen[groepen.length - 1];
      if (laatste && laatste.naam === z.groep) x += MAAT.tussen;
      else { if (laatste) x += MAAT.kloof; groepen.push({ naam: z.groep, begin: x, zuilen: [] }); }
      groepen[groepen.length - 1].zuilen.push({ ...z, x });
      x += MAAT.breed;
      groepen[groepen.length - 1].eind = x;
    }
    return { groepen, breedte: x + MAAT.rand };
  }

  /* Eén zuil: kap, schacht en voet, met de naam rechtop op de schacht. Met href is de zuil een link naar haar wereld. */
  function zuil(z, boven) {
    const { breed, overstek, kap, schacht } = MAAT, midden = z.x + breed / 2, my = boven + kap + schacht / 2;
    const vorm = `<title>${esc(z.titel)}</title>
      <rect class="zuil-kap" x="${z.x - overstek}" y="${boven}" width="${breed + 2 * overstek}" height="${kap}"/>
      <rect class="zuil-schacht" x="${z.x}" y="${boven + kap}" width="${breed}" height="${schacht}"/>
      <rect class="zuil-kap" x="${z.x - overstek}" y="${boven + kap + schacht}" width="${breed + 2 * overstek}" height="${kap}"/>
      <text class="zuil-naam" x="${midden}" y="${my}" transform="rotate(-90 ${midden} ${my})" aria-hidden="true">${esc(z.titel)}</text>`;
    return z.href ? `<a class="zuil" href="${esc(z.href)}" aria-label="${esc(z.titel)}">${vorm}</a>` : `<g class="zuil">${vorm}</g>`;
  }

  /* De groepen onder de portiek, als HTML zodat ze leesbaar blijven: op brede schermen elk onder zijn zuilen
   * (kolommen in dezelfde verhouding als de SVG), op smalle een lijst met de namen van de werelden erbij. */
  function groepLabels(groepen, breedte) {
    const kolommen = groepen.map((g, i) => {
      const links = i ? g.begin - MAAT.kloof / 2 : 0, rechts = i < groepen.length - 1 ? g.eind + MAAT.kloof / 2 : breedte;
      return `${rechts - links}fr`;
    }).join(' ');
    return `<ol class="zuil-groepen" style="grid-template-columns:${kolommen}">${groepen.map(g => {
      const [klein, vet] = String(g.naam ?? '').includes(' · ') ? g.naam.split(' · ') : ['', g.naam ?? ''];
      return `<li>${klein ? `<span>${esc(klein)}</span>` : ''}${vet ? `<b>${esc(vet)}</b>` : ''}<ul class="zuil-namen">${g.zuilen.map(z =>
        `<li>${z.href ? `<a href="${esc(z.href)}">${esc(z.titel)}</a>` : esc(z.titel)}</li>`).join('')}</ul></li>`;
    }).join('')}</ol>`;
  }

  /* De hele portiek: fronton en balk (met de tekst van het dak) over alle zuilen, twee treden eronder. */
  function Portiek(b) {
    const { groepen, breedte } = groepeer(lijstVan(b.zuilen));
    const { fronton, balk, kap, schacht, trede } = MAAT, rand = MAAT.rand - 14;
    const boven = fronton + balk, onder = boven + 2 * kap + schacht, hoogte = onder + 2 * trede;
    const dak = typeof b.dak === 'string' ? b.dak : '';
    return `<figure class="portiek"><svg viewBox="0 0 ${breedte} ${hoogte}" role="group" aria-label="${esc(dak || b.titel || '')}">
      <path class="fronton" d="M${rand} ${fronton}L${breedte / 2} 4L${breedte - rand} ${fronton}Z"/>
      <rect class="balk" x="${rand}" y="${fronton}" width="${breedte - 2 * rand}" height="${balk}"/>
      ${dak ? `<text class="dak-tekst" x="${breedte / 2}" y="${fronton + balk / 2}" aria-hidden="true">${esc(dak)}</text>` : ''}
      ${groepen.flatMap(g => g.zuilen).map(z => zuil(z, boven)).join('')}
      <rect class="trede" x="${rand}" y="${onder}" width="${breedte - 2 * rand}" height="${trede}"/>
      <rect class="trede" x="${rand - 12}" y="${onder + trede}" width="${breedte - 2 * rand + 24}" height="${trede}"/>
    </svg>${groepLabels(groepen, breedte)}</figure>`;
  }

  /* Een matrix: een tabel van tegels, de rijen en kolommen als koppen. Een tegel met uitleg is een knop die haar uitleg
   * onder de tabel opent (js/kern/app.js, matrices); een lege tegel (leeg of ?) is een open plaats, gestippeld. */
  const isOpen = t => !t || t === '?';
  const eersteZin = t => /^.*?[.!?](?=\s|$)/.exec(t || '')?.[0] || t || '';
  const metLinks = stukken => stukken.map(d => d.href ? `<a href="${esc(d.href)}">${esc(d.tekst)}</a>` : esc(d.tekst)).join('');
  function Matrix(b) {
    const [as, ...kolommen] = lijstVan(b.kolommen), details = lijstVan(b.details);
    const uitlegVan = (rij, kolom) => details.find(d => d.rij === rij && d.kolom === kolom);
    const tegel = (tekst, rij, kolom) => {
      const d = uitlegVan(rij, kolom), open = isOpen(tekst), klasse = `tegel${open ? ' open' : ''}`, naam = open ? 'open' : esc(tekst);
      if (!d) return `<span class="${klasse}">${naam}</span>`;
      return `<button class="${klasse}" type="button" aria-expanded="false" aria-controls="${esc(d.anker)}" data-tegel="${esc(d.anker)}"${
        d.alineas[0] ? ` title="${esc(eersteZin(d.alineas[0]))}"` : ''}>${naam}</button>`;
    };
    const tabel = `<div class="matrix-veld" role="region" aria-label="${esc(b.titel || 'Matrix')}" tabindex="0"><table class="matrix">
      <thead><tr><th scope="col">${esc(as)}</th>${kolommen.map(k => `<th scope="col">${esc(k)}</th>`).join('')}</tr></thead>
      <tbody>${lijstVan(b.rijen).map(([rij, ...cellen]) => `<tr><th scope="row">${esc(rij)}</th>${cellen.map((c, i) =>
        `<td>${tegel(c, rij, kolommen[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const waarde = d => lijstVan(b.rijen).find(r => r[0] === d.rij)?.[kolommen.indexOf(d.kolom) + 1];
    const uitleg = details.map(d => `<section class="tegel-uitleg" id="${esc(d.anker)}" hidden>
      <p class="boven">${esc(d.rij)} · ${esc(d.kolom)}</p><h3>${isOpen(waarde(d)) ? 'Open' : esc(waarde(d))}</h3>
      ${alineas(d.alineas)}${d.items.length ? `<ul>${d.items.map(i => `<li>${metLinks(i)}</li>`).join('')}</ul>` : ''}
      ${d.status ? `<p class="statusnoot">Status: ${esc(d.status)}</p>` : ''}</section>`).join('');
    return tabel + (details.length ? `<div class="matrix-uitleg">${uitleg}</div>` : '');
  }

  const soorten = {
    /* De opening van een pagina. Met een beeld (eenmens, weegschaal, kompas) licht en ruim (de voordeur), met vorm 'donker'
     * dezelfde voordeur op de blend; zonder beeld de blend met het spiraalmotief. */
    hero(b, site) {
      const boven = [b.boven, b.status && site.status].filter(Boolean).join(' ');
      const tekst = `<div>${boven ? `<p class="boven">${esc(boven)}</p>` : ''}<h1>${nadruk(b.titel)}</h1>
        ${b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}${Knoppen(b.knoppen, site)}${Verder(b, ' links')}${b.noot ? `<p class="statusnoot">${esc(b.noot)}</p>` : ''}</div>`;
      if (BEELDEN[b.beeld]) return `<div class="band onthaalhero${b.vorm === 'donker' ? ' held-donker' : ''} blok-hero"><div class="wrap onthaal-held">${tekst}${BEELDEN[b.beeld]}</div></div>`;
      return `<div class="band hero blok-hero"><svg class="spiraal-bg" viewBox="0 0 400 400" aria-hidden="true"><path data-spiraal/></svg><div class="wrap">${tekst}</div></div>`;
    },
    /* Lopende tekst, met knoppen als het blok tot iets uitnodigt. */
    tekst: (b, site) => Gewoon(b, (b.alineas ? `<div class="alineas">${alineas(b.alineas)}</div>` : '') + Knoppen(b.knoppen, site)),
    /* Een lijst. vlakken: [kop, uitleg] in zachte vlakken; vinken: met een vinkje; punten: neutraal, met een streepje. */
    lijst(b) {
      if (b.vorm === 'vlakken') return Gewoon(b, `<ul class="herkenbaar evenwichtig">${lijstVan(b.items).map(i => {
        const [kop, uitleg] = lijstVan(i);
        return `<li><b>${esc(kop)}</b>${uitleg ? `<p>${esc(uitleg)}</p>` : ''}</li>`;
      }).join('')}</ul>`);
      const teken = b.vorm === 'punten' ? 'streep' : 'vink';
      return Gewoon(b, `<ul class="afvink lijst-${teken}">${lijstVan(b.items).map(t => `<li>${icoon(teken)}<span>${esc(t)}</span></li>`).join('')}</ul>`);
    },
    /* Kaarten met icoon, titel en tekst; met href wordt de hele kaart een link. vorm 'tegels': kleiner, in een dichter rooster.
     * open=0: de kaarten beginnen dicht; de aanhef (bovenschrift, titel, intro) is de knop die ze ontvouwt. */
    kaarten(b) {
      const kaart = k => {
        const binnen = `${k.icoon ? icoon(k.icoon) : ''}<h3>${esc(k.titel)}</h3>${k.tekst ? `<p>${esc(k.tekst)}</p>` : ''}${k.href ? `<span class="meer">${esc(k.meer || 'Lees meer')}</span>` : ''}`;
        return k.href ? `<li><a class="blokkaart" href="${esc(k.href)}">${binnen}</a></li>` : `<li><div class="blokkaart">${binnen}</div></li>`;
      };
      const lijst = `<ul class="kaarten${b.vorm === 'tegels' ? ' tegels' : ''}">${lijstVan(b.kaarten).map(kaart).join('')}</ul>`;
      if (b.open === 0) return Band(b, `<details class="ontvouw"><summary>${Aanhef(b)}</summary>${lijst}</details>${Slotzin(b)}${Verder(b)}`);
      return Gewoon(b, lijst);
    },
    /* Een portiek: gelijke zuilen in groepen onder één dak (dak), elke zuil een link. Zie Portiek hierboven. */
    zuilen: (b, site) => Gewoon(b, Portiek(b) + Knoppen(b.knoppen, site)),
    /* Twee kolommen: wat wel (met vinkje) en wat niet (met streepje). */
    tweeluik(b) {
      const kolom = (k, soort) => k ? `<div class="${soort}"><h4>${esc(k.titel)}</h4><ul>${lijstVan(k.items).map(t =>
        `<li>${soort === 'wel' ? icoon('vink') : ''}<span>${esc(t)}</span></li>`).join('')}</ul></div>` : '';
      return Gewoon(b, `<div class="welniet">${kolom(b.wel, 'wel')}${kolom(b.niet, 'niet')}</div>`);
    },
    /* Genummerde stappen: [titel, tekst] of enkel een titel. */
    stappen: b => Gewoon(b, `<ol class="stappen">${lijstVan(b.stappen).map(s => {
      const [titel, tekst] = lijstVan(s);
      return `<li><b>${esc(titel)}</b>${tekst ? `<span>${esc(tekst)}</span>` : ''}</li>`;
    }).join('')}</ol>`),
    /* Uitklappers: [titel, tekst of alinea's]. De vraag is zichtbaar, het antwoord één klik ver. */
    uitklappers: b => Gewoon(b, `<div class="uitklappers">${lijstVan(b.items).map(([titel, tekst]) =>
      `<details class="verder"><summary>${esc(titel)}</summary>${alineas(tekst)}</details>`).join('')}</div>`),
    /* Een persoonlijke noot: de eerste `open` alinea's als citaat, de rest achter "Lees verder". */
    noot(b) {
      const al = lijstVan(b.alineas), open = b.open ?? al.length;
      const rest = al.slice(open);
      return Gewoon(b, `<blockquote class="citaat noot">${alineas(al.slice(0, open))}${rest.length
        ? `<details class="lees-verder"><summary>Lees verder</summary>${alineas(rest)}</details>` : ''}</blockquote>`);
    },
    /* Een matrix: hoe een patroon terugkeert over rijen en kolommen, elke tegel met haar uitleg. Zie Matrix hierboven. */
    matrix: (b, site) => Gewoon(b, Matrix(b) + Knoppen(b.knoppen, site)),
    /* De donkere afsluiting van een pagina, met ten hoogste drie wegen verder: [href, icoon, titel, tekst, linktekst]. */
    slot: b => Band(b, `<div class="kop-ic">${b.icoon ? icoon(b.icoon) : ''}<h2>${esc(b.titel)}</h2></div>${b.intro ? `<p>${esc(b.intro)}</p>` : ''}
      <div class="drie">${lijstVan(b.wegen).slice(0, 3).map(([href, ic, titel, tekst, meer]) =>
        `<a class="leerkaart" href="${esc(href)}">${icoon(ic)}<h3>${esc(titel)}</h3><p>${esc(tekst)}</p><span class="meer">${esc(meer)}</span></a>`).join('')}</div>`, 'donker slot')
  };

  /* Eén blok tekenen. Een onbekende soort tekent niets: het model heeft ze al als fout gemeld. */
  const teken = (b, site) => soorten[b.soort] ? soorten[b.soort](b, site) : '';
  return { soorten: Object.keys(soorten), teken, adres, nadruk };
})();
