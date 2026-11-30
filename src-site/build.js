/* Construit le site redrebel.us : une adresse par langue, pages « Sécurité » et « Emplois », plan du site.
 * À lancer après chaque changement dans src-site/ :   node src-site/build.js
 * - accueil.html (modèle, en français) → /index.html (fr), /ht/index.html, /en/index.html : textes déjà écrits dans la page
 *   (Google lit le texte sans attendre le JavaScript), titre et description dans la langue, liens hreflang entre les trois.
 * - Créole : seuls les textes créoles déjà relus par la direction sont publiés ; un texte pas encore relu reste en français.
 * - Pas de nom de ville ni de station sur le site (règle du propriétaire). */
var fs = require('fs'), path = require('path'), vm = require('vm');
var RACINE = path.join(__dirname, '..'), SITE = 'https://redrebel.us';
var modele = fs.readFileSync(path.join(__dirname, 'accueil.html'), 'utf8');
var tDebut = modele.indexOf('var T = {'), tFin = modele.indexOf('\n};', tDebut) + 3;
var T = vm.runInNewContext('(' + modele.slice(tDebut + 8, tFin - 1) + ')');
var STYLE = modele.slice(modele.indexOf('<style>'), modele.indexOf('</style>') + 8);
var TELS = ['+509 4187 8810', '+509 4187 8805'];
var AUJ = new Date().toISOString().slice(0, 10);

function ecrire(rel, html) { var f = path.join(RACINE, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); console.log('écrit', rel, html.length); }
function attr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
function texte(s) { return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
function alternates(urls) {   // urls : { fr: '/', ht: '/ht/', en: '/en/' }
  return Object.keys(urls).map(function (l) { return '<link rel="alternate" hreflang="' + l + '" href="' + SITE + urls[l] + '">'; }).join('\n') +
    (urls.fr ? '\n<link rel="alternate" hreflang="x-default" href="' + SITE + urls.fr + '">' : '');
}
function tete(o) {   // o : { titre, desc, url, urls, locale, jsonld }
  return '<title>' + texte(o.titre) + '</title>\n<meta name="description" content="' + attr(texte(o.desc)) + '">\n<link rel="canonical" href="' + SITE + o.url + '">\n' + alternates(o.urls) + '\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Red Rebel Distribution">\n<meta property="og:title" content="' + attr(texte(o.titre)) + '">\n' +
    '<meta property="og:description" content="' + attr(texte(o.desc)) + '">\n<meta property="og:url" content="' + SITE + o.url + '">\n<meta property="og:image" content="' + SITE + '/icon.png">\n<meta property="og:locale" content="' + o.locale + '">\n' +
    '<meta name="twitter:card" content="summary">\n' + (o.jsonld ? '<script type="application/ld+json">' + JSON.stringify(o.jsonld) + '</script>\n' : '');
}
var ORG = {
  '@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', name: 'Red Rebel Distribution', alternateName: 'Red Rebel', url: SITE + '/', logo: SITE + '/icon.png',
  email: 'info@redrebel.us', telephone: TELS[0], areaServed: { '@type': 'Country', name: 'Haiti' },
  description: 'Propane filling stations and bulk propane delivery by tanker truck in Haiti.',
  contactPoint: TELS.map(function (t) { return { '@type': 'ContactPoint', telephone: t, contactType: 'customer service', areaServed: 'HT', availableLanguage: ['fr', 'ht', 'en'] }; }),
  makesOffer: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Propane cylinder refill', serviceType: 'Propane filling station', areaServed: 'HT' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Bulk propane delivery', serviceType: 'Bulk propane delivery by tanker truck', areaServed: 'HT' } }]
};

/* ---------- Accueil : trois langues ---------- */
var ACC = { fr: '/', ht: '/ht/', en: '/en/' };
var META = {
  fr: { titre: 'Propane en Haïti : stations de remplissage et livraison en vrac | Red Rebel Distribution', desc: 'Red Rebel Distribution remplit vos bonbonnes de propane dans ses stations et livre le propane en vrac par camion-citerne en Haïti. Commande en vrac, ouverture de station, emplois : contactez-nous.', locale: 'fr_HT' },
  ht: { titre: texte(T.ht.h1) + ' | Red Rebel Distribution', desc: T.ht.hsub, locale: 'ht_HT' },   // textes créoles déjà relus (titre et sous-titre de la page)
  en: { titre: 'Propane in Haiti: cylinder refill stations and bulk delivery | Red Rebel Distribution', desc: 'Red Rebel Distribution fills propane cylinders at its stations and delivers bulk propane by tanker truck in Haiti. Bulk orders, opening a station, jobs: contact us.', locale: 'en_US' }
};
['fr', 'ht', 'en'].forEach(function (l) {
  var t = T[l], h = modele.replace('<html lang="fr">', '<html lang="' + l + '">');
  var site = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + ACC[l], name: 'Red Rebel Distribution', inLanguage: l, publisher: { '@id': SITE + '/#org' } };
  var head = tete({ titre: META[l].titre, desc: META[l].desc, url: ACC[l], urls: ACC, locale: META[l].locale, jsonld: [ORG, site] });
  if (l === 'fr') head += '<script>if (/[?&]l=(ht|en)\\b/.test(location.search)) location.replace("/" + RegExp.$1 + "/");</script>\n';   // anciens liens ?l=en
  h = h.replace('{{HEAD}}', head);
  h = h.replace(/(<([a-z0-9]+)\b[^>]*\bdata-t="(\w+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, function (m, o, tag, k, inner, f) {
    var v = t[k] !== undefined ? t[k] : T.fr[k];
    return typeof v === 'string' ? o + v + f : m;
  });
  h = h.replace(/(<a data-l="(\w+)")/g, function (m, a, x) { return a + (x === l ? ' class="on"' : ''); });
  ecrire((l === 'fr' ? '' : l + '/') + 'index.html', h);
});

