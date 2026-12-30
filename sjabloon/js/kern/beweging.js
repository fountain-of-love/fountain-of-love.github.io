/*
 * Beweging, gedeeld door de site en het ontwerpportaal. Gebruikt het ademtempo uit css/site.css
 * (--inademen, --uitademen, --kruis). Eerst beproefd in design/; zie de gedraging Glijden daar.
 */
/* Glijden: een link binnen de pagina springt niet. Alsof iemand naast je zit: "Je wil dat zien? Laten we
 * er even heen gaan." Het is een rit zoals met een lift of een trein:
 *   optrekken  in --inademen tot de kruissnelheid (--kruis, in schermhoogtes per seconde),
 *   rijden     aan die snelheid zolang het nodig is,
 *   remmen     in --uitademen, langer dan optrekken (2 : 3).
 * Optrekken en remmen verlopen zacht (smoothstep in de snelheid): geen schok bij vertrek of aankomst.
 * Een korte rit haalt de kruissnelheid niet: ze trekt even zacht op, piekt lager en remt eerder.
 * Wie zelf scrolt, neemt het over; wie minder beweging vraagt, gaat meteen. */
{
const css = naam => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(naam));
function Rit(afstand) {
  const vmax = (css('--kruis') || 1.4) * innerHeight, inn = css('--inademen') || 2, uit = css('--uitademen') || 3;
  const vol = vmax * (inn + uit) / 2;                              // afstand van een rit die net de kruissnelheid haalt
  const k = Math.min(1, Math.sqrt(afstand / vol));                 // korter: lagere piek, kortere fasen
  const v = vmax * k, A = inn * k, B = uit * k, C = Math.max(0, (afstand - vol) / vmax);
  const duur = A + C + B;
  /* Afgelegde weg op tijdstip t (seconden). Snelheid stijgt als smoothstep, blijft, en daalt als smoothstep. */
  const weg = t => {
    if (t <= A) { const x = t / A; return v * A * (x ** 3 - x ** 4 / 2); }
    if (t <= A + C) return v * A / 2 + v * (t - A);
    const y = Math.min(1, (t - A - C) / B);
    return v * A / 2 + v * C + v * B * (y - y ** 3 + y ** 4 / 2);
  };
  return { duur, weg, piek: v };
}
let rit = 0;
function glijd(doel) {
  const van = scrollY, naar = Math.min(doel.getBoundingClientRect().top + scrollY - aankomst(doel), document.documentElement.scrollHeight - innerHeight);
  if (document.documentElement.dataset.beweging === 'rustig' || naar === van) { scrollTo(0, naar); return; }
  const r = Rit(Math.abs(naar - van)), richting = Math.sign(naar - van), start = performance.now(), deze = ++rit;
  const stap = nu => {
    if (deze !== rit) return;
    const t = Math.min(r.duur, (nu - start) / 1000);
    scrollTo(0, van + richting * r.weg(t));
    if (t < r.duur) requestAnimationFrame(stap); else scrollTo(0, naar);
  };
  requestAnimationFrame(stap);
}
['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, () => rit++, { passive: true }));

/* Waar een sectie aankomt: haar eigen scroll-margin, anders de scroll-padding van de pagina (onder kop en subnavigatie). */
const aankomst = doel => parseFloat(getComputedStyle(doel).scrollMarginTop) || parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

/* Een link naar een plek op de pagina: de browser springt niet, de site glijdt. Eén klikwachter voor site en portaal.
 *   magGlijden(doel, a)  of deze pagina de klik overneemt (standaard altijd)
 *   naKlik(a, doel)      wat er daarna gebeurt (standaard: glijden naar het doel)
 * Een klik met Cmd, Ctrl, Shift, Alt of de middelste knop blijft van de browser: een nieuw tabblad blijft een nieuw tabblad. */
function glijdLinks({ magGlijden = () => true, naKlik = (a, doel) => glijd(doel) } = {}) {
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    /* getAttribute in plaats van a.hash: een link in een SVG (de zuilen van een portiek) kent geen .hash. */
    const a = e.target.closest('a[href^="#"]'), hash = a?.getAttribute('href'), doel = a && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!doel || !magGlijden(doel, a)) return;
    e.preventDefault();
    history.pushState(null, '', hash);
    naKlik(a, doel);
  });
}

