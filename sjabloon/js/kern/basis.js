/*
 * Basis: wat de site en het ontwerpportaal allebei doen, één keer.
 * Laadt vóór de scripts die het gebruiken. Geen gedrag buiten deze hulpmiddelen: wat een pagina tekent, staat elders.
 */

/* Een element op id. */
const $ = id => document.getElementById(id);

/* Alle tekst uit de configuratie gaat door esc(), ook al schrijven we die zelf. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* 'JJJJ-MM-DD' of 'JJJJ-MM' als lokale datum, zoals een Belgische lezer ze kent (niet als UTC). Geen datum: null. */
function datum(iso) {
  if (!iso) return null;
  const [j, m, d] = iso.split('-').map(Number);
  return new Date(j, m - 1, d || 1).toLocaleDateString('nl-BE', d ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' });
}

/* Een volgnummer in twee cijfers: 01, 02 … Telt vanaf start (standaard 1). */
const nr = (i, start = 1) => String(i + start).padStart(2, '0');

/* Een aantal in woorden: vierentwintig, drieëntwintig. Vanaf honderd blijft het een getal. */
const EENHEDEN = ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const TIENTALLEN = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
function telwoord(n) {
  if (n < 20) return EENHEDEN[n] || String(n);
  if (n >= 100) return String(n);
  const e = EENHEDEN[n % 10], t = TIENTALLEN[Math.floor(n / 10)];
  return e ? `${e}${e.endsWith('e') ? 'ë' : 'e'}n${t}` : t;
}

/* De identiteit op de pagina: kleuren uit SITE.kleuren als huiskleuren (--huis-*), de naam in de titel en in [data-naam].
 * css/site.css maakt er --kleur, --blauw en --accent van; een stijl (css/stijlen/) kan er zijn eigen tinten van afleiden. */
function pasIdentiteitToe(site, titel = site.naam) {
  const root = document.documentElement.style, k = site.kleuren || {};
  [['--huis-kleur', k.kleur], ['--huis-accent', k.accent], ['--huis-blauw', k.blauw]].forEach(([naam, v]) => v && root.setProperty(naam, v));
  if (site.foto) root.setProperty('--huis-foto', `url("${new URL(site.foto, document.baseURI)}")`);   // een eigen foto, voor stijlen die er een tonen
  document.title = titel;
  document.querySelectorAll('[data-naam]').forEach(e => { e.textContent = site.naam; });
}

/* Spiraalmotief: een gulden spiraal, getekend in elk <path data-spiraal> (de achtergrond van een hero). */
function tekenSpiraal(binnen = document) {
  const b = 0.30635, pts = [];
  for (let t = 0; t < 4.2 * Math.PI; t += 0.05) { const r = 3 * Math.exp(b * t); pts.push([200 + r * Math.cos(t), 200 + r * Math.sin(t)]); }
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  binnen.querySelectorAll('[data-spiraal]').forEach(e => e.setAttribute('d', d));
}

/* Het beeldmerk van de site in elk [data-merk]: een eigen logo, een icoon of een initiaal, in die volgorde. */
function vulBeeldmerk(site, binnen = document) {
  const merk = site.logo ? `<img src="${esc(site.logo)}" alt="">` : site.beeldmerk ? icoon(site.beeldmerk) : esc(site.initiaal || site.naam[0]);
  binnen.querySelectorAll('[data-merk]').forEach(e => { e.innerHTML = merk; });
}

/* Iconen invullen: een lege <span data-icoon="naam"> krijgt het icoon uit js/kern/iconen.js. */
const vulIconen = (binnen = document) => binnen.querySelectorAll('[data-icoon]:empty').forEach(e => { e.innerHTML = icoon(e.dataset.icoon); });

/* Afwisselen (gedraging Ademen): opeenvolgende banden van een view wisselen vanzelf tussen papier en zacht,
 * zodat elke band leest als een eigen sectie. Geen band draagt zelf `zacht`: een band toevoegen, schrappen,
 * verschuiven of verbergen houdt de afwisseling juist.
 * Vaste banden houden hun eigen kleur en zetten de telling terug op papier: een hero, een navigatieband, donker.
 * Een verborgen band ([hidden]) telt niet mee. */
const VASTE_BAND = '.hero,.onthaalhero,nav,.donker,.inhoudsfout';
function afwisselen(binnen = document) {
  binnen.querySelectorAll('.view').forEach(view => {
    let i = 0;
    for (const band of view.querySelectorAll(':scope>.band')) {
      if (band.hidden) continue;
      if (band.matches(VASTE_BAND)) { i = 0; continue; }
      band.classList.toggle('zacht', i++ % 2 === 1);
    }
  });
}
/* Blijven afwisselen: opnieuw zodra een band verschijnt, verdwijnt of verschuift. Eén keer per reeks wijzigingen. */
function blijfAfwisselen(binnen = document.body) {
  afwisselen(binnen);
  let gepland = false;
  new MutationObserver(() => {
    if (gepland) return;
    gepland = true;
    queueMicrotask(() => { gepland = false; afwisselen(binnen); });
  }).observe(binnen, { subtree: true, childList: true, attributeFilter: ['hidden'] });
}

