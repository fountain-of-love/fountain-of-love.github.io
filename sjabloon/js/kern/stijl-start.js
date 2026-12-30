/* Stijl, vóór de pagina tekent: kiest een van de stijlvoorstellen uit het ontwerpportaal (design/stijlen.html).
 *   verfijnd   de zachte basisstijl van het sjabloon: alles staat al in css/site.css.
 *   instituut  strak en betrouwbaar: serif-titels, vlakke kleuren, rechte hoeken.  css/stijlen/instituut.css
 *   campagne   krachtig en direct: grote vette titels, contrast en beeld.         css/stijlen/campagne.css
 * Een stijl is een laag bovenop site.css: ze zet tokens en hooguit een handvol regels, de opbouw blijft dezelfde.
 * Elke pagina laadt de stijlbestanden na site.css (klein, en zo krijgen ze een ?v= van scripts/versie.mjs); hun regels
 * gelden alleen onder html[data-stijl=…]. Dit script zet dat attribuut, en laadt alleen het lettertype van de gekozen stijl.
 *
 * Welke stijl geldt, in deze volgorde:
 *   1. ?stijl=… in het adres, alleen voor die pagina. Zo tonen de voorbeelden in het portaal een stijl zonder je keuze te wijzigen.
 *   2. de keuze die je in het portaal maakte (localStorage 'stijl'), alleen in deze browser.
 *   3. STANDAARD hieronder: wat elke bezoeker ziet. Kies je definitief een andere stijl, zet hem dan hier. */
window.STIJL = (() => {
  const STANDAARD = 'verfijnd';
  const SLEUTEL = 'stijl';
  const LETTERS = 'https://fonts.googleapis.com/css2?family=';
  const STIJLEN = {
    verfijnd: { naam: 'Verfijnd', letters: null },
    instituut: { naam: 'Instituut', letters: 'Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&display=swap' },
    campagne: { naam: 'Campagne', letters: 'Archivo:wght@500;600;700;800;900&display=swap' }
  };
  const html = document.documentElement;
  const bekend = naam => Object.hasOwn(STIJLEN, naam);

  const bewaard = () => { try { return localStorage.getItem(SLEUTEL); } catch { return null; } };
  const uitAdres = new URLSearchParams(location.search).get('stijl');

  /* Eén <link> voor het lettertype, die we vervangen of weghalen; zo stapelen wissels niet op. */
  const letters = href => {
    let el = document.querySelector('link[data-stijl-letters]');
    if (!href) { el?.remove(); return; }
    if (!el) { el = document.createElement('link'); el.rel = 'stylesheet'; el.dataset.stijlLetters = ''; document.head.append(el); }
    if (el.href !== href) el.href = href;
  };

  const zet = naam => {
    const geldig = bekend(naam) ? naam : STANDAARD;
    html.dataset.stijl = geldig;
    letters(STIJLEN[geldig].letters && LETTERS + STIJLEN[geldig].letters);
  };

  zet(bekend(uitAdres) ? uitAdres : bewaard() || STANDAARD);

  return {
    STANDAARD,
    STIJLEN,
    /* De keuze in deze browser: geldt meteen, en op elke pagina die je hierna opent. */
    kies(naam) {
      if (!bekend(naam)) throw new Error(`Onbekende stijl: ${naam}`);
      try { naam === STANDAARD ? localStorage.removeItem(SLEUTEL) : localStorage.setItem(SLEUTEL, naam); } catch {}
      zet(naam);
      dispatchEvent(new CustomEvent('stijl', { detail: naam }));
    },
    gekozen: () => bewaard() || STANDAARD
  };
})();
