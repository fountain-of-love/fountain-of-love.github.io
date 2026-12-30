# Fountain of Love

The organisation site of Fountain of Love, served at https://fountain-of-love.github.io/. It carries the signature
(love becomes architecture: love turned from a private feeling into public design, so no one has to walk alone) and is
the hub for the rooms: the project sites of the organisation, each in its own repository.

The site is drawn by the sjabloon from Markdown. It owns only these files:

```
index.html          the shell; loads the sjabloon from sjabloon/ (published) or http://localhost:8772/ (local)
site.yml            who the site is: name, colours, the order of the pages
paginas/<id>.md     one file per page
site-registry.yml   the rooms: name, address, repository, one-line description
llms.txt            the site as text, one entry for an AI
.nojekyll           so GitHub Pages serves the .md files as they are
beeld/              the logo and the social preview image
sjabloon/           this organisation's copy of the sjabloon; never edit it here (see below)
docs/signature.md   identity, signature, emotional design and behaviour: the source for how the site looks, sounds and acts
content/            the earlier landing page's text in English, Dutch and French, kept as the source for later languages
scripts/rooms.mjs   draws the room tiles from site-registry.yml
fontein.js          the fountain in the front door: this site's own hero image, drawn over the sjabloon's
```

## Pages

- [Welcome](paginas/welcome.md): the front door, reached through the logo.
- [Love](paginas/love.md): what we mean by love, a personal note, from surviving to living.
- [The field](paginas/field.md): love as architecture; offerings, the eight operating principles, promises, governance.
- [Rooms](paginas/rooms.md): the rooms as tiles, drawn from site-registry.yml.
- [Step closer](paginas/invitation.md): the invitation.

How to write a page: `docs/MARKDOWN.md` in the sjabloon.

## The sjabloon in sjabloon/

GitHub Pages serves only what is in a repository, so every organisation keeps its own copy of the sjabloon in its
`*.github.io` site. Every room of the organisation loads it from `/sjabloon/`, the same origin. The copy is made by
the central sjabloon, never by hand:

```
node scripts/sync.mjs        # run in the central sjabloon; copies sjabloon.js, js/ and css/ here
```

## Adding a room

1. The repository is a sjabloon site: `index.html`, `site.yml`, `paginas/*.md`, `llms.txt`, `.nojekyll`, with its
   `index.html` loading `/sjabloon/` (see the Universal Pattern Atlas).
2. It passes the sjabloon check, run from the central sjabloon on a clone of the room:
   `node scripts/controle.mjs <clone of the room>`.
3. GitHub Pages is switched on in that repository (Settings → Pages → deploy from the main branch, root), so it is
   served at `https://fountain-of-love.github.io/<repo>/`.
4. Add it to `site-registry.yml` with the date of the check in `nagekeken`, then run `node scripts/rooms.mjs` to draw
   its tile on the rooms page.

## Checking

```
node scripts/rooms.mjs --check                        # here: the rooms page matches the registry
node scripts/controle.mjs <this folder>               # in the central sjabloon: the site is complete and correct
```

## Previewing locally

Serve the central sjabloon on port 8772 and this site on another port:

```
python3 -m http.server 8772 --directory <central sjabloon>
python3 -m http.server 8773 --directory <this folder>
```

Then open http://localhost:8773/.
