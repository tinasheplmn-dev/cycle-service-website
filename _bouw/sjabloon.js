/* Gedeelde bouwstenen voor de bouwstap (bouw.mjs) en de server (server.js): paginaschil, fietskaarten,
   productpagina's, filters, structured data en de sitemap. Zo zien de statische versie en de versie
   die de server met de wijzigingen uit het beheer maakt er precies hetzelfde uit. */
'use strict';

const BASIS = 'https://www.cycle-service.nl/';
const WA = '31628828966';

/* de drie vaste beurten; prijs en duur zijn in het beheer aan te passen */
const DIENSTEN = {
  controle: { naam: 'Controlebeurt race, MTB of gravel', kort: 'Controlebeurt', prijs: 69, duur: 75 },
  onderhoud: { naam: 'Onderhoudsbeurt race, MTB of gravel', kort: 'Onderhoudsbeurt', prijs: 159, duur: 180 },
  ebike: { naam: 'Onderhoudsbeurt e-bike', kort: 'Onderhoudsbeurt e-bike', prijs: 85, duur: 90 },
};

/* openingstijden per weekdag (0 = zondag); Jay past ze aan in het beheer.
   status: open (met van en tot), afspraak of gesloten */
const OPENINGSTIJDEN = {
  1: { status: 'open', van: '18:00', tot: '21:00' },
  2: { status: 'open', van: '08:00', tot: '17:30' },
  3: { status: 'open', van: '08:00', tot: '17:30' },
  4: { status: 'open', van: '08:00', tot: '17:30' },
  5: { status: 'open', van: '08:00', tot: '17:30' },
  6: { status: 'open', van: '09:00', tot: '13:00' },
  0: { status: 'gesloten' },
};
const DAGNAMEN = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
const DAGVOLGORDE = [1, 2, 3, 4, 5, 6, 0];
const tijdTekst = (t) => String(t).replace(/^0(\d)/, '$1').replace(':', '.');
const tijdenRegel = (d) => (d && d.status === 'open' ? `${tijdTekst(d.van)}-${tijdTekst(d.tot)}` : d && d.status === 'afspraak' ? 'op afspraak' : 'gesloten');

const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const getal = (n) => Number(n).toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const prijsTekst = (n) => '€ ' + getal(n);
const ico = (n) => `<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-${n}"/></svg>`;
/* een foto is een bestandsnaam in assets/img (de oorspronkelijke set) of een pad zoals media/abc-800.webp (geüpload) */
const fotoUrl = (f) => (!f ? '' : f.includes('/') ? f : 'assets/img/' + f);
const grootUrl = (p) => fotoUrl(p.fotoGroot || p.foto);
const productPad = (p) => `shop-${p.id}.html`;
const STAAT = { occasion: 'Occasion', demo: 'Demo' };
const wa = (t) => `https://wa.me/${WA}?text=` + encodeURIComponent(t);
/* inkorten op een woordgrens, voor titels en omschrijvingen in Google */
const kort = (t, max) => (t.length <= max ? t : t.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, '') + '…');
const vulTokens = (s, diensten = DIENSTEN) => String(s || '').replace(/\{prijs:([a-z]+)\}/g, (m, k) => (diensten[k] ? getal(diensten[k].prijs) : m));

