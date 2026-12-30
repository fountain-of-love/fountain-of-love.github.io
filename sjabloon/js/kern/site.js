/*
 * Het model van de site (bedrijfslaag): leest de site en haar pagina's uit de bron (js/bron/), controleert ze en geeft één geheel terug.
 * Geen DOM, geen opmaak: wat een blok tekent, staat in js/kern/blokken.js. Welke soorten blokken bestaan, krijgt het
 * model mee van wie het oproept, zodat het de tekenlaag niet hoeft te kennen.
 *
 * Fouten in de inhoud worden niet stil overgeslagen: ze komen terug in `fouten`, en de app toont ze.
 */
function leesSite(site, paginas, soorten) {
  const fouten = [];
  const eis = (ok, tekst) => { if (!ok) fouten.push(tekst); return ok; };

  eis(site?.naam, 'De naam van de site ontbreekt.');
  const volgorde = site?.paginas?.length ? site.paginas : Object.keys(paginas || {});
  const lijst = volgorde
    .filter(id => eis(paginas?.[id], `Pagina "${id}" staat in de paginalijst, maar ontbreekt of laadt niet.`))
    .map(id => ({ id, menu: false, ...paginas[id], blokken: paginas[id].blokken || [] }));
  eis(lijst.length, 'Er is geen enkele pagina.');

  /* Elk anker (pagina-id of blok-anker) is een adres: het moet uniek zijn, en elk blok moet een bekende soort hebben. */
  const ankers = new Map();
  const ankerVan = (anker, waar) => {
    if (!anker) return;
    eis(!ankers.has(anker), `Het anker "#${anker}" komt twee keer voor (${ankers.get(anker)} en ${waar}).`);
    ankers.set(anker, waar);
  };
  for (const p of lijst) {
    ankerVan(p.id, `pagina ${p.id}`);
    p.blokken.forEach((b, i) => {
      eis(soorten.includes(b.soort), `${p.id}, blok ${i + 1}: onbekende soort "${b.soort}". Kies uit: ${soorten.join(', ')}.`);
      ankerVan(b.anker, `${p.id}, blok ${i + 1}`);
      (b.details || []).forEach(d => ankerVan(d.anker, `${p.id}, blok ${i + 1}, ${d.rij} · ${d.kolom}`));   // de tegels van een matrix
    });
  }

  /* Interne links (#…) moeten ergens heen gaan. */
  const doelen = lijst.flatMap(p => p.blokken.flatMap(b => [
    ...(b.knoppen || []).map(k => k[1]), ...(b.wegen || []).map(w => w[0]),
    ...(b.kaarten || []).map(k => k.href), ...(b.zuilen || []).map(z => z.href), b.verder?.[0],
    ...(b.details || []).flatMap(d => d.items.flat().map(stuk => stuk.href))]));
  doelen.filter(h => typeof h === 'string' && h.startsWith('#'))
    .forEach(h => eis(ankers.has(h.slice(1)), `De link "${h}" wijst naar een anker dat niet bestaat.`));

  return {
    site,
    paginas: lijst,
    voordeur: lijst[0]?.id,
    menu: lijst.filter(p => p.menu),
      /* Op welke pagina staat een anker? Een pagina-id is zijn eigen pagina; een tegel staat waar haar matrix staat. */
    paginaVan: anker => lijst.find(p => p.id === anker || p.blokken.some(b => b.anker === anker || b.details?.some(d => d.anker === anker)))?.id,
    fouten
  };
}