/* Waar ben je: een rij links kleurt rustig mee (.hier) met de sectie die je passeert, ook tijdens het glijden.
 * De meetlijn ligt waar een sectie aankomt (aankomst), dus nergens een overgetikte maat. onder: hoe ver boven de onderrand. */
function Hier(links, { onder = '-70%' } = {}) {
  const per = new Map([...links].map(a => [decodeURIComponent(a.hash.slice(1)), a]));
  const secties = [...per.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if (!secties.length) return;
  const waarnemer = new IntersectionObserver(items => items.forEach(i => {
    if (i.isIntersecting) per.forEach((a, id) => a.classList.toggle('hier', id === i.target.id));
  }), { rootMargin: `-${Math.round(aankomst(secties[0]))}px 0px ${onder} 0px` });
  secties.forEach(s => waarnemer.observe(s));
}
Object.assign(window, { glijd, glijdLinks, Hier });
}

/* Ademen: één gedrag voor elke wissel, waarop componenten steunen in plaats van elk hun eigen overgang.
 *   ademWissel(el, verander)  het oude ademt uit (--teug-uit), de inhoud verandert, het nieuwe ademt in (--teug-in).
 *                             Komt er tijdens het uitademen een nieuwe wissel, dan telt alleen de laatste.
 *   ademKader(kader)          het kader volgt zijn inhoud: groeien is inademen (--teug-in), krimpen uitademen (--teug-uit).
 * Wie rustig kiest (of minder beweging vraagt, zie js/kern/weergave-start.js), ziet de nieuwe stand meteen. */
{
const rustig = () => document.documentElement.dataset.beweging === 'rustig';
const ms = naam => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(naam)) * 1000 || 0;
const ritme = () => getComputedStyle(document.documentElement).getPropertyValue('--adem').trim() || 'ease-in-out';
const lopend = new WeakMap();

function ademWissel(el, verander) {
  const nu = lopend.get(el);
  if (nu?.fase === 'uit') { nu.verander = verander; return; }
  const van = parseFloat(getComputedStyle(el).opacity);   // ook midden in een inademing: van daar verder
  if (nu) el.getAnimations().forEach(a => a.cancel());
  lopend.delete(el);
  if (rustig() || el.hidden || !el.getClientRects().length) { verander(); if (!rustig() && !el.hidden) adem(el, { fase: 'in' }); return; }
  const st = { fase: 'uit', verander };
  lopend.set(el, st);
  const duur = ms('--teug-uit') * van;
  const uit = st.anim = el.animate([{ opacity: van }, { opacity: 0 }], { duration: duur, easing: ritme(), fill: 'forwards' });
  /* Na het uitademen; een timer vangt op wanneer de browser de animatie ophoudt, zoals in een tabblad op de achtergrond. */
  const verder = () => { if (st.fase !== 'uit' || lopend.get(el) !== st) return; st.verander(); adem(el, st, uit); };
  uit.finished.then(verder, () => {});
  setTimeout(verder, duur * 2 + 100);
}
/* Inademen: van 0 naar 1. Het uitademen houdt de 0 vast tot het inademen echt loopt, zodat er geen flits is. */
function adem(el, st, uit) {
  st.fase = 'in'; lopend.set(el, st);
  const anim = st.anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--teug-in'), easing: ritme() });
  if (uit) anim.ready.then(() => uit.cancel());
  anim.finished.then(() => { if (lopend.get(el) === st) lopend.delete(el); }, () => {});
}

