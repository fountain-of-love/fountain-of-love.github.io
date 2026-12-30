/*
 * Startpunt (compositiewortel): koppelt de bron (js/bron/, Markdown en YAML) aan het model (js/kern/site.js) en de
 * weergave (js/kern/app.js). Het enige bestand dat alle drie kent. Een andere bron (een API, een CMS) vervangt enkel
 * MarkdownBron hieronder.
 */
MarkdownBron.laad()
  .then(({ site, paginas, fouten }) => {
    const model = leesSite(site, paginas, Bouwstenen.soorten);
    model.fouten.unshift(...fouten);
    SiteApp.start(model);
  })
  .catch(fout => {
    console.error('Inhoud:', fout);
    document.querySelector('main').innerHTML = `<div class="band inhoudsfout" role="alert"><div class="wrap">
      <b>De site kon haar inhoud niet laden</b><p>${esc(fout.message)}</p></div></div>`;
  });