/* ---------- Pages simples (sécurité, emplois) ---------- */
function page(o) {   // o : { l, url, urls, titre, desc, h1, kick, lead, corps, script, jsonld }
  var nav = o.l === 'en' ? [['/en/', 'Home'], ['/en/#vrac', 'Bulk delivery'], ['/en/safety/', 'Safety'], ['/en/jobs/', 'Jobs'], ['/en/#contact', 'Contact']]
    : [['/', 'Accueil'], ['/#vrac', 'Livraison en vrac'], ['/securite/', 'Sécurité'], ['/emplois/', 'Emplois'], ['/#contact', 'Contact']];
  var langs = Object.keys(o.urls).map(function (x) { return '<a data-l="' + x + '" href="' + o.urls[x] + '" hreflang="' + x + '"' + (x === o.l ? ' class="on"' : '') + '>' + (x === 'ht' ? 'KR' : x.toUpperCase()) + '</a>'; }).join('');
  var wa = 'https://wa.me/' + TELS[0].replace(/\D/g, '');
  return '<!DOCTYPE html>\n<html lang="' + o.l + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    tete({ titre: o.titre, desc: o.desc, url: o.url, urls: o.urls, locale: o.l === 'en' ? 'en_US' : 'fr_HT', jsonld: o.jsonld }) +
    '<link rel="icon" href="/icon.png">\n<meta name="theme-color" content="#C21C34">\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap" rel="stylesheet">\n' + STYLE +
    '\n<style>.pg { padding:120px 0 70px; } .pg h1 { font-size:clamp(32px,5.4vw,52px); color:var(--ink); } .pg .lead { margin-bottom:28px; } .bloc { background:#fff; border:1px solid var(--line); border-radius:18px; padding:24px 26px; margin:0 0 16px; } .bloc h2 { font-size:22px; margin:0 0 10px; letter-spacing:-.3px; } .bloc ul { margin:0; padding-left:20px; } .bloc li { margin:6px 0; } .alerte { background:#fff4f4; border-color:#f0c4c9; } .job { display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; }</style>\n' +
    '</head>\n<body>\n<header id="hd" class="solid"><div class="wrap bar"><a class="brand" href="' + (o.l === 'en' ? '/en/' : '/') + '"><img src="/flamme.webp" alt="" width="40" height="40"><span><b>Red</b>Rebel</span></a>' +
    '<nav>' + nav.map(function (n) { return '<a href="' + n[0] + '">' + n[1] + '</a>'; }).join('') + '</nav><div class="sp"></div><div class="lang" role="group" aria-label="Langue">' + langs + '</div></div></header>\n' +
    '<main class="pg"><div class="wrap"><div class="kick">' + o.kick + '</div><h1>' + o.h1 + '</h1><p class="lead">' + o.lead + '</p>' + o.corps + '</div></main>\n' +
    '<footer><div class="wrap"><div class="foot"><div><a class="brand" href="' + (o.l === 'en' ? '/en/' : '/') + '"><img src="/flamme.webp" alt="" width="40" height="40"><span><b>Red</b>Rebel</span></a></div>' +
    '<div class="fl">' + nav.map(function (n) { return '<a href="' + n[0] + '">' + n[1] + '</a>'; }).join('') + '<a href="/app/">' + (o.l === 'en' ? 'Staff area' : 'Espace employés') + '</a></div></div>' +
    '<div class="legal"><span>© ' + AUJ.slice(0, 4) + ' Red Rebel Distribution</span><span>' + TELS.join(' · ') + ' · info@redrebel.us</span></div></div></footer>\n' +
    '<a class="fab" aria-label="WhatsApp" href="' + wa + '"><svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 0 1 12 4z"/></svg></a>\n' +
    (o.script ? '<script>' + o.script + '</script>\n' : '') + '</body>\n</html>\n';
}