/* fietsen haal je rijklaar op (één per bestelling); al het andere is een artikel */
const FIETSCATEGORIEEN = ['race', 'gravel', 'mtb', 'ebike'];
const isFiets = (p) => FIETSCATEGORIEEN.includes(p.categorie);
/* vandaag in Nederland, als JJJJ-MM-DD */
const vandaag = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
/* aanbieding: een lagere prijs, eventueel tot en met een datum */
function aanbiedingActief(p, dag = vandaag()) {
  const a = Number(p.aanbieding);
  return Number.isFinite(a) && a > 0 && a < Number(p.prijs) && (!p.aanbiedingTot || p.aanbiedingTot >= dag);
}
const actuelePrijs = (p) => (aanbiedingActief(p) ? Number(p.aanbieding) : Number(p.prijs));
const DATUM_MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const datumTekst = (d) => { const [, m, dg] = String(d).split('-').map(Number); return `${dg} ${DATUM_MAAND[m - 1]}`; };
/* het label linksboven op de foto */
function fotoLabel(p) {
  if (!p.voorraad) return `<span class="staat-label${p.verwacht ? ' verwacht' : ''}">${p.verwacht ? 'Wordt verwacht' : 'Op bestelling'}</span>`;
  return STAAT[p.staat] ? `<span class="staat-label">${STAAT[p.staat]}</span>` : '';
}
function aanbiedingLabel(p) {
  if (!aanbiedingActief(p)) return '';
  const pct = Math.round((1 - Number(p.aanbieding) / Number(p.prijs)) * 100);
  return `<span class="actie-label">${pct >= 5 ? '-' + pct + '%' : 'Aanbieding'}</span>`;
}
/* prijs met de oude prijs doorgestreept als er een aanbieding loopt */
function prijsHtml(p) {
  if (!aanbiedingActief(p)) return prijsTekst(p.prijs);
  return `<s class="was" aria-label="Was ${prijsTekst(p.prijs)}">${prijsTekst(p.prijs)}</s> <span class="nu">${prijsTekst(p.aanbieding)}</span>`;
}
function voorraadTekst(p) {
  if (p.voorraad) return 'Op voorraad in Sint-Oedenrode';
  if (p.verwacht) return `Wordt verwacht${p.verwachtTekst ? ' ' + p.verwachtTekst : ''}. Reserveren? Vraag het Jay`;
  return 'Op bestelling, vraag Jay naar de levertijd';
}
/* merklogo's onder de shop en op de homepage; in het beheer aan te passen */
const MERKEN = [
  { naam: 'Mondraker', logo: 'assets/img/merken/mondraker.svg' },
  { naam: 'Orbea', logo: 'assets/img/merken/orbea-woordmerk.png' },
  { naam: 'Berria', logo: 'assets/img/merken/berria.svg' },
  { naam: 'Superior', logo: 'assets/img/merken/superior.svg' },
  { naam: "Q'Motiv", logo: 'assets/img/merken/qmotiv.png' },
  { naam: 'Gemini', logo: 'assets/img/merken/gemini.png' },
];
const merkenLijst = (merken) => (Array.isArray(merken) && merken.length ? merken : MERKEN)
  .map((m) => `<li><img src="${esc(m.logo)}" alt="${esc(m.naam)}" width="140" height="42" loading="lazy" decoding="async"></li>`).join('\n');
function categorie(cat, id) { return (cat.categorieen.find((c) => c.id === id)) || { id, naam: id, icoon: 'fiets' }; }

/* ---------- fietskaart (shop, homepage, gerelateerd) ---------- */
function kaart(p, cat) {
  const c = categorie(cat, p.categorie);
  const link = productPad(p);
  const beeld = p.foto
    ? `<a href="${link}" tabindex="-1" aria-hidden="true"><img src="${esc(fotoUrl(p.foto))}" width="800" height="600" alt="${esc(p.alt || p.merk + ' ' + p.naam)}" loading="lazy" decoding="async"></a>`
    : `<span class="foto-volgt" title="Foto volgt">${ico('tas')}<span>Foto volgt</span></span>`;
  const label = fotoLabel(p) + aanbiedingLabel(p);
  return `      <article class="fiets rand" id="p-${esc(p.id)}" data-categorie="${esc(p.categorie)}" data-merk="${esc(p.merk)}" data-staat="${esc(p.staat)}" data-prijs="${actuelePrijs(p)}" data-voorraad="${p.voorraad ? 1 : 0}"${aanbiedingActief(p) ? ' data-aanbieding="1"' : ''}>
        <div class="beeld">${beeld}${label}</div>
        <div class="inhoud">
          <span class="merknaam">${esc(p.merk)}</span>
          <h3><a class="kaartlink" href="${link}">${esc(p.naam)}</a></h3>
          <p class="spec">${esc(p.intro)}</p>
          <ul class="kenmerken">${(p.kenmerken || []).map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
${opties(p)}
        </div>
        <div class="kaartvoet">
          <div class="voetrij"><span class="type">${ico(c.icoon)} ${esc(c.naam)}${p.maat ? ' · ' + esc(p.maat) : ''}${p.levering === 'verzenden' && p.voorraad ? ' · gratis verzonden' : ''}</span><span class="prijs">${prijsHtml(p)}</span></div>
          ${actie(p)}
        </div>
      </article>`;
}
/* varianten: alleen leverbare waarden; één waarde = vaste tekst, meer = keuzemenu */
function opties(p) {
  if (!p.voorraad || !p.opties || !p.opties.length) return '';
  return `          <div class="opties">${p.opties.map((o, i) => o.waarden.length > 1
    ? `<label class="optie"><span>${esc(o.naam)}</span><select data-optie="${i}">${o.waarden.map((w) => `<option>${esc(w)}</option>`).join('')}</select></label>`
    : `<p class="optie optie-vast"><span>${esc(o.naam)}</span><strong>${esc(o.waarden[0])}</strong></p>`).join('')}</div>`;
}
function actie(p, groot) {
  const k = groot ? '' : ' knop-klein';
  return p.voorraad
    ? `<a class="knop knop-vol${k}" href="${wa(`Hoi Jay, ik wil graag de ${p.merk} ${p.naam}${p.maat ? ' (' + p.maat + ')' : ''} bestellen.`)}" target="_blank" rel="noopener" data-in-mand="${esc(p.id)}">${ico('tas')}<span data-label>In winkelwagen</span></a>`
    : p.verwacht
      ? `<a class="knop knop-lijn${k}" href="${wa(`Hoi Jay, ik wil graag de ${p.merk} ${p.naam}${p.maat ? ' (' + p.maat + ')' : ''} reserveren. Wanneer komt hij binnen?`)}" target="_blank" rel="noopener">${ico('whatsapp')}<span>Reserveer bij Jay</span></a>`
      : `<a class="knop knop-lijn${k}" href="${wa(`Hoi Jay, wat is de levertijd van de ${p.merk} ${p.naam}?`)}" target="_blank" rel="noopener">${ico('whatsapp')}<span>Vraag naar levertijd</span></a>`;
}