function ademKader(kader) {
  let hoogte = kader.getBoundingClientRect().height, anim = null;
  const start = (van, naar, duur, tijd = 0) => {
    kader.style.overflow = 'clip';
    anim = kader.animate([{ height: van + 'px' }, { height: naar + 'px' }], { duration: duur, easing: ritme() });
    anim.currentTime = tijd;
    anim.onfinish = () => { anim = null; kader.style.overflow = ''; };
  };
  const volg = () => {
    const oud = anim, tijd = oud?.currentTime ?? 0, getoond = oud ? kader.getBoundingClientRect().height : hoogte;
    oud?.cancel(); anim = null; kader.style.overflow = '';
    const doel = kader.getBoundingClientRect().height;   // de hoogte die de inhoud vraagt
    /* Hetzelfde doel: een kind dat meerekt met het kader (flex, stretch) meldt de beweging zelf. Die loopt gewoon verder. */
    if (oud && Math.abs(doel - hoogte) < 1) {
      const [van, naar] = oud.effect.getKeyframes().map(k => parseFloat(k.height));
      return start(van, naar, oud.effect.getTiming().duration, tijd);
    }
    hoogte = doel;
    /* Een kader dat (nog) niet te zien was of verdwijnt, verschijnt gewoon: het groeit niet uit het niets. */
    if (rustig() || !getoond || !doel || Math.abs(doel - getoond) < 1) return;
    start(getoond, doel, ms(doel > getoond ? '--teug-in' : '--teug-uit'));
  };
  /* De kinderen, niet het kader zelf: zo meet het kader nooit zijn eigen beweging. Krijgt het nieuwe kinderen
   * (innerHTML), dan volgt het die. */
  const ro = new ResizeObserver(volg);
  const kijk = () => [...kader.children].forEach(k => ro.observe(k));
  kijk();
  new MutationObserver(() => { ro.disconnect(); kijk(); }).observe(kader, { childList: true });
}
/* Kiezen: van een reeks lagen is er één zichtbaar (.aan). ademKeuze(veld, lagen, sleutel) geeft een functie die een keuze toont:
 * de eerste keer meteen, daarna ademt het veld uit en de gekozen laag in (ademWissel). Dezelfde keuze laat alles met rust.
 *   veld    het element dat ademt (of een functie die het geeft, als het meeverandert)
 *   lagen   een functie die de lagen geeft;  sleutel  wat een laag heet (bv. l => l.dataset.voor) */
function ademKeuze(veld, lagen, sleutel) {
  let nu;
  return id => {
    id = String(id);
    if (id === nu) return;
    const zet = () => lagen().forEach(l => l.classList.toggle('aan', sleutel(l) === id));
    if (nu === undefined) zet(); else ademWissel(typeof veld === 'function' ? veld() : veld, zet);
    nu = id;
  };
}
/* Een vak dat getekend wordt (innerHTML): leeg vult het zich meteen, daarna ademt de nieuwe inhoud in (ademWissel) en
 * volgt het vak zijn hoogte (ademKader). Dezelfde inhoud laat het met rust.
 *   kader: false  wanneer een kader eromheen al volgt (één kader per plek, niet twee in elkaar)
 *   stil:  true   directe feedback in hetzelfde vak (een oordeel, een toegevoegd argument): meteen, zonder adem */
const getekend = new WeakMap();
function ademInhoud(el, html, { kader = true, stil = false } = {}) {
  const bekend = getekend.has(el);
  if (bekend && getekend.get(el) === html) return;
  getekend.set(el, html);
  if (!bekend && kader) ademKader(el);
  if (stil || !el.innerHTML.trim()) { el.innerHTML = html; return; }
  ademWissel(el, () => { el.innerHTML = html; });
}
/* Een tekst die verandert, ademt mee; dezelfde tekst laat ze met rust. */
const ademTekst = (el, tekst) => { if (el.textContent !== tekst) ademWissel(el, () => { el.textContent = tekst; }); };
Object.assign(window, { ademWissel, ademKader, ademTekst, ademKeuze, ademInhoud });
}
