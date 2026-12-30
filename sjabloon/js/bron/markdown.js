/*
 * Een pagina in Markdown lezen (persistentielaag): maakt van paginas/<id>.md dezelfde gewone data als de kern verwacht
 * ({ titel, menu, icoon, blokken: [...] }). Het model (js/kern/site.js) en de weergave (js/kern/blokken.js) merken
 * niet dat de inhoud uit Markdown komt. De afspraken staan in docs/MARKDOWN.md; kort:
 *
 *   ---                                   kop van de pagina (YAML): titel, menu, icoon
 *   <!-- #waarom .tekst kort=Waarom -->   wat de kern nodig heeft, onzichtbaar in een Markdown-lezer
 *   *Waar het wringt*                     een schuine regel vlak boven de titel: het bovenschrift
 *   ## Titel                              een # of ## begint een blok
 *   alinea's vóór de structuur            de intro (in een hero: de lead)
 *   - lijst / 1. lijst                    de items van een lijst of de stappen; **Kop**: uitleg geeft [kop, uitleg]
 *   ### Deel                              een kaart, uitklapper, kant van een tweeluik, weg in een slot of zuil
 *   ---                                   in een tekstblok: scheidt de intro van de alinea's
 *   > citaat                              de slotzin (ook na de ###-delen)
 *   **[Vol](…)** · [Tekst](pagina.md)     een alinea met enkel links: knoppen; eindigt de linktekst op →, dan "verder"
 *   | Veld | Vorm | … |                   in een .matrix: de tabel; elke ### "rij · kolom" is de uitleg van één tegel
 *
 * Kenmerken mogen ook achter de titel staan, tussen { }: ## Titel {#waarom .tekst}. Dat leest minder rustig.
 *
 * Links schrijf je zoals op GitHub: pagina.md, pagina.md#anker of site.yml#contact. Zo kan je de repository ook
 * lezen en doorklikken zonder de site. Hier worden ze #pagina, #anker of de sleutel 'contact'.
 */