function filterBalk(cat) {
  const tel = (id) => cat.producten.filter((p) => p.categorie === id).length;
  const chips = [`<button type="button" class="filterchip actief" data-cat="alles" aria-pressed="true">Alles <span>${cat.producten.length}</span></button>`]
    .concat(cat.categorieen.filter((c) => tel(c.id)).map((c) => `<button type="button" class="filterchip" data-cat="${esc(c.id)}" aria-pressed="false">${ico(c.icoon)}${esc(c.naam)} <span>${tel(c.id)}</span></button>`));
  const merken = [...new Set(cat.producten.map((p) => p.merk))].sort();
  return `<div class="filters" data-filters hidden>
      <div class="filter-cats" role="group" aria-label="Kies een categorie">${chips.join('')}</div>
      <div class="filter-rest">
        <label class="filterveld"><span>Merk</span><select data-merk><option value="">Alle merken</option>${merken.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
        <label class="filterveld"><span>Staat</span><select data-soort><option value="">Nieuw en gebruikt</option><option value="nieuw">Alleen nieuw</option><option value="gebruikt">Occasion en demo</option></select></label>
        <label class="filterveld"><span>Sorteren</span><select data-sort><option value="">Aanbevolen</option><option value="op">Prijs laag naar hoog</option><option value="af">Prijs hoog naar laag</option></select></label>
        <label class="schakel"><input type="checkbox" data-voorraad><span>Alleen op voorraad</span></label>
        <p class="resultaat" data-resultaat aria-live="polite"></p>
      </div>
    </div>`;
}
const ldScript = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
function catalogusScript(cat) {
  const lijst = cat.producten.map((p) => ({ id: p.id, merk: p.merk, naam: p.naam, maat: p.maat, prijs: actuelePrijs(p), voorraad: p.voorraad, foto: fotoUrl(p.foto), categorie: p.categorie, fiets: isFiets(p), levering: p.levering, opties: p.opties }));
  return `<script type="application/json" id="catalogus">${JSON.stringify({ producten: lijst }).replace(/</g, '\\u003c')}</script>`;
}
function itemListLd(cat) {
  return ldScript({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Fietsen en onderdelen van Cycle Service', itemListElement: cat.producten.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: BASIS + productPad(p), name: `${p.merk} ${p.naam}` })) });
}

/* ---------- structured data voor één product ---------- */
function productLd(p, cat, winkel) {
  const c = categorie(cat, p.categorie);
  const v = (winkel && winkel.verzenden) || { gratisVanaf: 100 };
  const verzendbaar = p.levering === 'verzenden';
  const aanbod = {
    '@type': 'Offer', url: BASIS + productPad(p), priceCurrency: 'EUR', price: actuelePrijs(p).toFixed(2),
    availability: p.voorraad ? 'https://schema.org/InStock' : p.verwacht ? 'https://schema.org/PreOrder' : 'https://schema.org/BackOrder',
    itemCondition: p.staat === 'nieuw' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    seller: { '@type': 'Organization', name: 'Cycle Service' },
    hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'NL', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 14, returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/ReturnShippingFees' },
  };
  if (aanbiedingActief(p) && p.aanbiedingTot) aanbod.priceValidUntil = p.aanbiedingTot;
  if (verzendbaar && v.gratisVanaf != null && actuelePrijs(p) >= v.gratisVanaf) {
    aanbod.shippingDetails = { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'EUR' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'NL' }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4, unitCode: 'DAY' } } };
  } else if (!verzendbaar) {
    aanbod.availableDeliveryMethod = 'http://purl.org/goodrelations/v1#DeliveryModePickUp';
  }
  const fotos = [p.fotoGroot || p.foto, ...(p.fotos || [])].filter(Boolean).map((f) => BASIS + fotoUrl(f));
  const o = {
    '@context': 'https://schema.org', '@type': 'Product', name: `${p.merk} ${p.naam}${p.maat ? ' ' + p.maat : ''}`, sku: p.id,
    brand: { '@type': 'Brand', name: p.merk }, category: c.naam,
    description: beschrijving(p), image: fotos.length ? fotos : undefined, offers: aanbod,
  };
  if (p.ean) o.gtin = String(p.ean);
  return ldScript(o);
}
const beschrijving = (p) => p.seoOmschrijving || [p.intro, (p.kenmerken || []).join(', ')].filter(Boolean).join(' ');
function kruimelLd(stappen) {
  return ldScript({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: stappen.map(([naam, pad], i) => ({ '@type': 'ListItem', position: i + 1, name: naam, item: BASIS + pad })) });
}

