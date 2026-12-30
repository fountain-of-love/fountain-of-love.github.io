/*
 * De inhoud ophalen (persistentielaag): site.yml en paginas/<id>.md, naast de index.html van de site.
 * Haalt alle pagina's tegelijk op en geeft gewone data terug: { site, paginas, fouten }. Weet niets van blokken of HTML.
 * Een pagina die niet laadt, slaat het over: het model meldt dan dat ze ontbreekt.
 *
 * Hoe een bestand gelezen wordt, krijgt het mee: in de browser met fetch (de standaard), in scripts/controle.mjs van schijf.
 */
const MarkdownBron = (() => {
  const viaFetch = (basis = document.baseURI) => async pad => {
    const antwoord = await fetch(new URL(pad, basis));
    return antwoord.ok ? antwoord.text() : null;
  };

  /* haal(pad) → Promise<tekst of null> */
  async function laad(haal = viaFetch()) {
    const tekst = await haal('site.yml');
    if (tekst === null) throw new Error('site.yml ontbreekt naast index.html.');
    const site = leesYaml(tekst, 'site.yml');
    const fouten = [], paginas = {};
    await Promise.all((site.paginas || []).map(async id => {
      const md = await haal(`paginas/${id}.md`);
      if (md === null) return;
      try {
        const { pagina, fouten: f } = leesPagina(md, id);
        paginas[id] = pagina;
        fouten.push(...f);
      } catch (e) { fouten.push(e.message); }
    }));
    return { site, paginas, fouten };
  }

  return { laad };
})();
