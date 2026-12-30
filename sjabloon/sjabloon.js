/*
 * Het sjabloon in één regel: <script src="…/sjabloon.js"></script> onderaan de index.html van een site.
 * Laadt de kern, de bron en het startpunt vanaf dezelfde plek als dit bestand (een CDN of een eigen map), in volgorde.
 * De site zelf bestaat dan enkel uit index.html, site.yml en paginas/*.md.
 */
(() => {
  const BASIS = new URL('.', document.currentScript.src);
  const DELEN = [
    'js/kern/weergave-start.js', 'js/kern/stijl-start.js',          // keuzes van de bezoeker en de stijl
    'js/kern/basis.js', 'js/kern/beweging.js', 'js/kern/iconen.js',  // hulpjes
    'js/kern/site.js',                                               // het model
    'js/kern/blokken.js', 'js/kern/app.js',                          // de weergave
    'js/bron/yaml.js', 'js/bron/markdown.js', 'js/bron/laden.js',    // de bron
    'js/start.js', 'js/kern/weergave.js'                             // koppelen en starten
  ];
  for (const pad of DELEN) {
    const s = document.createElement('script');
    s.src = new URL(pad, BASIS);
    s.async = false;                                                 // in deze volgorde uitvoeren
    document.body.append(s);
  }
})();
