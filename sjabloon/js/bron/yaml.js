/*
 * YAML lezen (persistentielaag): een kleine, bewuste deelverzameling, genoeg voor site.yml en de kop van een pagina.
 * Kent: mappen, lijsten (ook lijsten van mappen), lijsten op één regel [a, b], tekst met of zonder aanhalingstekens,
 * getallen, true/false/null en commentaar (#). Kent niet: ankers, meerregelige tekst (| en >), tabs als inspringing.
 * Wat het niet begrijpt, meldt het met het regelnummer in plaats van te raden.
 */
const leesYaml = (() => {
  /* Commentaar weghalen, maar niet binnen aanhalingstekens: kleur: '#0f5456' blijft heel. */
  function zonderCommentaar(regel) {
    let quote = null;
    for (let i = 0; i < regel.length; i++) {
      const c = regel[i];
      if (quote) { if (c === quote) quote = null; continue; }
      if (c === '"' || c === "'") quote = c;
      else if (c === '#' && (i === 0 || /\s/.test(regel[i - 1]))) return regel.slice(0, i);
    }
    return regel;
  }

  /* Een lijst op één regel: [Broncode op GitHub, broncode]. Komma's binnen aanhalingstekens blijven staan. */
  function opEenRegel(binnen) {
    const delen = [];
    let huidig = '', quote = null;
    for (const c of binnen) {
      if (quote) { huidig += c; if (c === quote) quote = null; }
      else if (c === '"' || c === "'") { huidig += c; quote = c; }
      else if (c === ',') { delen.push(huidig); huidig = ''; }
      else huidig += c;
    }
    if (huidig.trim()) delen.push(huidig);
    return delen.map(d => waarde(d.trim()));
  }

  function waarde(t) {
    if (t === '' || t === '~' || t === 'null') return null;
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if (t.startsWith('"') && t.endsWith('"') && t.length > 1) return t.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    if (t.startsWith("'") && t.endsWith("'") && t.length > 1) return t.slice(1, -1).replace(/''/g, "'");
    if (t.startsWith('[') && t.endsWith(']')) return opEenRegel(t.slice(1, -1));
    return t;
  }

  const SLEUTEL = /^([\w-]+):(?:\s+(.*))?$/;

  return function leesYaml(tekst, bron = 'YAML') {
    const regels = [];
    tekst.split(/\r?\n/).forEach((ruw, i) => {
      const r = zonderCommentaar(ruw).replace(/\s+$/, '');
      if (!r.trim()) return;
      if (/^\t/.test(r)) throw new Error(`${bron}, regel ${i + 1}: gebruik spaties om in te springen, geen tabs.`);
      regels.push({ diepte: r.length - r.trimStart().length, tekst: r.trim(), nr: i + 1 });
    });
    const fout = (r, wat) => new Error(`${bron}, regel ${r.nr}: ${wat}: "${r.tekst}"`);

    /* Eén blok vanaf regel i, op inspringing diepte: een lijst (regels met '- ') of een map (sleutel: waarde). */
    function blok(i, diepte) {
      return regels[i].tekst.startsWith('-') ? lijst(i, diepte) : map(i, diepte);
    }

    function lijst(i, diepte) {
      const uit = [];
      while (i < regels.length && regels[i].diepte === diepte && regels[i].tekst.startsWith('-')) {
        const r = regels[i], rest = r.tekst.replace(/^-\s*/, '');
        if (!rest) {
          const volgend = regels[i + 1];
          if (!volgend || volgend.diepte <= diepte) { uit.push(null); i++; continue; }
          const [v, j] = blok(i + 1, volgend.diepte); uit.push(v); i = j;
        } else if (SLEUTEL.test(rest)) {
          /* "- titel: Open" begint een map; de volgende sleutels staan twee posities dieper. */
          regels[i] = { ...r, diepte: diepte + 2, tekst: rest };
          const [v, j] = map(i, diepte + 2); uit.push(v); i = j;
        } else { uit.push(waarde(rest)); i++; }
      }
      return [uit, i];
    }

    function map(i, diepte) {
      const uit = {};
      while (i < regels.length && regels[i].diepte === diepte) {
        const r = regels[i], m = SLEUTEL.exec(r.tekst);
        if (!m) throw fout(r, 'verwacht "sleutel: waarde"');
        const [, sleutel, rest = ''] = m;
        const volgend = regels[i + 1];
        if (rest) { uit[sleutel] = waarde(rest); i++; }
        else if (volgend && (volgend.diepte > diepte || (volgend.diepte === diepte && volgend.tekst.startsWith('-')))) {
          const [v, j] = blok(i + 1, volgend.diepte); uit[sleutel] = v; i = j;
        } else { uit[sleutel] = null; i++; }
      }
      if (i < regels.length && regels[i].diepte > diepte) throw fout(regels[i], 'onverwachte inspringing');
      return [uit, i];
    }

    if (!regels.length) return {};
    const [v, eind] = blok(0, regels[0].diepte);
    if (eind < regels.length) throw fout(regels[eind], 'onverwachte inspringing');
    return v;
  };
})();