/* ---------- paginaschil ---------- */
function markeerMenu(kop, pad) {
  let k = kop.replace(/ aria-current="page"/g, '');
  k = k.replace(/(<a\b[^>]*?href=")([^"#?]+)("[^>]*>)/g, (t, a, href, b) => (href === pad ? `${a}${href}" aria-current="page${b.slice(0)}` : t));
  return k;
}
function pagina(o) {
  const titel = esc(o.titel), omschrijving = esc(o.omschrijving);
  const url = BASIS + (o.pad === 'index.html' ? '' : o.pad);
  const beeld = o.ogBeeld ? BASIS + o.ogBeeld : BASIS + 'assets/img/og.jpg';
  const scripts = ['js/motion.js', 'js/main.js', 'js/winkel.js', ...(o.scripts || [])].map((s) => `<script src="${s}" defer></script>`).join('\n');
  return `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${titel}</title>
  <meta name="description" content="${omschrijving}">
  <meta name="robots" content="${o.robots || 'index, follow, max-image-preview:large'}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${o.ogType || 'website'}">
  <meta property="og:site_name" content="Cycle Service Sint-Oedenrode">
  <meta property="og:title" content="${esc(o.ogTitel || o.titel)}">
  <meta property="og:description" content="${omschrijving}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${esc(beeld)}">
  <meta property="og:locale" content="nl_NL">
${o.ogExtra || ''}  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0b1730">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">
  <link rel="preload" href="assets/fonts/big-shoulders-display.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${o.preload || ''}  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/motion.css">
${o.head || ''}
</head>
<body>

<!-- kop:start -->
${markeerMenu(o.kop, o.pad)}<!-- kop:einde -->
<main>
${o.inhoud}
</main>

<!-- voet:start -->
${o.voet}<!-- voet:einde -->
${scripts}
</body>
</html>
`;
}

/* ---------- productpagina ---------- */
function productPagina(p, cat, delen) {
  const c = categorie(cat, p.categorie);
  const naam = `${p.merk} ${p.naam}`;
  const titel = p.seoTitel || kort(`${naam}${p.maat ? ' ' + p.maat : ''}`, 44) + ' | Cycle Service';
  const omschrijving = p.seoOmschrijving || kort(`${naam}${p.maat ? ', ' + p.maat : ''} voor ${prijsTekst(actuelePrijs(p))}${aanbiedingActief(p) ? ' (aanbieding)' : ''}. ${p.intro || ''} ${p.voorraad ? 'Op voorraad' : p.verwacht ? 'Wordt verwacht' : 'Op bestelling'} in Sint-Oedenrode${p.levering === 'verzenden' ? ', gratis verzonden' : ', rijklaar afgesteld'}.`.replace(/\s+/g, ' ').trim(), 155);
  const fotos = [{ klein: p.foto, groot: p.fotoGroot || p.foto, alt: p.alt || naam }, ...(p.fotos || []).map((f, i) => ({ klein: f, groot: f, alt: `${naam}, foto ${i + 2}` }))].filter((f) => f.klein);
  const hoofd = fotos[0];
  const galerij = fotos.length > 1 ? `<div class="pf-duimen" role="list">${fotos.map((f, i) => `<button type="button" role="listitem" class="pf-duim${i ? '' : ' actief'}" data-foto="${esc(fotoUrl(f.groot))}" data-alt="${esc(f.alt)}" aria-label="Toon foto ${i + 1}"><img src="${esc(fotoUrl(f.klein))}" alt="" width="120" height="90" loading="lazy" decoding="async"></button>`).join('')}</div>` : '';
  const gerelateerd = cat.producten.filter((x) => x.id !== p.id && x.categorie === p.categorie).slice(0, 3);
  const extra = gerelateerd.length < 3 ? cat.producten.filter((x) => x.id !== p.id && x.categorie !== p.categorie && x.voorraad).slice(0, 3 - gerelateerd.length) : [];
  const omschrijvingHtml = String(p.omschrijving || '').split(/\n\s*\n/).map((a) => a.trim()).filter(Boolean).map((a) => `<p>${esc(a).replace(/\n/g, '<br>')}</p>`).join('\n');
  const usp = [
    !isFiets(p) ? ['truck', p.levering === 'verzenden' ? 'Gratis verzonden binnen Nederland, 1 tot 4 werkdagen' : 'Af te halen in de winkel'] : ['sleutel', 'Rijklaar afgesteld door Jay, op te halen in de winkel'],
    ['schild', p.staat === 'nieuw' ? '14 dagen bedenktijd en wettelijke garantie' : '14 dagen bedenktijd, minimaal een jaar wettelijke garantie'],
    ['uitleg', 'Eerst advies of een maatcheck? Bel of app Jay'],
  ];
  const inhoud = `<section class="pagina-kop compact product-kop" aria-label="Kruimelpad">
  <div class="wrap">
    <nav class="kruimel" aria-label="Kruimelpad"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="fietsen.html">Shop</a><span aria-hidden="true">/</span><a href="fietsen.html#${esc(p.categorie)}">${esc(c.naam)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.naam)}</span></nav>
  </div>
</section>

<section class="sectie product" aria-label="${esc(naam)}">
  <div class="wrap product-raster" data-product="${esc(p.id)}">
    <div class="pf">
      <div class="pf-hoofd rand">${hoofd ? `<img data-pf-hoofd src="${esc(fotoUrl(hoofd.groot))}" width="1200" height="900" alt="${esc(hoofd.alt)}" fetchpriority="high" decoding="async">` : `<span class="foto-volgt">${ico('tas')}<span>Foto volgt</span></span>`}${fotoLabel(p)}${aanbiedingLabel(p)}</div>
      ${galerij}
    </div>
    <div class="pi">
      <span class="merknaam">${esc(p.merk)}</span>
      <h1>${esc(p.naam)}</h1>
      <p class="pi-sub">${ico(c.icoon)} ${esc(c.naam)}${p.maat ? ' · ' + esc(p.maat) : ''}${STAAT[p.staat] ? ' · ' + STAAT[p.staat] : ''}</p>
      <p class="pi-prijs${aanbiedingActief(p) ? ' met-aanbieding' : ''}"><strong>${prijsHtml(p)}</strong><span>inclusief btw${aanbiedingActief(p) && p.aanbiedingTot ? ` · aanbieding t/m ${datumTekst(p.aanbiedingTot)}` : ''}</span></p>
      <p class="pi-voorraad ${p.voorraad ? 'ja' : p.verwacht ? 'verwacht' : 'nee'}"><span class="stip" aria-hidden="true"></span>${esc(voorraadTekst(p))}</p>
      <p class="pi-intro">${esc(p.intro)}</p>
${opties(p)}
      <div class="pi-knoppen">${actie(p, true)}<a class="knop knop-lijn" href="${wa(`Hoi Jay, ik heb een vraag over de ${naam}${p.maat ? ' (' + p.maat + ')' : ''}.`)}" target="_blank" rel="noopener">${ico('whatsapp')}<span>Stel een vraag</span></a></div>
      <ul class="bullets badges pi-usp">${usp.map(([i, t]) => `<li><span class="bol">${ico(i)}</span><span>${esc(t)}</span></li>`).join('')}</ul>
      ${(p.kenmerken || []).length ? `<div class="pi-specs"><h2>Specificaties</h2><ul class="kenmerken">${p.kenmerken.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>
</section>
${omschrijvingHtml ? `
<section class="sectie licht2" aria-label="Over ${isFiets(p) ? 'deze fiets' : 'dit product'}">
  <div class="wrap smal product-tekst">
    <h2>Over de ${esc(naam)}</h2>
    ${omschrijvingHtml}
  </div>
</section>` : ''}
${gerelateerd.concat(extra).length ? `
<section class="sectie" aria-label="Ook interessant">
  <div class="wrap">
    <div class="sectiekop"><h2>Ook interessant</h2></div>
    <div class="fietsen-strook shop-raster">
${gerelateerd.concat(extra).map((x) => kaart(x, cat)).join('\n')}
    </div>
  </div>
</section>` : ''}
${catalogusScript({ producten: [p, ...gerelateerd, ...extra] })}`;
  const ogExtra = `  <meta property="product:price:amount" content="${actuelePrijs(p).toFixed(2)}">\n  <meta property="product:price:currency" content="EUR">\n  <meta property="product:availability" content="${p.voorraad ? 'in stock' : p.verwacht ? 'preorder' : 'available for order'}">\n  <meta property="product:condition" content="${p.staat === 'nieuw' ? 'new' : 'used'}">\n`;
  return {
    pad: productPad(p),
    html: pagina({
      titel, omschrijving, pad: productPad(p), ogType: 'product', ogExtra, ogBeeld: hoofd ? fotoUrl(hoofd.groot) : '',
      preload: hoofd ? `  <link rel="preload" href="${esc(fotoUrl(hoofd.groot))}" as="image" fetchpriority="high">\n` : '',
      head: kruimelLd([['Home', ''], ['Shop', 'fietsen.html'], [c.naam, 'fietsen.html#' + p.categorie], [naam, productPad(p)]]) + '\n' + productLd(p, cat, delen.winkel),
      kop: delen.kop, voet: delen.voet, inhoud, scripts: ['js/product.js'],
    }),
  };
}

/* ---------- sitemap ---------- */
function sitemap(paginas, cat, datum) {
  const regels = paginas.map(([pad, prio, d]) => `  <url><loc>${BASIS}${pad === 'index.html' ? '' : pad}</loc><lastmod>${d || datum}</lastmod><priority>${prio}</priority></url>`)
    .concat(cat.producten.map((p) => `  <url><loc>${BASIS}${productPad(p)}</loc><lastmod>${(p.bijgewerkt || datum).slice(0, 10)}</lastmod><priority>${p.voorraad ? '0.6' : '0.4'}</priority>${p.foto ? `<image:image><image:loc>${BASIS}${esc(fotoUrl(p.fotoGroot || p.foto))}</image:loc></image:image>` : ''}</url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${regels.join('\n')}\n</urlset>\n`;
}
const PAGINAS = [['index.html', '1.0'], ['werkplaats.html', '0.9'], ['planner.html', '0.9'], ['fietsen.html', '0.8'], ['contact.html', '0.8'], ['over.html', '0.6'], ['voorwaarden.html', '0.3'], ['privacy.html', '0.2']];

module.exports = { MERKEN, merkenLijst, FIETSCATEGORIEEN, isFiets, vandaag, aanbiedingActief, actuelePrijs, OPENINGSTIJDEN, DAGNAMEN, DAGVOLGORDE, tijdenRegel, BASIS, DIENSTEN, PAGINAS, esc, getal, prijsTekst, fotoUrl, grootUrl, productPad, vulTokens, kaart, filterBalk, catalogusScript, itemListLd, productLd, kruimelLd, pagina, productPagina, sitemap, ldScript, markeerMenu };
