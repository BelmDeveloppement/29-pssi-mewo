/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. Jeu 29 : remise finale (PSSI complète et charte), écrans JOUEUR et TDC.
   Le dépôt différé (transport/depot.js) et les règles d'échéance (moteur/remises.js) sont dans le moteur commun (règle 41). */
(function () {
  'use strict';
  const L = AC.LIVRABLES, EX = window.JeuxLiveExport, SIG = AC.SIG, APER = AC.APERCU, ENV = AC.ENVELOPPE, SE = AC.SEANCE, D = AC.DEPOT, R = AC.REMISES;
  const el = id => document.getElementById(id), dire = (id, t) => { el(id).textContent = t; };
  const JEU = '29', sid = 'PSS29RF';
  const ECHEANCE = Date.parse('2027-02-03T23:59:59+01:00'), ECHEANCE_TXT = 'mercredi 3 février 2027 à 23 h 59 (heure de Paris)';
  const NOTATION = true;                                                   // grille validée par l'auteur le 25/12/2026
  const DOCS = [
    { id: 'PSSI', titre: 'PSSI complète', consigne: 'Votre document « Ma PSSI », version 1.0, avec ses annexes A et B. Fichier Word (.docx).',
      grille: ['Périmètre précis, rôles et données de santé de Novaria ; chaque règle répond à un risque R1 à R6.', 'Quatorze règles attendues (accès, mises à jour, prestataires, sauvegarde, incidents, continuité), vérifiables, avec propriétaire et contrôle ; quatre niveaux de classification ; table de correspondance avec ses écarts.', 'Version 1.0 datée, audits internes et revue prévus, dérogations encadrées, textes cités, ensemble cohérent.'] },
    { id: 'Charte', titre: 'Charte d\'utilisation', consigne: 'La charte destinée aux personnels, à partir du modèle fourni. Fichier Word (.docx).', modele: 'modeles/29-modele-charte-utilisation.docx',
      grille: ['Elle s\'adresse aux personnels et couvre les sept parties du modèle.', 'Consignes concrètes et cohérentes avec les règles de la PSSI.', 'Phrases courtes ; personne à prévenir et délai indiqués ; contrôles et sanctions mentionnés.'] },
  ];
  const DOC = new Map(DOCS.map(d => [d.id, d]));

  // Tour : elle ne s'ouvre qu'avec le code secret du lien (règles 35 et 42), aussitôt retiré de l'adresse affichée.
  const h = AC.hash(), APERCU = APER.estApercu(location.hash);
  let codeTour = APERCU ? '' : (h.c || '');
  if (codeTour) { sessionStorage.setItem('c29', codeTour); history.replaceState(null, '', location.pathname + '#sid=' + sid + '&role=tdc'); }
  else if (h.role === 'tdc' && !APERCU) codeTour = sessionStorage.getItem('c29') || '';
  const TDC = !APERCU && (h.role === 'tdc' || !!codeTour);
  const PUB = ENV.clesPubliques(AC.CLES.pub);
  const relay = new AC.Relay(undefined, sid), base = relay.wsBase;
  const T_ENTETES = D.sujetEntetes(sid), T_ACCUSES = 'ac' + sid + 'faccusesk', T_SIGNAUX = 'ac' + sid + 'fsignaux';   // « k » : un accusé gardé par fichier
  const z = n => String(n).padStart(2, '0');
  const dateHeure = ts => { const d = new Date(ts); return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()} à ${z(d.getHours())} h ${z(d.getMinutes())}`; };
  const jourISO = () => { const d = new Date(); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const creer = (balise, texte, classe) => { const e = document.createElement(balise); if (texte) e.textContent = texte; if (classe) e.className = classe; return e; };
  const bouton = (t, f, second) => { const b = creer('button', t, 'action' + (second ? ' second' : '')); b.onclick = f; return b; };
  const cellules = (tr, t) => { t.forEach(v => { const td = document.createElement('td'); td.append(v); tr.append(td); }); return tr; };
  const estWord = o => o.length > 4 && o[0] === 0x50 && o[1] === 0x4B;
  const enMo = n => (n / 1048576).toFixed(1).replace('.', ',') + ' Mo';

  // =====================================================================================
  //                                       ÉTUDIANT
  // =====================================================================================
  // Gardé dans le navigateur : l'étudiant peut fermer la page et revenir plus tard lire « ✓ reçu ».
  const CLE_J = 'remise29', CLE_SIG = 'signalements29-' + sid, neuf = () => ({ pid: AC.rid(14), nom: '', prenom: '', docs: {} });
  let moi = neuf(), envoiEnCours = 0;
  if (!TDC && !APERCU) { try { moi = Object.assign(moi, JSON.parse(localStorage.getItem(CLE_J) || '{}')); } catch (e) { /* identité à ressaisir */ } }
  const garder = () => { if (!APERCU) try { localStorage.setItem(CLE_J, JSON.stringify(moi)); } catch (e) { /* navigation privée */ } };

  function etatDoc(id) {
    const d = moi.docs[id]; if (!d) return '– Aucun fichier envoyé.';
    if (d.e === 'recu') return `✓ Reçu par votre enseignant. Déposé le ${dateHeure(d.ts)} : ${d.nom}`;
    if (d.e === 'refus') return `✗ Refusé : ${d.raison}.`;
    return `● Déposé le ${dateHeure(d.ts)}, en attente : ${d.nom}. Rien à refaire. Revenez sur cette page, dans ce navigateur, pour vérifier la réception.`;
  }
  function afficher() {
    const dedans = !!(moi.nom && moi.prenom) || APERCU, tard = Date.now() > ECHEANCE;
    el('accueil').hidden = dedans; el('remise').hidden = !dedans;
    dire('echeance', tard ? `▲ L'échéance est passée : ${ECHEANCE_TXT}. Une première remise reste possible, marquée « en retard ». Une version déjà reçue ne peut plus être remplacée.` : `À remettre au plus tard le ${ECHEANCE_TXT}.`);
    if (!dedans) return;
    dire('qui', APERCU ? 'Prénom Nom' : `${moi.prenom} ${moi.nom}`);
    for (const d of DOCS) { dire('etat-' + d.id, etatDoc(d.id)); if (!envoiEnCours) el('fichier-' + d.id).disabled = APERCU || (tard && !!moi.docs[d.id] && moi.docs[d.id].e !== 'refus'); }
  }
  function dessinerDocuments() {
    el('documents').replaceChildren(...DOCS.map((d, i) => {
      const s = creer('section', '', 'carte'), lab = creer('label', 'Choisir le fichier Word (.docx, 5 Mo au plus)'), f = creer('input'), nom = creer('p'), b = bouton('Envoyer', () => envoyer(d)), av = creer('p', '', 'statut'), et = creer('p', '', 'statut');
      f.type = 'file'; f.accept = '.docx'; f.id = 'fichier-' + d.id; lab.htmlFor = f.id; b.id = 'envoyer-' + d.id; b.disabled = true; av.id = 'avance-' + d.id; et.id = 'etat-' + d.id; et.setAttribute('role', 'status'); av.setAttribute('role', 'status');
      f.onchange = () => { const x = f.files[0]; av.textContent = ''; nom.textContent = x ? 'Nom envoyé : ' + nomFinal(d.id, x.name, Date.now()) : ''; b.disabled = !x || !!envoiEnCours; b.textContent = moi.docs[d.id] && moi.docs[d.id].e !== 'refus' ? 'Remplacer ma version' : 'Envoyer'; };
      s.append(creer('h2', `${i + 1}. ${d.titre}`), creer('p', d.consigne));
      if (d.modele) { const a = creer('a', 'Télécharger le modèle Word', 'action second'); a.href = d.modele; a.setAttribute('download', ''); const p = creer('p'); p.append(a); s.append(p); }
      const p = creer('p'); p.append(b); s.append(et, lab, f, nom, p, av); return s;
    }));
  }
  const nomFinal = (id, original, ts) => L.nomFichierEnvoi({ nom: moi.nom, prenom: moi.prenom, jeu: JEU, livrable: id, date: ts, nomOriginal: original });
  async function envoyer(d) {
    const f = el('fichier-' + d.id).files[0], dit = t => dire('avance-' + d.id, t); if (APERCU || !f || envoiEnCours) return;
    if (!/\.docx$/i.test(f.name)) return dit('✗ Choisissez un fichier Word (.docx).');
    if (f.size > D.MAX_OCTETS) return dit(`✗ Fichier trop lourd : ${enMo(f.size)}, pour 5 Mo au plus. Dans Word, compressez les images, puis recommencez.`);
    envoiEnCours = 1; DOCS.forEach(x => { el('envoyer-' + x.id).disabled = true; el('fichier-' + x.id).disabled = true; });
    try {
      const o = new Uint8Array(await f.arrayBuffer());
      if (!estWord(o)) { dit('✗ Ce fichier n\'est pas un document Word valide. Ouvrez-le dans Word, enregistrez-le en .docx, puis recommencez.'); return; }
      dit('● Envoi en cours. Ne fermez pas cette page.');
      const c = await ENV.chiffrer(o), fid = AC.rid(14), n = D.decouper(c.ct).length;
      const entete = await ENV.sceller(await PUB, { sid, pid: moi.pid, nom: moi.nom, prenom: moi.prenom, id: d.id, fid, n, cle: c.cle, iv: c.iv, original: f.name.slice(-80) });
      await D.deposer({ base, sid, fid, ct: c.ct, entete, progres: (a, t) => dit(`● Envoi en cours : ${Math.round(100 * a / t)} %. Ne fermez pas cette page.`) });
      moi.docs[d.id] = { fid, ts: Date.now(), nom: nomFinal(d.id, f.name, Date.now()), e: 'depose' }; garder();
      el('fichier-' + d.id).value = ''; el('fichier-' + d.id).onchange(); dit('✓ Dépôt réussi.');
    } catch (e) { dit('✗ Envoi interrompu : rien n\'a été remis. Vérifiez votre connexion et réessayez. Si cela échoue encore, voyez « Secours » en bas de page.'); }
    finally { envoiEnCours = 0; DOCS.forEach(x => { el('envoyer-' + x.id).disabled = !el('fichier-' + x.id).files.length; el('fichier-' + x.id).disabled = false; }); afficher(); }
  }
  window.addEventListener('beforeunload', e => { if (envoiEnCours) { e.preventDefault(); e.returnValue = ''; } });
  // Accusés de la tour : signés, donc impossibles à imiter. « raz » : remise à zéro décidée par l'enseignant.
  async function accuse(o) {
    const m = o && o.v && await ENV.verifier(await PUB, o.v); if (!m || m.sid !== sid) return;
    if (m.k === 'raz') { for (const id of Object.keys(moi.docs)) if (moi.docs[id].ts < m.ts) delete moi.docs[id]; }
    else for (const d of Object.values(moi.docs)) if (d.fid === m.fid) Object.assign(d, m.ok ? { e: 'recu' } : { e: 'refus', raison: m.raison });
    garder(); afficher();
  }
  const viderFile = () => SIG.envoyerFile(localStorage, CLE_SIG, async rec => { try { await D.publier({ base, sid, messages: [[T_SIGNAUX, await ENV.sceller(await PUB, { sid, rec })]] }); return true; } catch (e) { return false; } });
  function demarrerJoueur() {
    el('vue-joueur').hidden = false; dessinerDocuments(); SIG.TYPES_JOUEUR.forEach(t => el('signal-type').add(new Option(t, t)));
    if (APERCU) { document.body.classList.add('apercu'); el('bandeau-apercu').hidden = false; dire('bandeau-apercu', '■ ' + APER.BANDEAU); document.title = APER.TITRE_ONGLET; ['btn-signaler', 'signal-texte', 'btn-sortir'].forEach(i => { el(i).disabled = true; }); }
    el('btn-entrer').onclick = () => {
      const n = el('nom').value.trim(), p = el('prenom').value.trim();
      if (!L.enteteComplete({ nom: n, prenom: p })) return dire('statut-accueil', '✗ Il manque le nom ou le prénom.');
      moi.nom = n; moi.prenom = p; garder(); dire('statut-accueil', ''); afficher();
    };
    el('btn-sortir').onclick = () => {
      if (envoiEnCours || !window.confirm('Changer d\'étudiant ? Ce navigateur oubliera le suivi de vos envois. Les fichiers déjà déposés restent remis.')) return;
      moi = neuf(); try { localStorage.removeItem(CLE_J); } catch (e) { /* rien à effacer */ } el('nom').value = el('prenom').value = ''; dessinerDocuments(); afficher();
    };
    el('btn-resync-joueur').onclick = () => { if (!envoiEnCours) location.reload(); };
    el('btn-signaler').onclick = async () => {
      const txt = el('signal-texte').value.trim(); if (APERCU) return;
      if (!txt) return dire('statut-signal', '✗ Décrivez le problème avant d\'envoyer.');
      const rec = Object.assign(SIG.signalementJoueur({ id: AC.rid(16), pid: '', qid: '', page: 0, type: el('signal-type').value, txt, ts: Date.now() }), { n: `${moi.nom} ${moi.prenom}` });
      SIG.ecrireFile(localStorage, CLE_SIG, SIG.lireFile(localStorage, CLE_SIG).concat([rec])); el('signal-texte').value = '';
      dire('statut-signal', (await viderFile()).length ? '● Signalement gardé sur ce PC : il partira au retour de la connexion.' : '✓ Signalement transmis à l\'enseignant (à approuver).');
    };
    if (!APERCU) { setInterval(viderFile, 60000); if (SIG.lireFile(localStorage, CLE_SIG).length) viderFile(); }
    relay.sub(T_ACCUSES, 0, accuse, voyant); afficher();
  }

  // =====================================================================================
  //                                         TDC
  // =====================================================================================
  let db = null, PRIVE = null, raz = 0, exporte = true, attente = new Map(), signalements = [];
  const S = SE.creer([]), recus = new Map(), refuses = new Set(), notes = new Map();
  const ouvrirBase = () => new Promise((ok, ko) => { const r = indexedDB.open('remise-29', 1); r.onupgradeneeded = () => r.result.createObjectStore('enregistrements', { keyPath: 'cle' }); r.onsuccess = () => { db = r.result; ok(); }; r.onerror = () => ko(r.error); });
  const ecrire = f => new Promise((ok, ko) => { const tx = db.transaction('enregistrements', 'readwrite'); f(tx.objectStore('enregistrements')); tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error); });
  const enregistrer = rec => ecrire(s => s.put(rec));
  const lireTout = base_ => new Promise((ok, ko) => { const r = base_.transaction('enregistrements').objectStore('enregistrements').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  // Étudiants inscrits pendant les trois journées, si elles ont été suivies dans ce navigateur : ils sont attendus, même sans dépôt.
  const inscritsDuJour = s => new Promise(ok => {
    const r = indexedDB.open('livrables-29-' + s, 1);
    r.onupgradeneeded = () => r.transaction.abort();                        // base absente : ne pas la créer
    r.onerror = e => { e.preventDefault(); ok([]); };
    r.onsuccess = () => lireTout(r.result).then(l => { r.result.close(); ok(l.filter(x => x.type === 'j')); }, () => ok([]));
  });
  const inscrire = j => SE.inscrire(S, { pid: j.pid, nom: j.nom, prenom: j.prenom, pseudo: j.pid });
  const versions = (pid, id) => [...recus.values()].filter(x => SE.canon(S, x.pid) === pid && x.id === id).sort((a, b) => a.ts - b.ts);
  async function accuser(messages) {                                       // o : [clé, contenu] ; signé, gardé par le relais pour l'étudiant absent
    const l = []; for (const [k, m] of messages) l.push([T_ACCUSES, { k, v: await ENV.signer(PRIVE, Object.assign({ sid }, m)) }]);
    await D.publier({ base, sid, messages: l });
  }

  let file = Promise.resolve();
  const enteteRecu = (e, meta) => { const ts = meta && meta.time ? meta.time * 1000 : 0; if (ts && ts > raz) file = file.then(() => traiter(e, ts)).catch(x => console.warn(x)); };
  async function traiter(e, ts) {
    const o = await ENV.desceller(PRIVE, e); if (!o || o.sid !== sid || ts <= raz || !DOC.has(o.id) || !L.enteteComplete(o) || !/^[a-z0-9]{8,20}$/.test(o.fid || '') || recus.has(o.fid) || refuses.has(o.fid)) return;
    const j = inscrire(o); if (!j) return;
    const refus = async raison => { await accuser([[o.fid, { k: 'ack', fid: o.fid, ok: false, raison }]]); refuses.add(o.fid); await enregistrer({ cle: 'ref|' + o.fid, type: 'ref', fid: o.fid }); };
    const v = R.accepter(versions(j.pid, o.id), { fid: o.fid, ts }, ECHEANCE); if (!v.ok) return refus(v.raison);
    attente.set(o.fid, { e, ts }); dire('rec-etat', `● Réception : ${DOC.get(o.id).titre}, ${j.prenom} ${j.nom}…`);
    let ct = null; try { ct = await D.lire({ base, sid, fid: o.fid, n: o.n }); } catch (x) { /* relais coupé : nouvel essai avec « Resynchroniser » */ }
    if (!ct) { majTour(); return; }
    let octets; try { octets = await ENV.dechiffrerOctets({ cle: o.cle, iv: o.iv, ct }); } catch (x) { attente.delete(o.fid); return refus('fichier illisible, renvoyez-le'); }
    if (!estWord(octets)) { attente.delete(o.fid); return refus('ce n\'est pas un document Word valide'); }
    const nomFichier = L.nomFichierEnvoi({ nom: j.nom, prenom: j.prenom, jeu: JEU, livrable: o.id, date: ts, nomOriginal: 'x.docx' });   // recalculé par la tour
    const rec = { cle: 'fic|' + o.fid, type: 'fic', fid: o.fid, n: o.n, pid: o.pid, id: o.id, nom: j.nom, prenom: j.prenom, nomFichier, ts, octets };
    await enregistrer(rec); recus.set(o.fid, rec); attente.delete(o.fid); exporte = false;      // écrit sur le disque AVANT d'être confirmé
    majTour(); dire('rec-etat', '✓ Dernier fichier reçu : ' + nomFichier);
    await accuser([[o.fid, { k: 'ack', fid: o.fid, ok: true }]]).catch(() => dire('rec-etat', '▲ Fichier reçu, mais l\'accusé n\'est pas parti. Cliquez sur « Resynchroniser ».'));
  }

  const lignes = () => [...S.joueurs.values()].sort((a, b) => (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr')).flatMap(j => DOCS.map(d => {
    const v = versions(j.pid, d.id), c = R.courante(v), n = notes.get(j.pid + '|' + d.id);
    const vaut = n && c && n.fid === c.fid;                                 // une note ne vaut que pour la version lue
    return { j, d, v, c, etat: R.etat(v, ECHEANCE), note: vaut ? L.noteLivrable(n.c) : null, aRevoir: !!n && !vaut, criteres: vaut ? n.c : ['', '', ''] };
  }));
  const libNote = x => x.note !== null ? x.note.toFixed(1).replace('.', ',') + ' / 20' : x.aRevoir ? '▲ nouvelle version, à renoter' : x.c ? '● non noté' : '';
  let majGrille = () => {};
  function majTour() {
    const l = lignes();
    dire('rec-bilan', l.length ? DOCS.map(d => { const x = l.filter(y => y.d === d), n = x.filter(y => y.c).length; return `${d.titre} : ${n} / ${x.length} reçue${n > 1 ? 's' : ''}`; }).join(' · ') : 'Aucun étudiant connu pour le moment.');
    if (attente.size) dire('rec-etat', `▲ ${attente.size} fichier${attente.size > 1 ? 's' : ''} annoncé${attente.size > 1 ? 's' : ''} mais pas encore récupéré${attente.size > 1 ? 's' : ''} : cliquez sur « Resynchroniser ».`);
    el('corps-suivi').replaceChildren(...l.map(x => cellules(document.createElement('tr'), [x.j.nom, x.j.prenom, x.d.titre, x.etat, x.c ? dateHeure(x.c.ts) : '', x.v.length ? String(x.v.length) : '', x.c ? x.c.nomFichier : ''].concat(NOTATION ? [libNote(x)] : []))));
    const s = el('notation-joueur'), v = s.value; s.replaceChildren(...[...S.joueurs.values()].map(j => new Option(`${j.nom} ${j.prenom}`, j.pid))); if (v) s.value = v; if (s.value !== v) majGrille();
  }
  const telecharger = (donnees, type, nom) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([donnees], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  const feuille = (nom, rows, widths, dec) => EX.xlsxBuild([{ name: nom, rows: rows.concat([[], [EX.COPIE]]), widths, dec, filter: true, last: rows.length }]);
  el('btn-exporter').onclick = () => {
    const l = lignes(); if (!l.length) return dire('rec-etat', 'Rien à exporter pour le moment.');
    const tete = ['Nom', 'Prénom', 'Document', 'Réception', 'Date', 'Versions', 'Nom du fichier'], fichiers = [];
    const rows = [NOTATION ? tete.concat(['Pertinence', 'Méthode', 'Qualité', 'Note /20']) : tete].concat(l.map(x => [x.j.nom, x.j.prenom, x.d.titre, x.etat, x.c ? dateHeure(x.c.ts) : '', x.v.length, x.c ? x.c.nomFichier : ''].concat(NOTATION ? [...x.criteres, x.note === null ? libNote(x) : x.note] : [])));
    fichiers.push({ name: '29_Remise_finale.xlsx', data: feuille('Remise finale', rows, [20, 18, 24, 20, 22, 10, 52, 12, 12, 12, 14], [10]) });
    if (signalements.length) fichiers.push({ name: '29_Signalements.xlsx', data: feuille('Signalements', [['Date', 'Auteur', 'Type', 'Problème', 'Statut']].concat(signalements.map(r => [new Date(r.ts).toLocaleString('fr-FR'), r.n, r.type, r.txt, r.st])), [18, 30, 30, 70, 16]) });
    for (const x of l) x.v.forEach((f, i) => fichiers.push({ name: f === x.c ? `${x.d.id}/${f.nomFichier}` : `Versions_precedentes/${f.nomFichier.replace(/\.docx$/, '')}_v${i + 1}.docx`, data: f.octets }));
    telecharger(EX.zipStore(fichiers), 'application/zip', `29-remise-finale-${jourISO()}.zip`); exporte = true; dire('rec-etat', '✓ Export téléchargé. Rangez-le dans « resultats ».');
  };
  // Resynchroniser : relit tous les en-têtes, récupère les fichiers en attente et renvoie les accusés.
  el('btn-resync').onclick = async () => {
    dire('rec-etat', '● Resynchronisation…'); const a = [...attente.values()]; attente.clear();
    for (const x of a) file = file.then(() => traiter(x.e, x.ts)).catch(y => console.warn(y));
    await file;
    try { await accuser([...recus.keys()].map(f => [f, { k: 'ack', fid: f, ok: true }])); if (!attente.size) dire('rec-etat', '✓ Tout est à jour.'); } catch (e) { dire('rec-etat', '✗ Relais injoignable. Vérifiez la connexion.'); }
  };
  el('btn-apercu').onclick = () => { const d = el('cadre-apercu'); el('iframe-apercu').src = d.hidden ? location.pathname + APER.urlApercu('#sid=' + sid) : 'about:blank'; d.hidden = !d.hidden; };

  // ---- notation ----
  function preparerNotation() {
    document.querySelectorAll('.col-note').forEach(x => { x.hidden = !NOTATION; }); el('carte-notation').hidden = !NOTATION; if (!NOTATION) return;
    DOCS.forEach(d => el('notation-doc').add(new Option(d.titre, d.id)));
    const maj = () => { const g = DOC.get(el('notation-doc').value).grille, n = (notes.get(el('notation-joueur').value + '|' + el('notation-doc').value) || { c: [0, 0, 0] }).c; dire('statut-note', ''); [1, 2, 3].forEach(i => { dire('g' + i, g[i - 1]); el('c' + i).value = n[i - 1]; }); };
    majGrille = maj; el('notation-doc').onchange = el('notation-joueur').onchange = maj; maj();
    el('btn-noter').onclick = async () => { const p = el('notation-joueur').value, id = el('notation-doc').value, doc = R.courante(versions(p, id));
      if (!doc) return dire('statut-note', '✗ Aucun document reçu : rien à noter.');
      const k = p + '|' + id, n = { c: [1, 2, 3].map(i => +el('c' + i).value), fid: doc.fid }; notes.set(k, n); exporte = false; await enregistrer(Object.assign({ cle: 'note|' + k, type: 'note', k }, n)); majTour();
      dire('statut-note', `✓ Note enregistrée : ${L.noteLivrable(n.c).toFixed(1).replace('.', ',')} / 20.`); };
  }

  // ---- signalements (règle 11) ----
  async function ajouterSignal(rec) { const n = signalements.length; signalements = SIG.ajouterSignalement(signalements, rec); if (signalements.length !== n) { exporte = false; await enregistrer({ cle: 'sig', type: 'sig', liste: signalements }); majSignalements(); } }
  const signalRecu = (e, meta) => { file = file.then(async () => { const o = await ENV.desceller(PRIVE, e); if (o && o.sid === sid && o.rec && o.rec.ts > raz) await ajouterSignal(o.rec); }).catch(x => console.warn(x)); };
  function majSignalements() {
    const n = SIG.aApprouver(signalements); dire('nb-signal', n ? `(${n} à approuver)` : '');
    el('corps-signalements').replaceChildren(...signalements.map(r => {
      const a = document.createElement('span'); if (r.st === 'à approuver') for (const [t, st] of [['✓ Approuver', 'approuvé'], ['✗ Rejeter', 'rejeté']]) a.append(bouton(t, async () => { signalements = SIG.changerStatut(signalements, r.id, st); await enregistrer({ cle: 'sig', type: 'sig', liste: signalements }); majSignalements(); }, true));
      return cellules(document.createElement('tr'), [new Date(r.ts).toLocaleString('fr-FR'), r.n, r.type, r.txt, r.st, a]);
    }));
  }
  el('btn-signal-prof').onclick = () => { const txt = el('signal-prof').value.trim(); if (!txt || !db) return; ajouterSignal(Object.assign(SIG.signalementJoueur({ id: AC.rid(16), n: 'Enseignant', qid: '', page: 0, type: 'Signalé par l’enseignant', txt, ts: Date.now() }), { from: 'enseignant' })); el('signal-prof').value = ''; };
  el('btn-backlog').onclick = () => telecharger('\ufeff' + SIG.lignesCsv(signalements, x => x), 'text/csv', `29-signalements-remise-${jourISO()}.csv`);

  // ---- Nouvelle partie (règle 23) : ce navigateur, les écrans des étudiants et le relais ----
  el('btn-reset').onclick = async () => {
    if (!exporte && !window.confirm('La remise n\'a pas été exportée : fichiers et notes seront effacés. Continuer quand même ?')) return;
    if (!window.confirm('Nouvelle partie : tous les documents remis sont effacés. Confirmer ?')) return;
    dire('statut-tdc', '● Effacement…');
    try { await accuser([['raz', { k: 'raz', ts: Date.now() }]]); } catch (e) { return dire('statut-tdc', '✗ Relais injoignable : rien n\'a été effacé. Réessayez.'); }
    raz = Date.now(); const f = [...recus.values()].map(x => ({ fid: x.fid, n: x.n }));
    await ecrire(s => { s.clear(); s.put({ cle: 'raz', type: 'raz', ts: raz }); });
    for (const m of [S.joueurs, S.alias, recus, refuses, notes, attente]) m.clear(); signalements = []; exporte = true; majTour(); majSignalements(); dire('rec-etat', '');
    try { await D.effacer({ base, sid, fichiers: f }); dire('statut-tdc', '✓ Nouvelle partie : tout est effacé.'); } catch (e) { dire('statut-tdc', '▲ Effacé ici. Des fichiers chiffrés restent sur le relais, jusqu\'à 90 jours sans activité.'); }
  };

  async function demarrerTour() {
    el('vue-tdc').hidden = false; document.title = 'TDC · Remise finale · Jeu 29 PSSI'; dire('bandeau-q', 'Remise finale · code ' + sid);
    try { if (!codeTour) throw 0; PRIVE = await ENV.clesPrivees(codeTour, AC.CLES.ENC, AC.CHIFFREMENT.dechiffrer); }
    catch (e) { sessionStorage.removeItem('c29'); PRIVE = null; return; }     // code absent ou faux : la tour reste fermée
    el('tour-fermee').hidden = true; el('tour-ouverte').hidden = false;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    await ouvrirBase(); const r = await lireTout(db), de = t => r.filter(x => x.type === t);
    for (const x of de('raz')) raz = x.ts;
    for (const s of ['PSS29J1', 'PSS29J2', 'PSS29J3']) (await inscritsDuJour(s)).forEach(inscrire);
    for (const x of de('fic')) { inscrire(x); recus.set(x.fid, x); }
    for (const x of de('ref')) refuses.add(x.fid);
    for (const x of de('note')) notes.set(x.k, { c: x.c, fid: x.fid });
    for (const x of de('sig')) signalements = x.liste;
    exporte = !recus.size; preparerNotation(); majTour(); majSignalements();
    // Remise à zéro faite depuis un autre navigateur : lue sur le relais avant de reprendre les fichiers.
    relay.sub(T_ACCUSES, 0, async o => { const m = o && o.k === 'raz' && await ENV.verifier(await PUB, o.v); if (m && m.sid === sid && m.ts > raz) raz = m.ts; }, voyant);
    await AC.sleep(1500);
    relay.sub(T_ENTETES, 0, enteteRecu, voyant); relay.sub(T_SIGNAUX, 0, signalRecu, voyant);
  }

  let liaison = 'retry';
  function voyant(e) {
    if (e) liaison = e; const l = relay.wsUp() ? 'WebSocket' : liaison === 'ok' ? 'ntfy' : '';
    dire('voyant', (TDC ? 'Relais : ' : 'Synchro : ') + AC.VOYANT.libelleVoyant(AC.VOYANT.etatVoyant(l)) + (TDC && l === 'WebSocket' ? ' (WebSocket)' : ''));
  }
  setInterval(voyant, 5000);
  if (TDC) demarrerTour(); else demarrerJoueur();
})();