const leesPagina = (() => {
  /* ── Regels → stukken (koppen, alinea's, lijsten, citaten, lijnen) ── */
  function stukken(tekst) {
    const uit = [], regels = tekst.split(/\r?\n/);
    let alinea = [];
    /* Een alinea houdt ook haar regels bij: een tabel in een .matrix leest ze rij per rij. */
    const sluitAlinea = () => { if (alinea.length) uit.push({ type: 'alinea', tekst: alinea.join(' '), regels: alinea }); alinea = []; };
    for (let i = 0; i < regels.length; i++) {
      const r = regels[i], kaal = r.trim();
      if (!kaal) { sluitAlinea(); continue; }
      if (kaal.startsWith('<!--')) {
        sluitAlinea();
        const een = /^<!--(.*)-->$/.exec(kaal);
        if (een && zijnKenmerken(een[1])) { uit.push({ type: 'kenmerken', ...leesKenmerken(een[1]) }); continue; }
        while (i < regels.length && !regels[i].includes('-->')) i++;   // ander commentaar: voor wie de bron leest
        continue;
      }
      let m;
      if ((m = /^(#{1,6})\s+(.*)$/.exec(kaal))) { sluitAlinea(); uit.push({ type: 'kop', niveau: m[1].length, ...kopMetKenmerken(m[2]) }); continue; }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(kaal)) { sluitAlinea(); uit.push({ type: 'lijn' }); continue; }
      if (kaal.startsWith('>')) {
        sluitAlinea();
        const binnen = [];
        while (i < regels.length && regels[i].trim().startsWith('>')) binnen.push(regels[i++].trim().replace(/^>\s?/, ''));
        i--;
        uit.push({ type: 'citaat', alineas: binnen.join('\n').split(/\n\s*\n/).map(a => a.replace(/\n/g, ' ').trim()).filter(Boolean) });
        continue;
      }
      const item = /^([-*+]|\d+[.)])\s+(.*)$/;
      if ((m = item.exec(kaal)) && !alinea.length) {
        const geordend = /\d/.test(m[1]), items = [];
        while (i < regels.length) {
          const x = item.exec(regels[i].trim());
          if (x && /\d/.test(x[1]) === geordend) { items.push(x[2]); i++; }
          else if (/^\s{2,}\S/.test(regels[i]) && items.length) { items[items.length - 1] += ' ' + regels[i].trim(); i++; }   // vervolgregel
          else if (!regels[i].trim() && item.test(regels[i + 1]?.trim() || '')) i++;                                         // witregel tussen items
          else break;
        }
        i--;
        uit.push({ type: 'lijst', geordend, items });
        continue;
      }
      alinea.push(kaal);
    }
    sluitAlinea();
    return uit;
  }

  /* "#anker .soort kort="Twee woorden" status" → { anker, klasse, kenmerken: { kort, status } } */
  const KENMERK = /([#.][\w-]+)|([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  function leesKenmerken(tekst) {
    const uit = { kenmerken: {} };
    for (const [, deel, sleutel, a, b, c] of tekst.matchAll(KENMERK)) {
      if (deel?.[0] === '#') uit.anker = deel.slice(1);
      else if (deel) uit.klasse = deel.slice(1);
      else {
        const v = a ?? b ?? c;
        uit.kenmerken[sleutel] = v === undefined ? true : /^\d+$/.test(v) ? Number(v) : v;
      }
    }
    return uit;
  }
  /* Een commentaar bevat kenmerken als het enkel uit kenmerken bestaat, met minstens één #, . of =.
   * Zo blijft gewoon commentaar ("De voordeur. Begint bij één mens.") gewoon commentaar. */
  const zijnKenmerken = tekst => !tekst.replace(KENMERK, '').trim() && /(^|\s)[#.]\w|=/.test(tekst);
  /* "Titel {#anker .soort}" → { tekst: 'Titel', anker, klasse, kenmerken } */
  function kopMetKenmerken(kop) {
    const m = /\s*\{([^{}]*)\}\s*$/.exec(kop);
    return { tekst: m ? kop.slice(0, m.index).trim() : kop.trim(), ...leesKenmerken(m ? m[1] : '') };
  }

  /* Wat vlak boven een kop staat, hoort bij die kop: kenmerken in commentaar en een schuine regel (het bovenschrift),
   * in eender welke volgorde. Kenmerken achter de titel winnen van die in commentaar. */
  const SCHUIN = /^\*([^*]+)\*$/;
  function hechtAanKoppen(lijst, fouten, bron) {
    const uit = [];
    for (const s of lijst) {
      if (s.type !== 'kop') { uit.push(s); continue; }
      const kop = { ...s, kenmerken: { ...s.kenmerken } };
      let commentaar = false, schuin = false;
      for (;;) {
        const vorige = uit[uit.length - 1];
        if (vorige?.type === 'kenmerken' && !commentaar) {
          commentaar = true; uit.pop();
          kop.anker ??= vorige.anker; kop.klasse ??= vorige.klasse;
          kop.kenmerken = { ...vorige.kenmerken, ...kop.kenmerken };
        } else if (vorige?.type === 'alinea' && SCHUIN.test(vorige.tekst) && !schuin) {
          schuin = true; uit.pop();
          kop.kenmerken.boven ??= SCHUIN.exec(vorige.tekst)[1].trim();
        } else break;
      }
      uit.push(kop);
    }
    if (uit.some(s => s.type === 'kenmerken')) fouten.push(`${bron}: kenmerken in commentaar zonder kop eronder.`);
    return uit.filter(s => s.type !== 'kenmerken');
  }

  /* ── Inline: links en vet ── */
  const LINK = /(\*\*)?\[([^\]]+)\]\(([^)\s]+)\)(?:\*\*)?/g;
  const ENKEL_LINKS = /^(\s*(\*\*)?\[[^\]]+\]\([^)\s]+\)(\*\*)?\s*[·|]?\s*)+$/;   // links, eventueel gescheiden door · of |

  /* Een link zoals op GitHub → een adres op de site. */
  function adres(href) {
    const site = /^(?:\.{1,2}\/)?site\.ya?ml#([\w-]+)$/.exec(href);
    if (site) return site[1];                                   // een sleutel uit site.yml: contact, broncode, …
    const md = /^(?:\.\/)?(?:paginas\/)?([\w-]+)\.md(?:#([\w-]+))?$/.exec(href);
    if (md) return '#' + (md[2] || md[1]);
    return href;
  }
  const links = tekst => [...tekst.matchAll(LINK)].map(([, vet, t, href]) => ({ tekst: t.trim(), href: adres(href), vol: !!vet }));
  const kopEnUitleg = t => {
    const m = /^\*\*(.+?)\*\*[\s:—–-]*(.*)$/.exec(t);
    return m ? (m[2] ? [m[1], m[2]] : [m[1]]) : [t];
  };
  const kaleLink = t => { const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t); return m ? { tekst: m[1], href: adres(m[2]) } : { tekst: t }; };

  /* ── Een matrix: een Markdown-tabel en een ### per tegel ── */
  /* "Person · Form" → "person-form": het stuk van een anker dat een rij of kolom aanwijst. */
  const sleutel = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /* Een tabelrij "| a | b \| c |" → ['a', 'b | c']. */
  const cellen = regel => regel.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
  const isTabel = s => s.type === 'alinea' && s.regels.every(r => r.startsWith('|'));
  /* Een lijstitem met links → stukken: { tekst } of { tekst, href }. Vet valt weg. */
  const stukkenMetLinks = t => {
    const uit = [];
    let van = 0;
    for (const m of t.matchAll(LINK)) {
      if (m.index > van) uit.push({ tekst: t.slice(van, m.index) });
      uit.push({ tekst: m[2].trim(), href: adres(m[3]) });
      van = m.index + m[0].length;
    }
    if (van < t.length) uit.push({ tekst: t.slice(van) });
    return uit.map(d => ({ ...d, tekst: d.tekst.replace(/\*\*/g, '') }));
  };
  const STATUS = /^Status:\s*(.+)$/;

  /* De tabel: de eerste rij zijn de kolomkoppen (de eerste kop noemt de rijen), de eerste cel van elke
   * rij is de rijkop. Elke ### "rij · kolom" is de uitleg van één tegel, met als anker <blokanker>-<rij>-<kolom>. */
  function matrix(b, tabellen, delen, waar, fouten) {
    if (tabellen.length !== 1) { fouten.push(`${waar}: een matrix heeft precies één tabel (nu ${tabellen.length}).`); return {}; }
    if (!b.anker) fouten.push(`${waar}: een matrix heeft een #anker nodig; de tegels krijgen er hun adres van.`);
    const rijen = tabellen[0].regels.filter(r => !/^\|[\s:|-]*$/.test(r)).map(cellen);
    const [kolommen, ...rest] = rijen;
    rest.forEach(r => { if (r.length !== kolommen.length) fouten.push(`${waar}: de rij "${r[0]}" heeft ${r.length} cellen, de kop ${kolommen.length}.`); });
    const dubbel = lijst => lijst.filter((x, i) => lijst.indexOf(x) !== i);
    dubbel(kolommen.slice(1)).forEach(k => fouten.push(`${waar}: de kolom "${k}" komt twee keer voor.`));
    dubbel(rest.map(r => r[0])).forEach(k => fouten.push(`${waar}: de rij "${k}" komt twee keer voor.`));

    /* Elk paar rij · kolom, zodat ook een kop met een · erin haar tegel vindt. */
    const paren = new Map(rest.flatMap(r => kolommen.slice(1).map(k => [`${r[0]} · ${k}`, [r[0], k]])));
    const details = [], gezien = new Set();
    for (const d of delen) {
      const paar = paren.get(d.tekst.replace(/\s+·\s+/g, ' · '));
      if (!paar) { fouten.push(`${waar}: "### ${d.tekst}" past bij geen rij · kolom van de tabel.`); continue; }
      if (gezien.has(paar.join(' · '))) { fouten.push(`${waar}: "### ${d.tekst}" staat er twee keer.`); continue; }
      gezien.add(paar.join(' · '));
      const [rij, kolom] = paar, alineas = [...d.alineas], status = STATUS.exec(alineas[alineas.length - 1] || '');
      if (status) alineas.pop();
      details.push({ rij, kolom, anker: [b.anker, sleutel(rij), sleutel(kolom)].join('-'),
        alineas, items: d.items.map(stukkenMetLinks), ...(status ? { status: status[1] } : {}) });
    }
    return { kolommen, rijen: rest.map(r => kolommen.map((_, i) => r[i] ?? '')), details };
  }

  /* ── Stukken van één blok → een blok van de kern ── */
  function blok(kop, inhoud, waar, fouten) {
    const { kort, boven, vorm, beeld, status, icoon, open, dak, ...rest } = kop.kenmerken;
    Object.keys(rest).forEach(k => fouten.push(`${waar}: onbekend kenmerk "${k}".`));
    const b = { soort: kop.klasse || (kop.niveau === 1 ? 'hero' : 'tekst'), anker: kop.anker, kort, boven, vorm, beeld, status, icoon, open, dak, titel: kop.tekst };
    if (dak !== undefined && b.soort !== 'zuilen') fouten.push(`${waar}: het kenmerk "dak" hoort enkel bij .zuilen.`);

    const intro = [], na = [], delen = [], knoppen = [], tabellen = [];
    let lijst = null, lijn = false, slot = null, verder = null, deel = null;
    for (const s of inhoud) {
      if (s.type === 'kop') { deel = { ...kaleLink(s.tekst), klasse: s.klasse, ...s.kenmerken, alineas: [], items: [] }; delen.push(deel); continue; }
      const enkelLinks = s.type === 'alinea' && ENKEL_LINKS.test(s.tekst);
      if (deel && !enkelLinks && s.type !== 'citaat') {             // alinea's en lijsten onder een ### horen bij dat deel
        if (s.type === 'alinea') deel.alineas.push(s.tekst);
        else if (s.type === 'lijst') deel.items.push(...s.items);
        else fouten.push(`${waar}, onder "${deel.tekst}": hier verwacht ik alinea's of een lijst.`);
        continue;
      }
      if (enkelLinks) {
        const l = links(s.tekst);
        if (l.length === 1 && /→\s*$/.test(l[0].tekst)) verder = [l[0].href, l[0].tekst.replace(/\s*→\s*$/, '')];
        else knoppen.push(...l);
      } else if (b.soort === 'matrix' && isTabel(s)) tabellen.push(s);
      else if (s.type === 'alinea') (lijst || lijn ? na : intro).push(s.tekst);
      else if (s.type === 'lijst') lijst = s;
      else if (s.type === 'lijn') lijn = true;
      else if (s.type === 'citaat') { if (b.soort === 'noot') na.push(...s.alineas); else slot = s.alineas.join(' '); }
    }

    if (knoppen.length) b.knoppen = knoppen.map(k => [k.tekst, k.href, ...(k.vol ? ['vol'] : [])]);
    if (verder) b.verder = verder;
    if (slot) b.slot = slot;
    if (intro.length) b.intro = intro;

    const per = {
      hero() { [b.lead, b.noot] = intro; delete b.intro; },
      tekst() { if (lijn) b.alineas = na; else { b.alineas = intro; delete b.intro; } },
      noot() { b.alineas = [...intro, ...na]; delete b.intro; },
      lijst() { b.items = (lijst?.items || []).map(t => b.vorm === 'vlakken' ? kopEnUitleg(t) : t.replace(/\*\*/g, '')); },
      stappen() { b.stappen = (lijst?.items || []).map(kopEnUitleg); },
      kaarten() { b.kaarten = delen.map(d => ({ icoon: d.icoon, titel: d.tekst, tekst: d.alineas.join(' ') || undefined, href: d.href, meer: d.meer })); },
      zuilen() { b.zuilen = delen.map(d => ({ titel: d.tekst, href: d.href, groep: d.groep })); },
      uitklappers() { b.items = delen.map(d => [d.tekst, d.alineas]); },
      tweeluik() {
        for (const d of delen) {
          if (d.klasse !== 'wel' && d.klasse !== 'niet') fouten.push(`${waar}: zet {.wel} of {.niet} achter "${d.tekst}".`);
          else b[d.klasse] = { titel: d.tekst, items: d.items };
        }
      },
      slot() { if (intro.length) b.intro = intro.join(' '); b.wegen = delen.map(d => [d.href, d.icoon, d.tekst, d.alineas.join(' '), d.meer]); },
      matrix() { Object.assign(b, matrix(b, tabellen, delen, waar, fouten)); }
    };
    per[b.soort]?.();
    if (na.length && !['tekst', 'noot'].includes(b.soort)) fouten.push(`${waar}: losse alinea na de structuur ("${na[0].slice(0, 40)}…"). Maak er een citaat (>) van als het de slotzin is.`);
    return Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
  }

  /* De hele pagina: de kop (YAML tussen ---), dan een blok per # of ##. */
  return function leesPagina(tekst, id) {
    const fouten = [], bron = `paginas/${id}.md`;
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(tekst);
    const kop = m ? leesYaml(m[1], `${bron} (kop)`) : {};
    const lijst = hechtAanKoppen(stukken(m ? tekst.slice(m[0].length) : tekst), fouten, bron);
    const blokken = [];
    let huidig = null;
    for (const s of lijst) {
      if (s.type === 'kop' && s.niveau <= 2) { huidig = { kop: s, inhoud: [] }; blokken.push(huidig); }
      else if (huidig) huidig.inhoud.push(s);
      else fouten.push(`${bron}: tekst vóór de eerste # of ## hoort bij geen blok.`);
    }
    return {
      pagina: { ...kop, blokken: blokken.map((x, i) => blok(x.kop, x.inhoud, `${bron}, blok ${i + 1}`, fouten)) },
      fouten
    };
  };
})();