/* ---------- Sécurité ---------- */
var SECU = {
  fr: { url: '/securite/', titre: 'Sécurité du propane : bonbonne, fuite de gaz, transport | Red Rebel Distribution', desc: 'Conseils de sécurité pour le propane à la maison et au commerce en Haïti : ranger la bonbonne, chercher une fuite, que faire si vous sentez le gaz, transporter une bonbonne.',
    kick: 'Sécurité', h1: 'Le propane en toute sécurité', lead: 'Le propane est sûr quand on suit quelques règles simples. Voici ce que nous demandons à nos clients et à nos équipes.',
    blocs: [
      ['Si vous sentez le gaz', ['Fermez le robinet de la bonbonne tout de suite.', 'N\'allumez rien et n\'éteignez rien : pas de flamme, pas d\'interrupteur, pas de téléphone près de l\'odeur.', 'Ouvrez les portes et les fenêtres. Le propane est plus lourd que l\'air : il reste près du sol.', 'Sortez tout le monde et éloignez-vous. Ne revenez que quand l\'odeur a disparu.', 'Faites vérifier l\'installation avant de vous en servir à nouveau.'], true],
      ['Ranger la bonbonne', ['Toujours debout, jamais couchée.', 'Dans un endroit aéré, de préférence dehors, à l\'ombre.', 'Loin du soleil direct, du feu et de toute source de chaleur.', 'Jamais dans une cave, un trou ou un endroit fermé et bas.', 'Robinet fermé quand vous ne cuisinez pas.']],
      ['Chercher une fuite', ['Mettez de l\'eau savonneuse sur le robinet, le détendeur et le tuyau.', 'Des bulles qui grossissent : il y a une fuite. Fermez le robinet et faites réparer.', 'Jamais une flamme ou un briquet pour chercher une fuite.']],
      ['Tuyau et détendeur', ['Vérifiez le tuyau souvent : pas de fissure, pas de partie dure ou abîmée.', 'Changez un tuyau ou un détendeur abîmé avant de vous en servir.', 'Serrez bien les raccords, sans forcer.']],
      ['Transporter une bonbonne', ['Debout et bien attachée, pour qu\'elle ne tombe pas et ne roule pas.', 'Fenêtres ouvertes si elle est dans une voiture ; jamais laissée au soleil dans un véhicule fermé.', 'Pas de cigarette pendant le transport.']],
      ['À la station', ['Moteur arrêté pendant le remplissage, pas de cigarette, pas de téléphone près de la pompe.', 'La bonbonne est remplie au compteur, devant vous.', 'Une bonbonne rouillée, cabossée ou avec un robinet abîmé n\'est pas remplie : c\'est pour votre sécurité.']]
    ],
    faq: [['Que faire si je sens le gaz chez moi ?', 'Fermez le robinet de la bonbonne, n\'allumez rien, ouvrez portes et fenêtres, sortez et éloignez-vous, puis faites vérifier l\'installation avant de vous en resservir.'],
      ['Comment savoir si ma bonbonne fuit ?', 'Mettez de l\'eau savonneuse sur le robinet, le détendeur et le tuyau. Si des bulles se forment, il y a une fuite : fermez le robinet et faites réparer. N\'utilisez jamais de flamme.'],
      ['Où ranger une bonbonne de propane ?', 'Debout, dans un endroit aéré et à l\'ombre, de préférence dehors, loin de la chaleur et jamais dans un endroit fermé et bas.']],
    aide: 'Une question sur la sécurité ou une bonbonne qui vous inquiète ?', ecrire: 'Écrire sur WhatsApp', appeler: 'Appeler' },
  en: { url: '/en/safety/', titre: 'Propane safety: cylinders, gas leaks, transport | Red Rebel Distribution', desc: 'Propane safety advice for homes and businesses in Haiti: storing a cylinder, finding a leak, what to do if you smell gas, transporting a cylinder.',
    kick: 'Safety', h1: 'Using propane safely', lead: 'Propane is safe when a few simple rules are followed. This is what we ask of our customers and our teams.',
    blocs: [
      ['If you smell gas', ['Close the cylinder valve right away.', 'Do not turn anything on or off: no flame, no switch, no phone near the smell.', 'Open doors and windows. Propane is heavier than air: it stays close to the ground.', 'Get everyone out and move away. Only come back when the smell is gone.', 'Have the installation checked before using it again.'], true],
      ['Storing the cylinder', ['Always upright, never lying down.', 'In a ventilated place, preferably outdoors, in the shade.', 'Away from direct sun, fire and any heat source.', 'Never in a basement, a pit or a closed low space.', 'Valve closed when you are not cooking.']],
      ['Finding a leak', ['Put soapy water on the valve, the regulator and the hose.', 'Growing bubbles mean a leak. Close the valve and have it repaired.', 'Never use a flame or a lighter to look for a leak.']],
      ['Hose and regulator', ['Check the hose often: no cracks, no hard or damaged parts.', 'Replace a damaged hose or regulator before using it.', 'Tighten connections well, without forcing.']],
      ['Transporting a cylinder', ['Upright and tied down so it cannot fall or roll.', 'Windows open if it is in a car; never left in the sun in a closed vehicle.', 'No smoking during transport.']],
      ['At the station', ['Engine off while filling, no smoking, no phone near the pump.', 'Your cylinder is filled on the meter, in front of you.', 'A rusty or dented cylinder, or one with a damaged valve, is not filled: it is for your safety.']]
    ],
    faq: [['What should I do if I smell gas at home?', 'Close the cylinder valve, turn nothing on, open doors and windows, get out and move away, then have the installation checked before using it again.'],
      ['How do I know if my cylinder is leaking?', 'Put soapy water on the valve, the regulator and the hose. If bubbles form, there is a leak: close the valve and have it repaired. Never use a flame.'],
      ['Where should I store a propane cylinder?', 'Upright, in a ventilated, shaded place, preferably outdoors, away from heat and never in a closed low space.']],
    aide: 'A safety question, or a cylinder that worries you?', ecrire: 'Message us on WhatsApp', appeler: 'Call' }
};
var SU = { fr: '/securite/', en: '/en/safety/' };
['fr', 'en'].forEach(function (l) {
  var s = SECU[l], wa = 'https://wa.me/' + TELS[0].replace(/\D/g, '');
  var corps = s.blocs.map(function (b) { return '<section class="bloc' + (b[2] ? ' alerte' : '') + '" style="padding:24px 26px"><h2>' + b[0] + '</h2><ul>' + b[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></section>'; }).join('') +
    '<div class="bloc"><h2>' + s.aide + '</h2><div class="acts"><a class="btn wa" href="' + wa + '">' + s.ecrire + '</a><a class="btn red" href="tel:+' + TELS[0].replace(/\D/g, '') + '">' + s.appeler + ' ' + TELS[0] + '</a></div></div>';
  var faq = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: l, mainEntity: s.faq.map(function (q) { return { '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } }; }) };
  ecrire(s.url.slice(1) + 'index.html', page({ l: l, url: s.url, urls: SU, titre: s.titre, desc: s.desc, kick: s.kick, h1: s.h1, lead: s.lead, corps: corps, jsonld: [ORG, faq] }));
});

/* ---------- Emplois ---------- */
var API = 'https://script.google.com/macros/s/AKfycbzoU3mNR2w0l9VgB9qCRVARPc8DivIqbNUhisGzo9SnOpXW93_nCEitGHewdgwikQb6/exec';
/* Métiers chez RRD : affichés même sans poste ouvert. Pas de salaire, pas de lieux, rien sur nos méthodes internes. */
var GENRES = ['Pompiste-caissier(ère)', 'Chauffeur de camion-citerne', 'Aide-chauffeur', 'Gérant(e) de station', 'Bureau / comptabilité', 'Entretien / mécanique', 'Magasinier(ère)', 'Agent(e) administratif(ve) et service client', 'Commercial(e) – ventes aux entreprises', 'Superviseur(e) des opérations', 'Autre'];
var METIERS = [   // [genre (valeur du formulaire), groupe, fr, en] ; chaque langue : [titre, résumé, tâches, profil]
  ['Pompiste-caissier(ère)', 'terrain',
    ['Pompiste-caissier(ère)', 'Vous servez les clients à la station : remplissage des bouteilles de propane et encaissement.',
      ['Accueillir les clients et remplir les bouteilles en suivant les règles de sécurité', 'Encaisser, rendre la monnaie juste et tenir la caisse en ordre', 'Garder la station propre, rangée et sûre', 'Rendre compte des ventes à la fin de chaque service'],
      ['Honnêteté et sérieux avec l\'argent', 'Bon accueil, patience avec les clients', 'Savoir lire, écrire et compter', 'Ponctualité ; horaires par rotation, week-ends compris']],
    ['Pump attendant-cashier', 'You serve customers at the station: filling propane cylinders and taking payment.',
      ['Welcome customers and fill cylinders following the safety rules', 'Take payment, give correct change and keep the cash in order', 'Keep the station clean, tidy and safe', 'Report sales at the end of each shift'],
      ['Honest and careful with money', 'Friendly and patient with customers', 'Able to read, write and count', 'Punctual; rotating hours, weekends included']]],
  ['Gérant(e) de station', 'terrain',
    ['Gérant(e) de station', 'Vous êtes responsable du bon fonctionnement d\'une station et de son équipe.',
      ['Organiser l\'équipe et les horaires, former les nouveaux', 'Veiller au service client, à la sécurité et à la propreté', 'Suivre le stock, la caisse et les rapports de la station', 'Signaler les pannes et les besoins à la direction'],
      ['Expérience en vente, en commerce ou en encadrement', 'Rigueur, honnêteté, sens des responsabilités', 'Savoir gérer une équipe et régler les problèmes avec calme', 'À l\'aise avec les chiffres et un téléphone']],
    ['Station manager', 'You are responsible for running a station and its team.',
      ['Organise the team and schedules, train new staff', 'Make sure customer service, safety and cleanliness are right', 'Follow the station\'s stock, cash and reports', 'Report breakdowns and needs to management'],
      ['Experience in sales, retail or supervising people', 'Careful, honest and responsible', 'Able to lead a team and solve problems calmly', 'Comfortable with numbers and a smartphone']]],
  ['Chauffeur de camion-citerne', 'terrain',
    ['Chauffeur de camion-citerne', 'Vous livrez le propane en vrac aux stations et aux clients avec un camion-citerne.',
      ['Conduire le camion en toute sécurité et respecter les tournées prévues', 'Faire les livraisons en suivant les règles de sécurité du propane', 'Vérifier le camion chaque jour et signaler toute anomalie', 'Remettre les documents de livraison signés'],
      ['Permis de conduire valide pour poids lourds', 'Expérience de conduite de camion (citerne : un plus)', 'Prudence, calme et ponctualité', 'Honnêteté et respect des clients']],
    ['Tanker truck driver', 'You deliver bulk propane to stations and customers with a tanker truck.',
      ['Drive the truck safely and follow the planned routes', 'Make deliveries following propane safety rules', 'Check the truck every day and report any problem', 'Hand in signed delivery documents'],
      ['Valid heavy-vehicle driving licence', 'Truck driving experience (tanker experience a plus)', 'Careful, calm and punctual', 'Honest and respectful with customers']]],
  ['Aide-chauffeur', 'terrain',
    ['Aide-chauffeur', 'Vous accompagnez le chauffeur et l\'aidez pendant les livraisons.',
      ['Aider au branchement et au débranchement pendant les livraisons', 'Guider le camion pendant les manœuvres', 'Aider à vérifier et à garder le camion propre', 'Respecter et faire respecter les règles de sécurité'],
      ['Bonne condition physique', 'Attentif(ve), prudent(e) et ponctuel(le)', 'Envie d\'apprendre (formation donnée)', 'Permis de conduire : un plus']],
    ['Driver\'s helper', 'You go with the driver and help during deliveries.',
      ['Help connect and disconnect during deliveries', 'Guide the truck while manoeuvring', 'Help check the truck and keep it clean', 'Follow the safety rules and make sure others do'],
      ['Physically fit', 'Attentive, careful and punctual', 'Willing to learn (training given)', 'Driving licence a plus']]],
  ['Entretien / mécanique', 'terrain',
    ['Technicien(ne) d\'entretien / mécanique', 'Vous gardez les camions et l\'équipement des stations en bon état de marche.',
      ['Faire l\'entretien préventif des camions et des équipements', 'Diagnostiquer et réparer les pannes', 'Noter chaque intervention et les pièces utilisées', 'Conseiller sur l\'achat de pièces et d\'outils'],
      ['Expérience en mécanique de camions ou en équipements à gaz', 'Sens de la sécurité', 'Disponible pour les urgences', 'Rigueur et honnêteté']],
    ['Maintenance technician / mechanic', 'You keep the trucks and station equipment in good working order.',
      ['Carry out preventive maintenance on trucks and equipment', 'Diagnose and repair breakdowns', 'Record each job and the parts used', 'Advise on buying parts and tools'],
      ['Experience in truck mechanics or gas equipment', 'Strong safety sense', 'Available for emergencies', 'Careful and honest']]],
  ['Magasinier(ère)', 'terrain',
    ['Magasinier(ère)', 'Vous gérez le magasin de pièces et d\'équipements.',
      ['Recevoir, ranger et identifier les pièces et l\'équipement', 'Sortir le matériel demandé et noter chaque mouvement', 'Faire les inventaires et signaler ce qui manque', 'Garder le magasin propre, rangé et sûr'],
      ['Organisation et rigueur', 'Honnêteté', 'Savoir lire, écrire et compter', 'À l\'aise avec un téléphone']],
    ['Storekeeper', 'You run the store of spare parts and equipment.',
      ['Receive, store and label parts and equipment', 'Issue the items requested and record every movement', 'Take stock counts and report what is missing', 'Keep the store clean, tidy and safe'],
      ['Organised and careful', 'Honest', 'Able to read, write and count', 'Comfortable with a smartphone']]],
  ['Bureau / comptabilité', 'bureau',
    ['Comptable / assistant(e) comptable', 'Vous tenez les comptes de l\'entreprise à jour et justes.',
      ['Enregistrer les ventes, les achats et les dépenses', 'Faire les rapprochements et suivre les paiements des clients', 'Préparer les rapports pour la direction', 'Classer les pièces justificatives'],
      ['Formation en comptabilité', 'Maîtrise d\'Excel ou de Google Sheets (logiciel comptable : un plus)', 'Rigueur, discrétion et honnêteté', 'Français écrit correct']],
    ['Accountant / accounting assistant', 'You keep the company\'s books up to date and accurate.',
      ['Record sales, purchases and expenses', 'Reconcile accounts and follow customer payments', 'Prepare reports for management', 'File supporting documents'],
      ['Accounting training', 'Good with Excel or Google Sheets (accounting software a plus)', 'Careful, discreet and honest', 'Good written French']]],
  ['Agent(e) administratif(ve) et service client', 'bureau',
    ['Agent(e) administratif(ve) et service client', 'Vous êtes la voix de Red Rebel au téléphone et sur WhatsApp, et vous soutenez le bureau.',
      ['Répondre aux clients et aux demandes de livraison', 'Prendre les commandes et les transmettre à l\'équipe', 'Tenir les dossiers et les documents à jour', 'Aider la direction dans le travail de bureau'],
      ['Bon accueil et politesse', 'Créole et français ; anglais : un plus', 'À l\'aise avec un ordinateur et WhatsApp', 'Organisation et discrétion']],
    ['Office and customer service agent', 'You are Red Rebel\'s voice on the phone and on WhatsApp, and you support the office.',
      ['Answer customers and delivery requests', 'Take orders and pass them to the team', 'Keep files and documents up to date', 'Help management with office work'],
      ['Friendly and polite', 'Creole and French; English a plus', 'Comfortable with a computer and WhatsApp', 'Organised and discreet']]],
  ['Commercial(e) – ventes aux entreprises', 'bureau',
    ['Commercial(e) – ventes aux entreprises', 'Vous trouvez et suivez les clients qui achètent du propane en vrac : restaurants, hôtels, entreprises.',
      ['Visiter et contacter de nouveaux clients', 'Présenter nos services et préparer les offres', 'Suivre les clients et leur satisfaction', 'Rendre compte de vos visites et résultats'],
      ['Expérience en vente', 'Bon contact, persévérance', 'Créole et français ; anglais : un plus', 'Permis de conduire : un plus']],
    ['Business sales representative', 'You find and follow customers who buy bulk propane: restaurants, hotels, businesses.',
      ['Visit and contact new customers', 'Present our services and prepare offers', 'Follow up customers and their satisfaction', 'Report on your visits and results'],
      ['Sales experience', 'Good with people, persistent', 'Creole and French; English a plus', 'Driving licence a plus']]],
  ['Superviseur(e) des opérations', 'bureau',
    ['Superviseur(e) des opérations', 'Vous coordonnez les stations et les livraisons pour que tout tourne bien chaque jour.',
      ['Suivre les stations et les tournées de livraison', 'Visiter les stations et accompagner les gérants', 'Régler les problèmes et faire remonter les besoins', 'Veiller au respect des règles de sécurité partout'],
      ['Expérience en gestion d\'opérations, de distribution ou de logistique', 'Leadership, calme et sens de l\'organisation', 'Permis de conduire', 'Disponible et sur le terrain']],
    ['Operations supervisor', 'You coordinate the stations and deliveries so everything runs well every day.',
      ['Follow the stations and delivery routes', 'Visit stations and support the managers', 'Solve problems and pass needs up to management', 'Make sure safety rules are followed everywhere'],
      ['Experience in operations, distribution or logistics', 'Leadership, calm and well organised', 'Driving licence', 'Available and out in the field']]]
];
var METIERS_TXT = {
  fr: { titre: 'Nos métiers', lead: 'Voici les métiers chez Red Rebel, même quand aucun poste n\'est ouvert. Si l\'un d\'eux vous intéresse, envoyez une candidature spontanée : nous la gardons pour les prochains recrutements.',
    terrain: 'Stations et livraisons', bureau: 'Bureau', taches: 'Ce que vous ferez', profil: 'Ce que nous cherchons', postuler: 'Postuler pour ce métier' },
  en: { titre: 'Our jobs', lead: 'These are the jobs at Red Rebel, even when no position is open. If one interests you, send an open application: we keep it for future hiring.',
    terrain: 'Stations and deliveries', bureau: 'Office', taches: 'What you will do', profil: 'What we look for', postuler: 'Apply for this job' }
};
function metiersHtml(l) {
  var t = METIERS_TXT[l], k = l === 'fr' ? 2 : 3;
  var bloc = function (m) {
    var x = m[k];
    return '<details class="bloc metier"><summary><strong>' + x[0] + '</strong><span class="mut"> — ' + x[1] + '</span></summary>' +
      '<div class="mcols"><div><h3>' + t.taches + '</h3><ul>' + x[2].map(function (y) { return '<li>' + y + '</li>'; }).join('') + '</ul></div>' +
      '<div><h3>' + t.profil + '</h3><ul>' + x[3].map(function (y) { return '<li>' + y + '</li>'; }).join('') + '</ul></div></div>' +
      '<button class="btn red" type="button" style="border:0;cursor:pointer;margin-top:12px" onclick="metier(\'' + attr(m[0]).replace(/'/g, '\\\'') + '\')">' + t.postuler + '</button></details>';
  };
  return '<h2 style="font-size:26px;margin-top:34px" id="metiers">' + t.titre + '</h2><p>' + t.lead + '</p>' +
    ['terrain', 'bureau'].map(function (g) { return '<h3 style="margin:20px 0 10px">' + t[g] + '</h3>' + METIERS.filter(function (m) { return m[1] === g; }).map(bloc).join(''); }).join('');
}
var EMP = {
  fr: { url: '/emplois/', titre: 'Emplois chez Red Rebel Distribution : pompiste, chauffeur | Propane en Haïti', desc: 'Travaillez chez Red Rebel Distribution, propane en Haïti : postes ouverts (pompiste-caissier, chauffeur de camion-citerne, aide) et candidature en ligne avec CV.',
    kick: 'Emplois', h1: 'Travailler chez Red Rebel', lead: 'Nous cherchons des personnes sérieuses, honnêtes et accueillantes pour nos stations et nos camions. Choisissez un poste et envoyez votre candidature : nous appelons les personnes retenues.',
    ouverts: 'Postes ouverts', aucun: 'Aucun poste ouvert pour le moment. Découvrez nos métiers ci-dessous et envoyez une candidature spontanée.', charge: 'Chargement des postes…', postuler: 'Postuler', exig: 'Exigences',
    form: 'Votre candidature', poste: 'Poste *', spont: 'Candidature spontanée', genre: 'Métier souhaité', nom: 'Nom et prénom *', tel: 'Téléphone (WhatsApp) *', mail: 'Courriel (facultatif)', zone: 'Où habitez-vous ? (ville, zone) *',
    exp: 'Votre expérience', permis: 'Permis de conduire', oui: 'Oui', non: 'Non', choix: '— choisir —', dispo: 'Disponible à partir de', msg: 'Message (facultatif)', cv: 'CV ou lettre (PDF ou photo, 4 Mo au plus, facultatif)',
    accord: 'J\'accepte que Red Rebel Distribution garde ces informations pour le recrutement. *', envoyer: 'Envoyer ma candidature', envoi: 'Envoi…', ok: 'Merci ! Votre candidature est bien reçue. Nous appelons les personnes retenues.',
    manque: 'Remplissez les cases marquées *.', accordko: 'Cochez la case d\'accord pour envoyer votre candidature.', telko: 'Numéro de téléphone incomplet.', mailko: 'Courriel invalide.', fichierko: 'Fichier refusé : PDF, JPG ou PNG, 4 Mo au plus.', trop: 'Trop de candidatures en ce moment. Réessayez dans une heure.', reseau: 'Pas de connexion. Réessayez.',
    genres: GENRES },
  en: { url: '/en/jobs/', titre: 'Jobs at Red Rebel Distribution: pump attendant, driver | Propane in Haiti', desc: 'Work at Red Rebel Distribution, propane in Haiti: open positions (pump attendant-cashier, tanker truck driver, helper) and online application with CV.',
    kick: 'Jobs', h1: 'Work at Red Rebel', lead: 'We are looking for serious, honest and welcoming people for our stations and trucks. Choose a position and send your application: we call the people we select.',
    ouverts: 'Open positions', aucun: 'No open position right now. See our jobs below and send an open application.', charge: 'Loading positions…', postuler: 'Apply', exig: 'Requirements',
    form: 'Your application', poste: 'Position *', spont: 'Open application', genre: 'Job you want', nom: 'Full name *', tel: 'Phone (WhatsApp) *', mail: 'Email (optional)', zone: 'Where do you live? (town, area) *',
    exp: 'Your experience', permis: 'Driving licence', oui: 'Yes', non: 'No', choix: '— choose —', dispo: 'Available from', msg: 'Message (optional)', cv: 'CV or letter (PDF or photo, 4 MB max, optional)',
    accord: 'I agree that Red Rebel Distribution keeps this information for recruitment. *', envoyer: 'Send my application', envoi: 'Sending…', ok: 'Thank you! Your application has been received. We call the people we select.',
    manque: 'Fill in the boxes marked *.', accordko: 'Tick the consent box to send your application.', telko: 'Incomplete phone number.', mailko: 'Invalid email.', fichierko: 'File refused: PDF, JPG or PNG, 4 MB max.', trop: 'Too many applications right now. Try again in an hour.', reseau: 'No connection. Try again.',
    genres: GENRES,
    genresTxt: ['Pump attendant-cashier', 'Tanker truck driver', 'Driver\'s helper', 'Station manager', 'Accounting', 'Maintenance / mechanics', 'Storekeeper', 'Office and customer service', 'Business sales', 'Operations supervisor', 'Other'] }
};
var EU = { fr: '/emplois/', en: '/en/jobs/' };
['fr', 'en'].forEach(function (l) {
  var s = EMP[l], gt = s.genresTxt || s.genres;
  var champ = function (id, lab, inp, plein) { return '<div class="fg' + (plein ? ' full' : '') + '"><label for="' + id + '">' + lab + '</label>' + inp + '</div>'; };
  var corps = '<style>.metier summary { cursor:pointer; list-style-position:outside; } .metier summary .mut { color:var(--mut); } .metier h3 { font-size:16px; margin:14px 0 6px; } .mcols { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:4px 26px; }</style>' +
    '<h2 style="font-size:26px">' + s.ouverts + '</h2><div id="postes"><p class="mut">' + s.charge + '</p></div>' + metiersHtml(l) +
    '<h2 style="font-size:26px;margin-top:34px" id="form">' + s.form + '</h2><form class="fm" id="fmCand" novalidate onsubmit="envoyer(event)" style="border:1px solid var(--line);margin-top:10px">' +
    champ('c_poste', s.poste, '<select id="c_poste" onchange="majGenre()"><option value="">' + s.spont + '</option></select>') +
    champ('c_genre', s.genre, '<select id="c_genre" onchange="majGenre()"><option value="">' + s.choix + '</option>' + s.genres.map(function (g, i) { return '<option value="' + attr(g) + '">' + gt[i] + '</option>'; }).join('') + '</select>') +
    champ('c_nom', s.nom, '<input id="c_nom" autocomplete="name" maxlength="80">') + champ('c_tel', s.tel, '<input id="c_tel" type="tel" autocomplete="tel" maxlength="30" placeholder="+509">') +
    champ('c_mail', s.mail, '<input id="c_mail" type="email" autocomplete="email" maxlength="80">') + champ('c_zone', s.zone, '<input id="c_zone" maxlength="80">') +
    champ('c_permis', s.permis, '<select id="c_permis"><option value="">' + s.choix + '</option><option value="oui">' + s.oui + '</option><option value="non">' + s.non + '</option></select>') +
    champ('c_dispo', s.dispo, '<input id="c_dispo" type="date">') +
    champ('c_exp', s.exp, '<textarea id="c_exp" rows="3" maxlength="1000"></textarea>', true) + champ('c_msg', s.msg, '<textarea id="c_msg" rows="3" maxlength="1000"></textarea>', true) +
    champ('c_cv', s.cv, '<input id="c_cv" type="file" accept="application/pdf,image/jpeg,image/png">', true) +
    '<div class="full"><label style="display:flex;gap:10px;align-items:flex-start;font-weight:600"><input type="checkbox" id="c_ok" style="width:auto;margin-top:5px">' + s.accord + '</label></div>' +
    '<div class="hp" aria-hidden="true"><label for="c_site">Site</label><input id="c_site" tabindex="-1" autocomplete="off"></div>' +
    '<div class="full"><button class="btn red" id="c_btn" type="submit" style="border:0;cursor:pointer">' + s.envoyer + '</button><p class="fmMsg" id="c_rep" role="status"></p></div></form>';
  var script = 'var API=' + JSON.stringify(API) + ', L=' + JSON.stringify(l) + ', S=' + JSON.stringify(s) + ', POSTES=[];\n' + function () {
    function esc(x) { return String(x || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function tr(o) { return (o && (o[L] || o.fr)) || ''; }
    function g(id) { return document.getElementById(id); }
    function majGenre() { var p = POSTES.filter(function (x) { return x.id === g('c_poste').value; })[0]; if (p) g('c_genre').value = p.genre; }
    function choisir(id) { g('c_poste').value = id; majGenre(); g('form').scrollIntoView({ behavior: 'smooth' }); }
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'postes' }) }).then(function (r) { return r.json(); }).then(function (d) {
      POSTES = (d && d.ok && d.data.postes) || [];
      g('postes').innerHTML = POSTES.length ? POSTES.map(function (p) {
        return '<div class="bloc job"><div><h2 style="margin:0 0 4px">' + esc(tr(p.titre)) + '</h2>' + (tr(p.description) ? '<p style="margin:0;white-space:pre-wrap">' + esc(tr(p.description)) + '</p>' : '') +
          (p.exigences ? '<p class="mut" style="margin:6px 0 0;color:var(--mut)">' + esc(S.exig) + ' : ' + esc(p.exigences) + '</p>' : '') + '</div><button class="btn red" style="border:0;cursor:pointer" onclick="choisir(\'' + esc(p.id) + '\')">' + esc(S.postuler) + '</button></div>';
      }).join('') : '<div class="bloc"><p style="margin:0">' + esc(S.aucun) + '</p></div>';
      g('c_poste').innerHTML = '<option value="">' + esc(S.spont) + '</option>' + POSTES.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(tr(p.titre)) + '</option>'; }).join('');
      var m = location.hash.match(/poste=([\w-]+)/); if (m) choisir(m[1]);
      if (POSTES.length) {   // offres d'emploi lisibles par Google (sans ville : le lieu reste interne)
        var ld = document.createElement('script'); ld.type = 'application/ld+json';
        ld.textContent = JSON.stringify(POSTES.map(function (p) { return { '@context': 'https://schema.org', '@type': 'JobPosting', title: tr(p.titre), description: tr(p.description) || tr(p.titre), datePosted: new Date().toISOString().slice(0, 10),
          employmentType: 'FULL_TIME', hiringOrganization: { '@type': 'Organization', name: 'Red Rebel Distribution', sameAs: 'https://redrebel.us/', logo: 'https://redrebel.us/icon.png' },
          jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'HT' } }, directApply: true }; }));
        document.head.appendChild(ld);
      }
    }).catch(function () { g('postes').innerHTML = '<div class="bloc"><p style="margin:0">' + esc(S.aucun) + '</p></div>'; });
    function envoyer(ev) {
      ev.preventDefault();
      var rep = g('c_rep'), b = g('c_btn'), f = g('c_cv').files && g('c_cv').files[0];
      var v = { poste_id: g('c_poste').value, genre: g('c_genre').value, nom: g('c_nom').value.trim(), telephone: g('c_tel').value.trim(), email: g('c_mail').value.trim(), zone: g('c_zone').value.trim(),
        experience: g('c_exp').value.trim(), permis: g('c_permis').value, disponible: g('c_dispo').value, message: g('c_msg').value.trim(), accord: g('c_ok').checked, site: g('c_site').value, langue: L };
      var manque = [['c_nom', v.nom.length < 2], ['c_tel', v.telephone.replace(/[^0-9]/g, '').length < 8], ['c_zone', v.zone.length < 2], ['c_mail', !!v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)]];
      manque.forEach(function (m) { g(m[0]).classList.toggle('bad', m[1]); });
      var err = manque.filter(function (m) { return m[1]; });
      if (err.length) { rep.className = 'fmMsg err'; rep.textContent = err[0][0] === 'c_mail' && err.length === 1 ? S.mailko : err[0][0] === 'c_tel' && err.length === 1 && v.telephone ? S.telko : S.manque; g(err[0][0]).focus(); return; }
      if (!v.accord) { rep.className = 'fmMsg err'; rep.textContent = S.accordko; return; }
      if (f && (f.size > 4 * 1024 * 1024 || ['application/pdf', 'image/jpeg', 'image/png'].indexOf(f.type) < 0)) { rep.className = 'fmMsg err'; rep.textContent = S.fichierko; return; }
      b.disabled = true; b.textContent = S.envoi; rep.className = 'fmMsg'; rep.textContent = '';
      var go = function (data) {
        v.cv = data || '';
        fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'candidature', payload: v }) }).then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.ok) { g('fmCand').reset(); rep.className = 'fmMsg ok'; rep.textContent = S.ok; return; }
          var c = d && d.erreur; rep.className = 'fmMsg err'; rep.textContent = c === 'trop' ? S.trop : c === 'fichier' ? S.fichierko : c === 'accord' ? S.accordko : c === 'email' ? S.mailko : c === 'telephone' ? S.telko : S.manque;
        }).catch(function () { rep.className = 'fmMsg err'; rep.textContent = S.reseau; }).then(function () { b.disabled = false; b.textContent = S.envoyer; });
      };
      if (!f) return go('');
      var rd = new FileReader(); rd.onload = function () { go(rd.result); }; rd.readAsDataURL(f);
    }
    function metier(gn) { g('c_poste').value = ''; g('c_genre').value = gn; g('form').scrollIntoView({ behavior: 'smooth' }); }
    window.envoyer = envoyer; window.choisir = choisir; window.majGenre = majGenre; window.metier = metier;
  }.toString().replace(/^function \(\) \{|\}$/g, '');
  ecrire(s.url.slice(1) + 'index.html', page({ l: l, url: s.url, urls: EU, titre: s.titre, desc: s.desc, kick: s.kick, h1: s.h1, lead: s.lead, corps: corps, script: script, jsonld: [ORG] }));
});

/* ---------- Test de recrutement en ligne (lien personnel envoyé par la direction ; pas dans le plan du site) ----------
 * Aucune question ici : la page reçoit les questions du serveur, une à la fois, avec le lien du candidat. */
ecrire('test/index.html', fs.readFileSync(path.join(__dirname, 'test.html'), 'utf8').replace('__API__', API));

/* ---------- Plan du site et robots ---------- */
var urls = [['/', ACC], ['/ht/', ACC], ['/en/', ACC], ['/securite/', SU], ['/en/safety/', SU], ['/emplois/', EU], ['/en/jobs/', EU], ['/app/', null]];
ecrire('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls.map(function (u) {
  return '  <url><loc>' + SITE + u[0] + '</loc><lastmod>' + AUJ + '</lastmod>' + (u[1] ? Object.keys(u[1]).map(function (l) { return '<xhtml:link rel="alternate" hreflang="' + l + '" href="' + SITE + u[1][l] + '"/>'; }).join('') : '') + '</url>';
}).join('\n') + '\n</urlset>\n');
ecrire('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /src-site/\nDisallow: /test/\n\nSitemap: ' + SITE + '/sitemap.xml\n');
