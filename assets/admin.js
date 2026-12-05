/* Ophir Club — administration du site (réservée aux adresses autorisées ; chaque action est vérifiée par la base). */
document.addEventListener('ophir:ready', async () => {
  const L = window.ophirListings, esc = L.esc;
  const $ = (id) => document.getElementById(id);
  const loading = $('adm-loading');

  if (!window.ophirDb) { loading.textContent = 'La base de données n’est pas configurée.'; return; }
  const { data: sess } = await ophirDb.auth.getSession();
  if (!sess.session) { location.href = '/connexion?next=' + encodeURIComponent('/admin' + location.hash); return; }
  const me = sess.session.user;
  const { data: acc } = await ophirDb.rpc('my_account');
  loading.hidden = true;
  if (!acc || !acc.admin) { $('adm-denied').hidden = false; return; }
  $('adm-app').hidden = false;
  $('adm-who').textContent = me.email;
  $('adm-account').href = acc.seller ? '/pro' : '/compte';
  $('adm-account').textContent = acc.seller ? 'Mon espace pro' : 'Mon compte';
  $('adm-logout').addEventListener('click', async () => { await ophirDb.auth.signOut(); location.href = '/'; });

  /* ---------- Outils ---------- */
  const fcfa = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR') + ' FCFA';
  const day = (d) => (d ? ophirDate(d) : '—');
  const soon = (d) => d && new Date(d) > new Date() && new Date(d) - new Date() < 7 * 864e5;
  const active = (d) => d && new Date(d) > new Date();
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ddv = (id) => $(id).dataset.value || '';
  const flash = (text, error) => {
    const f = $('adm-flash');
    f.textContent = text; f.hidden = false; f.classList.toggle('error', !!error);
    clearTimeout(flash.t); flash.t = setTimeout(() => { f.hidden = true; }, 5000);
  };
  async function rpc(name, args) {
    const { data, error } = await ophirDb.rpc(name, args || {});
    if (error) { flash(error.message && !/^[A-Z_]+$/.test(error.message) ? error.message : 'L’action n’a pas abouti. Réessayez.', true); throw error; }
    return data;
  }
  /* Bouton à confirmer par un deuxième clic */
  const confirmed = (b, label) => {
    if (b.classList.contains('confirm')) return true;
    const old = b.textContent;
    b.classList.add('confirm'); b.textContent = label;
    setTimeout(() => { if (b.isConnected) { b.classList.remove('confirm'); b.textContent = old; } }, 4000);
    return false;
  };
  const ROLE_SHORT = { 'Acheteur': 'Acheteur', 'Agence immobilière': 'Agence', 'Concessionnaire automobile': 'Concessionnaire', 'Vendeur particulier': 'Particulier' };
  const METHOD = { carte: 'Carte', 'mobile-money': 'Mobile money', virement: 'Virement' };
  const ORDER_ST = { 'en attente': 'En attente de paiement', 'payée': 'Payée', 'annulée': 'Annulée' };
  const MSG_ST = { nouveau: 'Nouveau', 'en cours': 'En cours', 'traité': 'Traité' };
  const empty = (title, text) => `<div class="pro-empty"><p class="serif">${title}</p>${text ? `<p class="muted">${text}</p>` : ''}</div>`;
  const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  /* ---------- Onglets ---------- */
  const tabs = [...document.querySelectorAll('.pro-tabs [role=tab]')];
  const loaded = {};
  const LOADERS = { bord: loadStats, annonces: loadListings, membres: loadMembers, abonnements: loadSubs, campagnes: loadCampaigns, messages: loadMessages, newsletter: loadNewsletter, reglages: loadSettings };
  function go(name) {
    const t = $('t-' + name);
    if (!t) return;
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); $(x.getAttribute('aria-controls')).hidden = !on; });
    history.replaceState(null, '', '#' + name);
    if (!loaded[name]) { loaded[name] = true; LOADERS[name](); }
  }
  tabs.forEach((t) => t.addEventListener('click', () => go(t.id.slice(2))));
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-goto]'); if (a) { e.preventDefault(); go(a.dataset.goto); window.scrollTo({ top: 0, behavior: 'smooth' }); } });

  /* ---------- Tableau de bord ---------- */
  let stats = null;
  async function loadStats() {
    stats = await rpc('admin_stats');
    $('adm-testmode').hidden = !stats.payment_test;
    const sum = (o) => Object.values(o || {}).reduce((s, n) => s + n, 0);
    const live = (stats.listings || {}).published || 0;
    const tiles = [
      ['membres', stats.members_total, 'Membres', stats.members_week ? `+${stats.members_week} cette semaine` : 'Aucun cette semaine'],
      ['annonces', live, 'Annonces publiées', `${sum(stats.listings) - live} hors ligne`],
      ['abonnements', sum(stats.plans), 'Formules actives', stats.plans_expiring ? `${stats.plans_expiring} à renouveler sous 7 jours` : 'Aucune échéance proche'],
      ['abonnements', fcfa(stats.revenue_month), 'Revenus du mois', `${fcfa(stats.revenue_total)} au total`],
      ['abonnements', stats.orders_pending, 'Commandes en attente', 'À payer par les vendeurs'],
      ['messages', stats.messages_new, 'Nouveaux messages', 'Formulaire de contact'],
      ['campagnes', stats.campaigns_review, 'Campagnes à étudier', 'Devis à envoyer'],
      ['newsletter', stats.newsletter, 'Abonnés newsletter', 'Inscrits sur le site']
    ];
    const list = (o, labels) => {
      const rows = Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
      return rows.length ? rows.map(([k, n]) => `<li><span>${esc(labels ? labels[k] || k : k)}</span><span>${n}</span></li>`).join('') : '<li class="muted">Aucun pour l’instant</li>';
    };
    const PLAN_NAMES = Object.fromEntries(Object.entries(OPHIR_PLANS).map(([k, p]) => [k, p.name]));
    const todo = [
      stats.orders_pending ? `<li><a href="#abonnements" data-goto="abonnements" class="link-u">${stats.orders_pending} commande(s) en attente de paiement</a></li>` : '',
      stats.campaigns_review ? `<li><a href="#campagnes" data-goto="campagnes" class="link-u">${stats.campaigns_review} campagne(s) à étudier : envoyez un devis</a></li>` : '',
      stats.messages_new ? `<li><a href="#messages" data-goto="messages" class="link-u">${stats.messages_new} nouveau(x) message(s) à traiter</a></li>` : '',
      stats.plans_expiring ? `<li><a href="#abonnements" data-goto="abonnements" class="link-u">${stats.plans_expiring} formule(s) arrivent à échéance sous 7 jours</a></li>` : '',
      stats.payment_test ? '<li><a href="#reglages" data-goto="reglages" class="link-u">Désactiver le mode test des paiements avant l’ouverture</a></li>' : ''
    ].join('');
    $('tab-bord').innerHTML = `
      <div class="pro-stats adm-tiles">${tiles.map(([tab, n, label, sub]) => `
        <a href="#${tab}" data-goto="${tab}"><span class="n">${n}</span><span>${label}</span><small>${sub}</small></a>`).join('')}</div>
      <div class="adm-break">
        <div class="adm-card"><h2 class="adm-h3">À faire</h2><ul class="adm-todo">${todo || '<li class="muted">Rien à traiter pour le moment.</li>'}</ul></div>
        <div class="adm-card"><h2 class="adm-h3">Membres par type de compte</h2><ul class="adm-kv">${list(stats.members)}</ul></div>
        <div class="adm-card"><h2 class="adm-h3">Annonces publiées par catégorie</h2><ul class="adm-kv">${list(stats.listings_kind, OPHIR_KIND_LABEL)}</ul></div>
        <div class="adm-card"><h2 class="adm-h3">Formules actives</h2><ul class="adm-kv">${list(stats.plans, PLAN_NAMES)}</ul></div>
      </div>`;
  }

  /* ---------- Annonces ---------- */
  let listings = [], lShown = 40;
  const KIND_OF = { 'Immobilier': 'immobilier', 'Automobiles': 'automobiles', 'Maison de luxe': 'location-vacances', 'Location véhicule': 'location-vehicules' };
  async function loadListings() { listings = await rpc('admin_listings'); paintListings(); }
  function paintListings() {
    const q = norm($('f-l-q').value), kind = KIND_OF[ddv('f-l-kind')], st = ddv('f-l-status'), ow = ddv('f-l-owner');
    const rows = listings.filter((l) => {
      if (q && !norm([l.title, l.place, l.country, l.owner_email, l.owner_name, l.id].join(' ')).includes(q)) return false;
      if (kind && l.kind !== kind) return false;
      if (ow === 'Annonces des membres' && !l.owner_id) return false;
      if (ow === 'Annonces de démonstration' && l.owner_id) return false;
      const boosted = active(l.top_until) || active(l.featured_until) || active(l.premium_until);
      return st === 'En ligne' ? l.status === 'published' && l.live
        : st === 'Non visibles' ? l.status === 'published' && !l.live
        : st === 'En pause' ? l.status === 'paused'
        : st === 'Brouillons' ? l.status === 'draft'
        : st === 'En attente de paiement' ? l.status === 'pending'
        : st === 'Mises en avant' ? boosted : true;
    });
    $('l-count').textContent = `${rows.length} annonce${rows.length > 1 ? 's' : ''}`;
    const box = $('l-list');
    box.innerHTML = rows.length ? rows.slice(0, lShown).map((l) => {
      const pills = [
        `<span class="pill pill-${l.status}">${OPHIR_STATUS[l.status]}</span>`,
        l.status === 'published' && !l.live ? '<span class="pill pill-paused" title="Publication non payée, formule échue ou compte suspendu">Non visible</span>' : '',
        active(l.premium_until) ? `<span class="pill pill-boost">Premium · ${day(l.premium_until)}</span>` : '',
        active(l.featured_until) && !active(l.premium_until) ? `<span class="pill pill-boost">À la une · ${day(l.featured_until)}</span>` : '',
        active(l.top_until) && !active(l.premium_until) ? `<span class="pill pill-boost">En tête · ${day(l.top_until)}</span>` : ''
      ].join('');
      const seller = l.owner_id ? `<a href="#membres" class="link-u" data-member="${esc(l.owner_email)}">${esc(l.owner_name || l.owner_email)}</a>` : 'Annonce de démonstration';
      return `<article class="pro-row adm-row" data-id="${esc(l.id)}">
        <a class="pro-thumb" href="/annonce?id=${encodeURIComponent(l.id)}" target="_blank" rel="noopener">${l.image ? `<img src="${esc(L.img(l.image, 400))}" alt="" loading="lazy">` : '<span class="pro-noimg" aria-hidden="true"></span>'}</a>
        <div class="pro-row-main">
          <div class="pro-row-top">${pills}<span class="muted pro-kind">${OPHIR_KIND_LABEL[l.kind]}</span></div>
          <a class="pro-row-title" href="/annonce?id=${encodeURIComponent(l.id)}" target="_blank" rel="noopener">${esc(l.title)} · ${esc(l.place)}</a>
          <span class="pro-row-meta">${Number(l.amount).toLocaleString('fr-FR')} ${esc(l.cur)} · ${l.views} vue${l.views > 1 ? 's' : ''} · ${seller} · ${day(l.created_at)}</span>
        </div>
        <div class="pro-row-actions">
          <button type="button" class="btn-ghost sm" data-act="${l.status === 'published' ? 'pause' : 'publish'}">${l.status === 'published' ? 'Retirer du site' : 'Mettre en ligne'}</button>
          <button type="button" class="btn-ghost sm" data-act="boost" aria-expanded="false">Mettre en avant</button>
          <button type="button" class="btn-ghost sm danger" data-act="delete">Supprimer</button>
        </div>
        <div class="adm-more" hidden>
          <span class="muted">Offrir une mise en avant :</span>
          <button type="button" class="btn-ghost sm" data-boost="top:7">En tête · 7 jours</button>
          <button type="button" class="btn-ghost sm" data-boost="top:30">En tête · 30 jours</button>
          <button type="button" class="btn-ghost sm" data-boost="une:7">À la une · 7 jours</button>
          <button type="button" class="btn-ghost sm" data-boost="une:30">À la une · 30 jours</button>
          <button type="button" class="btn-ghost sm" data-boost="premium:30">Premium · 30 jours</button>
          <button type="button" class="btn-ghost sm" data-boost="stop:7">Arrêter les mises en avant</button>
        </div>
      </article>`;
    }).join('') + (rows.length > lShown ? `<button type="button" class="btn-ghost adm-moreall" data-act="more">Afficher plus (${rows.length - lShown} restantes)</button>` : '')
      : empty('Aucune annonce.', 'Modifiez la recherche ou les filtres.');
  }
  $('f-l-q').addEventListener('input', () => { lShown = 40; paintListings(); });
  ['f-l-kind', 'f-l-status', 'f-l-owner'].forEach((id) => $(id).addEventListener('dd:change', () => { lShown = 40; paintListings(); }));
  $('l-list').addEventListener('click', async (e) => {
    const m = e.target.closest('[data-member]');
    if (m) { e.preventDefault(); return openMember(m.dataset.member); }
    const b = e.target.closest('[data-act], [data-boost]');
    if (!b) return;
    if (b.dataset.act === 'more') { lShown += 40; return paintListings(); }
    const row = b.closest('[data-id]'), id = row.dataset.id;
    if (b.dataset.act === 'boost') { const more = row.querySelector('.adm-more'); more.hidden = !more.hidden; b.setAttribute('aria-expanded', !more.hidden); return; }
    if (b.dataset.act === 'delete' && !confirmed(b, 'Confirmer : supprimer définitivement')) return;
    b.disabled = true;
    try {
      if (b.dataset.boost) {
        const [product, days] = b.dataset.boost.split(':');
        await rpc('admin_boost_listing', { listing: id, product, days: Number(days) });
        flash(product === 'stop' ? 'Les mises en avant de cette annonce sont arrêtées.' : 'Mise en avant offerte.');
      } else if (b.dataset.act === 'delete') { await rpc('admin_delete_listing', { listing: id }); flash('Annonce supprimée.'); }
      else { await rpc('admin_set_listing_status', { listing: id, new_status: b.dataset.act === 'pause' ? 'paused' : 'published' }); flash(b.dataset.act === 'pause' ? 'Annonce retirée du site (en pause).' : 'Annonce remise en ligne.'); }
      await loadListings(); loaded.bord = false;
    } catch (err) { b.disabled = false; }
  });

  /* ---------- Membres ---------- */
  let members = [];
  const openIds = new Set();
  const PLAN_OPTS = ['Essentiel', 'Prestige', 'Élite'];
  const PLAN_KEY = { 'Essentiel': 'essentiel', 'Prestige': 'prestige', 'Élite': 'elite' };
  const DURATION = { '7 jours': 7, '1 mois': 30, '3 mois': 90, '1 an': 365 };
  async function loadMembers() { members = await rpc('admin_members'); paintMembers(); }
  function memberName(m) { return m.company && m.role !== 'Acheteur' ? m.company : m.full_name || m.email; }
  function paintMembers() {
    const q = norm($('f-m-q').value), role = ddv('f-m-role'), state = ddv('f-m-state');
    const rows = members.filter((m) => {
      if (q && !norm([m.full_name, m.email, m.company, m.phone, m.city, m.country].join(' ')).includes(q)) return false;
      if (role && role !== 'Tous les types' && m.role !== role) return false;
      const hasPlan = m.plan && active(m.plan_until);
      return state === 'Avec une formule' ? hasPlan : state === 'Sans formule' ? !hasPlan
        : state === 'Suspendus' ? !!m.suspended_at : state === 'Adresse non confirmée' ? !m.confirmed : true;
    });
    $('m-count').textContent = `${rows.length} membre${rows.length > 1 ? 's' : ''}`;
    const box = $('m-list');
    box.innerHTML = rows.length ? rows.map((m) => {
      const hasPlan = m.plan && active(m.plan_until);
      const pic = m.logo_url || m.avatar_url;
      const pills = [
        `<span class="pill">${ROLE_SHORT[m.role] || esc(m.role)}</span>`,
        hasPlan ? `<span class="pill ${soon(m.plan_until) ? 'pill-pending' : 'pill-published'}">${OPHIR_PLANS[m.plan].name} · jusqu’au ${day(m.plan_until)}</span>` : '',
        m.suspended_at ? '<span class="pill pill-paused">Suspendu</span>' : '',
        !m.confirmed ? '<span class="pill pill-pending">Adresse non confirmée</span>' : '',
        m.admin ? '<span class="pill pill-boost">Administrateur</span>' : '',
        m.member_of ? `<span class="pill">Équipe de ${esc(m.member_of)}</span>` : ''
      ].join('');
      const open = openIds.has(m.id);
      const seller = m.role !== 'Acheteur';
      return `<article class="pro-row adm-row adm-member" data-id="${m.id}">
        <span class="adm-avatar">${pic ? `<img src="${esc(pic)}" alt="">` : esc(initials(m.full_name || m.email))}</span>
        <div class="pro-row-main">
          <div class="pro-row-top">${pills}</div>
          <span class="pro-row-title">${esc(memberName(m))}${m.company && seller && m.full_name ? ` <span class="muted">· ${esc(m.full_name)}</span>` : ''}</span>
          <span class="pro-row-meta"><a class="link-u" href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · <a class="link-u" href="tel:${esc(m.phone)}">${esc(m.phone)}</a>` : ''}${m.city || m.country ? ` · ${esc([m.city, m.country].filter(Boolean).join(', '))}` : ''}</span>
          <span class="pro-row-meta">Inscrit le ${day(m.created_at)} · Dernière connexion : ${day(m.last_sign_in_at)}${seller ? ` · ${m.published} annonce(s) en ligne sur ${m.listings}` : ''}${m.team ? ` · ${m.team} membre(s) d’équipe` : ''}</span>
        </div>
        <div class="pro-row-actions"><button type="button" class="btn-ghost sm" data-act="manage" aria-expanded="${open}">${open ? 'Fermer' : 'Gérer'}</button></div>
        <div class="adm-manage" ${open ? '' : 'hidden'}>
          <div class="adm-manage-grid">
            <div class="field"><span>Type de compte</span><div class="dd" data-dd data-role data-label="Type de compte" data-value="${esc(m.role)}" data-options='["Acheteur","Agence immobilière","Concessionnaire automobile","Vendeur particulier"]'></div></div>
            <div class="field"><span>Formule</span><div class="dd" data-dd data-plan data-label="Formule" data-value="${hasPlan ? OPHIR_PLANS[m.plan].name : 'Prestige'}" data-options='${JSON.stringify(PLAN_OPTS)}'></div></div>
            <div class="field"><span>Durée</span><div class="dd" data-dd data-duration data-label="Durée" data-value="1 mois" data-options='${JSON.stringify(Object.keys(DURATION))}'></div></div>
            <div class="field adm-field-btn"><span aria-hidden="true">&nbsp;</span><button type="button" class="btn sm-btn" data-act="plan">${hasPlan ? 'Prolonger ou changer' : 'Offrir la formule'}</button></div>
          </div>
          <div class="adm-actions">
            ${seller ? `<button type="button" class="btn-ghost sm" data-act="listings">Voir ses annonces</button>` : ''}
            ${hasPlan ? '<button type="button" class="btn-ghost sm" data-act="noplan">Retirer la formule</button>' : ''}
            ${m.id === me.id ? '' : `<button type="button" class="btn-ghost sm ${m.suspended_at ? '' : 'danger'}" data-act="${m.suspended_at ? 'unsuspend' : 'suspend'}">${m.suspended_at ? 'Réactiver le compte' : 'Suspendre le compte'}</button>`}
          </div>
          ${m.suspended_at ? `<p class="muted adm-note">Suspendu le ${day(m.suspended_at)} : la connexion est bloquée et ses annonces ne sont plus visibles.</p>` : ''}
        </div>
      </article>`;
    }).join('') : empty('Aucun membre.', members.length ? 'Modifiez la recherche ou les filtres.' : 'Les comptes créés sur le site apparaîtront ici.');
    ophirInitDd(box);
    box.querySelectorAll('[data-role]').forEach((dd) => dd.addEventListener('dd:change', async (e) => {
      const id = dd.closest('[data-id]').dataset.id;
      try { await rpc('admin_set_role', { member: id, new_role: e.detail.value }); flash('Type de compte modifié : ' + e.detail.value + '.'); await loadMembers(); loaded.bord = false; } catch (err) {}
    }));
  }
  function openMember(email) {
    go('membres');
    $('f-m-q').value = email;
    const m = members.find((x) => x.email === email);
    if (m) openIds.add(m.id);
    if (members.length) paintMembers(); else loadMembers().then(() => { const x = members.find((y) => y.email === email); if (x) { openIds.add(x.id); paintMembers(); } });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('f-m-q').addEventListener('input', paintMembers);
  ['f-m-role', 'f-m-state'].forEach((id) => $(id).addEventListener('dd:change', paintMembers));
  $('m-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const row = b.closest('[data-id]'), id = row.dataset.id, m = members.find((x) => x.id === id);
    if (b.dataset.act === 'manage') { if (openIds.has(id)) openIds.delete(id); else openIds.add(id); return paintMembers(); }
    if (b.dataset.act === 'listings') { go('annonces'); $('f-l-q').value = m.email; return paintListings(); }
    if (b.dataset.act === 'suspend' && !confirmed(b, 'Confirmer la suspension')) return;
    if (b.dataset.act === 'noplan' && !confirmed(b, 'Confirmer : retirer la formule')) return;
    b.disabled = true;
    try {
      if (b.dataset.act === 'plan') {
        const plan = PLAN_KEY[row.querySelector('[data-plan]').dataset.value], days = DURATION[row.querySelector('[data-duration]').dataset.value];
        await rpc('admin_set_plan', { member: id, new_plan: plan, days });
        flash(`Formule ${OPHIR_PLANS[plan].name} attribuée pour ${row.querySelector('[data-duration]').dataset.value}.`);
      } else if (b.dataset.act === 'noplan') { await rpc('admin_set_plan', { member: id, new_plan: null, days: 30 }); flash('Formule retirée.'); }
      else { const s = b.dataset.act === 'suspend'; await rpc('admin_suspend', { member: id, suspend: s }); flash(s ? 'Compte suspendu.' : 'Compte réactivé.'); }
      await loadMembers(); loaded.bord = false; loaded.abonnements = false; loaded.annonces = false;
    } catch (err) { b.disabled = false; }
  });

  /* ---------- Abonnements et commandes ---------- */
  let orders = [];
  async function loadSubs() {
    const [o] = await Promise.all([rpc('admin_orders'), members.length ? null : loadMembers()]);
    orders = o; paintSubs();
  }
  function paintSubs() {
    const plans = members.filter((m) => m.plan && active(m.plan_until)).sort((a, b) => new Date(a.plan_until) - new Date(b.plan_until));
    $('s-plans').innerHTML = plans.length ? `<div class="pro-table-wrap"><table class="pro-table">
      <thead><tr><th>Membre</th><th>Formule</th><th>Prix mensuel</th><th>Jusqu’au</th><th></th></tr></thead>
      <tbody>${plans.map((m) => `<tr>
        <td><strong>${esc(memberName(m))}</strong><br><span class="muted">${esc(m.email)}</span></td>
        <td>${OPHIR_PLANS[m.plan].name}</td>
        <td>${fcfa(OPHIR_PLANS[m.plan].price)}</td>
        <td>${day(m.plan_until)} ${soon(m.plan_until) ? '<span class="pill pill-pending">Bientôt échue</span>' : ''}</td>
        <td><button type="button" class="btn-ghost sm" data-member="${esc(m.email)}">Gérer</button></td>
      </tr>`).join('')}</tbody></table></div>` : empty('Aucune formule en cours.', 'Les agences et concessionnaires abonnés apparaîtront ici. Vous pouvez aussi offrir une formule depuis l’onglet Membres.');
    const f = ddv('f-o-status');
    const rows = orders.filter((o) => f === 'En attente de paiement' ? o.status === 'en attente' : f === 'Payées' ? o.status === 'payée' : f === 'Annulées' ? o.status === 'annulée' : true);
    $('s-orders').innerHTML = rows.length ? `<div class="pro-table-wrap"><table class="pro-table">
      <thead><tr><th>Date</th><th>Membre</th><th>Offre</th><th>Durée</th><th>Montant</th><th>Paiement</th><th>Statut</th><th></th></tr></thead>
      <tbody>${rows.map((o) => `<tr data-id="${o.id}">
        <td>${day(o.created_at)}</td>
        <td><a href="#membres" class="link-u" data-member="${esc(o.owner_email || '')}">${esc(o.owner_name || o.owner_email || '—')}</a></td>
        <td>${ophirProductName(o.product)}${o.listing_title ? `<br><span class="muted">${esc(o.listing_title)}</span>` : ''}</td>
        <td>${o.days} jours</td>
        <td>${fcfa(o.amount)}</td>
        <td>${o.method ? METHOD[o.method] : '—'}${o.paid_at ? `<br><span class="muted">${day(o.paid_at)}</span>` : ''}</td>
        <td><span class="pill pill-${o.status === 'payée' ? 'published' : o.status === 'annulée' ? 'paused' : 'pending'}">${ORDER_ST[o.status]}</span></td>
        <td class="adm-cell-actions">${o.status === 'en attente' ? `<span class="adm-pay" hidden>
            <button type="button" class="btn-ghost sm" data-pay="mobile-money">Mobile money</button>
            <button type="button" class="btn-ghost sm" data-pay="virement">Virement</button>
            <button type="button" class="btn-ghost sm" data-pay="carte">Carte</button></span>
          <button type="button" class="btn-ghost sm" data-act="paid">Marquer payée</button>
          <button type="button" class="btn-ghost sm danger" data-act="cancel">Annuler</button>` : ''}</td>
      </tr>`).join('')}</tbody></table></div>`
      : empty('Aucune commande.', 'Les achats de formules, de publications et de mises en avant apparaîtront ici.');
  }
  $('f-o-status').addEventListener('dd:change', paintSubs);
  $('tab-abonnements').addEventListener('click', async (e) => {
    const m = e.target.closest('[data-member]');
    if (m) { e.preventDefault(); if (m.dataset.member) openMember(m.dataset.member); return; }
    const b = e.target.closest('[data-act], [data-pay]');
    if (!b) return;
    const row = b.closest('[data-id]'), id = row.dataset.id;
    if (b.dataset.act === 'paid') { const p = row.querySelector('.adm-pay'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Marquer payée' : 'Payée par :'; return; }
    if (b.dataset.act === 'cancel' && !confirmed(b, 'Confirmer l’annulation')) return;
    b.disabled = true;
    try {
      if (b.dataset.pay) { await rpc('admin_mark_paid', { order_id: id, pay_method: b.dataset.pay }); flash('Commande marquée payée : l’offre est activée.'); }
      else { await rpc('admin_cancel_order', { order_id: id }); flash('Commande annulée.'); }
      orders = await rpc('admin_orders'); await loadMembers(); paintSubs(); loaded.bord = false; loaded.annonces = false;
    } catch (err) { b.disabled = false; }
  });

  /* ---------- Campagnes publicitaires ---------- */
  let camps = [];
  const KIND_NAME = { immobilier: 'Immobilier', automobiles: 'Automobiles', 'location-vacances': 'Maison de luxe', 'location-vehicules': 'Location véhicule' };
  async function loadCampaigns() { camps = await rpc('admin_campaigns'); paintCampaigns(); }
  function paintCampaigns() {
    const T = OPHIR_CAMPAIGN_TYPES;
    const q = norm($('f-k-q').value), f = ddv('f-k-status') || 'Toutes les campagnes';
    const rows = camps.filter((c) => {
      if (q && !norm([c.name, c.owner_email, c.owner_name, (T[c.type] || {}).name].join(' ')).includes(q)) return false;
      const k = ophirCampaignState(c).key;
      return f === 'À traiter' ? c.status === 'en_etude'
        : f === 'Devis envoyés' ? c.status === 'devis'
        : f === 'En ligne ou programmées' ? k === 'en_ligne' || k === 'programmee'
        : f === 'Terminées' ? k === 'terminee'
        : f === 'Suspendues' ? c.status === 'suspendue'
        : f === 'Refusées ou annulées' ? c.status === 'refusee' || c.status === 'annulee' : true;
    });
    const ORDER = { en_etude: 0, devis: 1, payee: 2, suspendue: 3, refusee: 4, annulee: 5 };
    rows.sort((a, b) => (ORDER[a.status] - ORDER[b.status]) || (b.updated_at > a.updated_at ? 1 : -1));
    $('k-count').textContent = `${rows.length} campagne${rows.length > 1 ? 's' : ''}`;
    const today = new Date().toISOString().slice(0, 10);
    $('k-list').innerHTML = rows.length ? rows.map((c) => {
      const st = ophirCampaignState(c), t = T[c.type] || { name: c.type };
      const pic = c.image_url || c.logo_url;
      const target = [
        c.placements.length ? c.placements.map((p) => p === 'accueil' ? 'Page d’accueil' : 'Pages de catégorie').join(', ') : '',
        c.kinds.length ? c.kinds.map((k) => KIND_NAME[k]).join(', ') : '',
        c.countries.length ? c.countries.join(', ') : ''
      ].filter(Boolean).join(' · ');
      const dates = c.start_date ? `Du ${day(c.start_date)} au ${day(c.end_date || c.start_date)}` : 'Dates à convenir';
      const media = [
        c.image_url ? `<a href="${esc(c.image_url)}" target="_blank" rel="noopener" class="link-u">Visuel</a>` : '',
        c.mobile_image_url ? `<a href="${esc(c.mobile_image_url)}" target="_blank" rel="noopener" class="link-u">Visuel téléphone</a>` : '',
        c.logo_url ? `<a href="${esc(c.logo_url)}" target="_blank" rel="noopener" class="link-u">Logo</a>` : '',
        c.video_url ? `<a href="${esc(c.video_url)}" target="_blank" rel="noopener" class="link-u">Vidéo</a>` : '',
        c.link_url ? `<a href="${esc(c.link_url)}" target="_blank" rel="noopener" class="link-u">Lien de destination</a>` : '',
        c.listing_id ? `<a href="/annonce?id=${encodeURIComponent(c.listing_id)}" target="_blank" rel="noopener" class="link-u">Annonce : ${esc(c.listing_title || c.listing_id)}</a>` : ''
      ].filter(Boolean).join(' · ');
      const quoteForm = `<form class="adm-quote" data-quote>
          <label class="field">Prix du devis (FCFA)<input class="input" name="amount" inputmode="numeric" required value="${c.quote_amount != null ? Number(c.quote_amount).toLocaleString('fr-FR') : ''}" placeholder="Ex. 250 000"></label>
          <label class="field"><span>Message à l’annonceur <span class="muted">(facultatif)</span></span><textarea class="input" name="note" rows="2" maxlength="2000" placeholder="Ce que comprend le devis, conditions, dates…">${esc(c.quote_note || '')}</textarea></label>
          <div class="adm-actions"><button type="submit" class="btn sm-btn">${c.status === 'devis' ? 'Modifier le devis' : 'Envoyer le devis'}</button>
            <button type="button" class="btn-ghost sm" data-k="payee">Activer sans paiement</button>
            <button type="button" class="btn-ghost sm danger" data-k="refusee">Refuser</button></div>
        </form>`;
      const live = c.status === 'payee' ? `<form class="adm-quote" data-dates>
          <label class="field">Début<input class="input" type="date" name="starts" value="${esc(c.start_date || today)}"></label>
          <label class="field">Fin<input class="input" type="date" name="ends" value="${esc(c.end_date || c.start_date || today)}"></label>
          <div class="adm-actions"><button type="submit" class="btn-ghost sm">Changer les dates</button><button type="button" class="btn-ghost sm danger" data-k="suspendue">Suspendre</button></div>
        </form>` : c.status === 'suspendue' ? '<div class="adm-actions"><button type="button" class="btn-ghost sm" data-k="payee">Réactiver</button></div>' : '';
      return `<article class="pro-row adm-row" data-id="${c.id}">
        <span class="pro-thumb adm-cthumb">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : c.video_url ? `<video src="${esc(c.video_url)}" muted preload="metadata"></video>` : '<span class="pro-noimg" aria-hidden="true"></span>'}</span>
        <div class="pro-row-main">
          <div class="pro-row-top"><span class="pill ${ophirCampaignPill(st.key)}">${st.label}</span><span class="muted pro-kind">${t.name}</span>${c.quote_amount != null ? `<span class="muted pro-kind">· ${fcfa(c.quote_amount)}</span>` : ''}</div>
          <span class="pro-row-title">${esc(c.name)}</span>
          <span class="pro-row-meta"><a href="#membres" class="link-u" data-member="${esc(c.owner_email || '')}">${esc(c.owner_name || c.owner_email || '')}</a> · ${dates}${c.submitted_at ? ` · Reçue le ${day(c.submitted_at)}` : ''}${c.budget ? ` · Budget envisagé : ${fcfa(c.budget)}` : ''}</span>
          ${target ? `<span class="pro-row-meta">${esc(target)}</span>` : ''}
          ${media ? `<span class="pro-row-meta">${media}</span>` : ''}
          ${c.headline || c.body ? `<span class="pro-row-meta">« ${esc([c.headline, c.body].filter(Boolean).join(' — '))} »</span>` : ''}
          ${c.brief ? `<p class="pro-msg-text adm-brief">${esc(c.brief)}</p>` : ''}
          ${c.status === 'payee' && t.display ? `<span class="cmp-row-stats"><span>${c.views} vues</span><span>${c.clicks} clics</span></span>` : ''}
        </div>
        <div class="adm-manage">${c.status === 'en_etude' || c.status === 'devis' ? quoteForm : live}</div>
      </article>`;
    }).join('') : empty('Aucune campagne.', camps.length ? 'Changez le filtre pour voir les autres campagnes.' : 'Les demandes de campagne envoyées depuis les espaces pro apparaîtront ici.');
    ophirInitDd($('k-list'));
  }
  $('f-k-q').addEventListener('input', paintCampaigns);
  $('f-k-status').addEventListener('dd:change', paintCampaigns);
  $('k-list').addEventListener('click', async (e) => {
    const m = e.target.closest('[data-member]');
    if (m) { e.preventDefault(); if (m.dataset.member) openMember(m.dataset.member); return; }
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const row = b.closest('[data-id]'), id = row.dataset.id, k = b.dataset.k;
    const label = { refusee: 'Confirmer le refus', suspendue: 'Confirmer la suspension', payee: k === 'payee' && b.textContent === 'Réactiver' ? null : 'Confirmer : activer sans paiement' }[k];
    if (label && !confirmed(b, label)) return;
    b.disabled = true;
    const note = row.querySelector('textarea[name=note]');
    try {
      await rpc('admin_set_campaign_status', { campaign: id, new_status: k, note: k === 'refusee' && note ? note.value : null });
      flash({ refusee: 'Campagne refusée : l’annonceur voit le motif dans son espace pro.', suspendue: 'Campagne suspendue.', payee: 'Campagne activée.' }[k]);
      await loadCampaigns(); loaded.bord = false;
    } catch (err) { b.disabled = false; }
  });
  $('k-list').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target, id = form.closest('[data-id]').dataset.id, btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    try {
      if (form.dataset.quote != null) {
        const amount = Number(String(form.amount.value).replace(/\D/g, ''));
        if (!amount && form.amount.value.trim() !== '0') { btn.disabled = false; form.amount.focus(); return flash('Indiquez le prix du devis en FCFA.', true); }
        await rpc('admin_quote_campaign', { campaign: id, amount, note: form.note.value });
        flash('Devis envoyé : l’annonceur peut l’accepter et payer depuis son espace pro.');
      } else {
        await rpc('admin_campaign_dates', { campaign: id, starts: form.starts.value, ends: form.ends.value });
        flash('Dates mises à jour.');
      }
      await loadCampaigns(); loaded.bord = false;
    } catch (err) { btn.disabled = false; }
  });

  /* ---------- Messages ---------- */
  let msgs = { contact: [], requests: [] };
  async function loadMessages() { msgs = await rpc('admin_messages'); paintMessages(); }
  function paintMessages() {
    const f = ddv('f-c-status');
    const want = { 'Nouveaux': 'nouveau', 'En cours': 'en cours', 'Traités': 'traité' }[f];
    const rows = msgs.contact.filter((m) => !want || m.status === want);
    $('c-list').innerHTML = rows.length ? rows.map((m) => `
      <article class="pro-msg" data-id="${m.id}">
        <div class="pro-row-top">
          <span class="pill ${m.status === 'nouveau' ? 'pill-pending' : m.status === 'traité' ? 'pill-published' : ''}">${MSG_ST[m.status]}</span>
          <span class="pill">${m.audience === 'pro' ? 'Professionnel' : 'Acheteur'}</span>
          <span class="muted">${day(m.created_at)}</span>
          ${m.subject ? `<strong>${esc(m.subject)}</strong>` : ''}
        </div>
        <p class="pro-msg-from"><strong>${esc(m.full_name)}</strong>${m.company ? ` · ${esc(m.company)}` : ''} · <a class="link-u" href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · <a class="link-u" href="tel:${esc(m.phone.replace(/\s/g, ''))}">${esc(m.phone)}</a> · <a class="link-u" href="https://wa.me/${esc(m.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</p>
        <p class="pro-msg-text">${esc(m.message)}</p>
        <div class="adm-actions">
          <a class="btn sm-btn" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Ophir Club — ' + (m.subject || 'Votre message'))}">Répondre</a>
          ${m.status !== 'en cours' ? '<button type="button" class="btn-ghost sm" data-st="en cours">Marquer en cours</button>' : ''}
          ${m.status !== 'traité' ? '<button type="button" class="btn-ghost sm" data-st="traité">Marquer traité</button>' : ''}
          ${m.status !== 'nouveau' ? '<button type="button" class="btn-ghost sm" data-st="nouveau">Remettre en nouveau</button>' : ''}
          <button type="button" class="btn-ghost sm danger" data-act="delete">Supprimer</button>
        </div>
      </article>`).join('') : empty(msgs.contact.length ? 'Aucun message dans ce statut.' : 'Aucun message.', msgs.contact.length ? '' : 'Les messages envoyés depuis la page Contact apparaîtront ici.');
    $('r-list').innerHTML = msgs.requests.length ? msgs.requests.map((m) => `
      <article class="pro-msg">
        <div class="pro-row-top"><span class="muted">${day(m.created_at)}</span><a class="link-u" href="/annonce?id=${encodeURIComponent(m.listing_id)}" target="_blank" rel="noopener">${esc(m.listing_title || m.listing_id)}</a>
          <span class="muted">· ${m.seller_email ? 'Vendeur : ' + esc(m.seller_email) : 'Annonce de démonstration (aucun vendeur ne la reçoit)'}</span></div>
        <p class="pro-msg-from"><strong>${esc(m.full_name)}</strong> · <a class="link-u" href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · <a class="link-u" href="tel:${esc(m.phone.replace(/\s/g, ''))}">${esc(m.phone)}</a>` : ''}</p>
        <p class="pro-msg-text">${esc(m.message)}</p>
      </article>`).join('') : empty('Aucune demande.', 'Les messages envoyés aux vendeurs depuis les annonces apparaîtront ici.');
  }
  $('f-c-status').addEventListener('dd:change', paintMessages);
  $('c-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-st], [data-act]');
    if (!b) return;
    const id = Number(b.closest('[data-id]').dataset.id);
    if (b.dataset.act === 'delete' && !confirmed(b, 'Confirmer la suppression')) return;
    b.disabled = true;
    try {
      if (b.dataset.st) await rpc('admin_set_message_status', { message_id: id, new_status: b.dataset.st });
      else { await rpc('admin_delete_message', { message_id: id }); flash('Message supprimé.'); }
      await loadMessages(); loaded.bord = false;
    } catch (err) { b.disabled = false; }
  });

  /* ---------- Newsletter ---------- */
  let subs = [];
  async function loadNewsletter() { subs = await rpc('admin_newsletter'); paintNewsletter(); }
  function paintNewsletter() {
    $('n-title').textContent = `${subs.length} abonné${subs.length > 1 ? 's' : ''}`;
    $('n-list').innerHTML = subs.length ? `<div class="pro-table-wrap"><table class="pro-table">
      <thead><tr><th>Adresse e-mail</th><th>Inscription</th><th></th></tr></thead>
      <tbody>${subs.map((s) => `<tr data-id="${s.id}"><td>${esc(s.email)}</td><td>${day(s.created_at)}</td><td class="adm-cell-actions"><button type="button" class="btn-ghost sm danger" data-act="delete">Retirer</button></td></tr>`).join('')}</tbody></table></div>`
      : empty('Aucun abonné pour l’instant.', 'Les inscriptions faites en bas des pages du site apparaîtront ici.');
  }
  $('n-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !confirmed(b, 'Confirmer')) return;
    b.disabled = true;
    try { await rpc('admin_delete_subscriber', { subscriber: Number(b.closest('[data-id]').dataset.id) }); flash('Abonné retiré.'); await loadNewsletter(); loaded.bord = false; } catch (err) { b.disabled = false; }
  });
  $('n-export').addEventListener('click', () => {
    if (!subs.length) return flash('Aucun abonné à exporter.', true);
    const csv = 'email,date_inscription\n' + subs.map((s) => `${s.email},${s.created_at.slice(0, 10)}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `ophir-club-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  });
  $('n-copy').addEventListener('click', async () => {
    if (!subs.length) return flash('Aucun abonné à copier.', true);
    try { await navigator.clipboard.writeText(subs.map((s) => s.email).join(', ')); flash(`${subs.length} adresse(s) copiée(s).`); } catch (e) { flash('La copie n’a pas fonctionné.', true); }
  });

  /* ---------- Réglages ---------- */
  let settings = null;
  async function loadSettings() { settings = await rpc('admin_settings'); paintSettings(); }
  function paintSettings() {
    const t = settings.payment_test;
    $('g-pay-text').innerHTML = t
      ? '<strong>Mode test activé.</strong> Les vendeurs peuvent valider une commande avec une carte de test, sans être débités. Pratique pour essayer le site ; à désactiver avant l’ouverture au public.'
      : '<strong>Mode test désactivé.</strong> Aucun prestataire de paiement n’est encore branché : les commandes restent en attente jusqu’à ce que vous les marquiez payées dans l’onglet Abonnements.';
    const btn = $('g-pay-btn');
    btn.textContent = t ? 'Désactiver le mode test' : 'Réactiver le mode test';
    btn.className = 'btn-ghost sm' + (t ? ' danger' : '');
    $('g-admins').innerHTML = `<ul class="adm-kv">${settings.admins.map((a) => `<li><span>${esc(a)}</span>${a === me.email.toLowerCase() ? '<span class="muted">Vous</span>' : `<button type="button" class="btn-ghost sm danger" data-remove="${esc(a)}">Retirer</button>`}</li>`).join('')}</ul>`;
    const P = OPHIR_PLANS, B = OPHIR_BOOSTS;
    $('g-prices').innerHTML = `<ul class="adm-kv">
      ${Object.values(P).map((p) => `<li><span>Formule ${p.name} · ${p.limit ? p.limit + ' annonces' : 'annonces illimitées'}</span><span>${fcfa(p.price)} / mois</span></li>`).join('')}
      <li><span>Publication d’une annonce (particulier, 3 mois)</span><span>${fcfa(OPHIR_LISTING_PRICE)}</span></li>
      ${Object.values(B).map((b) => Object.entries(b.prices).map(([d, v]) => `<li><span>${b.name} · ${d} jours</span><span>${fcfa(v)}</span></li>`).join('')).join('')}
    </ul><p class="muted adm-note">Pour changer un prix, demandez-le à Claude : il est appliqué à la fois sur le site et dans la base.</p>`;
  }
  $('g-pay-btn').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    if (settings.payment_test && !confirmed(b, 'Confirmer : désactiver le mode test')) return;
    b.disabled = true;
    try { await rpc('admin_set_payment_test', { enabled: !settings.payment_test }); await loadSettings(); flash(settings.payment_test ? 'Mode test réactivé.' : 'Mode test désactivé.'); loaded.bord = false; $('adm-testmode').hidden = !settings.payment_test; } catch (err) {}
    b.disabled = false;
  });
  $('g-admins').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b || !confirmed(b, 'Confirmer')) return;
    b.disabled = true;
    try { await rpc('admin_remove_admin', { old_email: b.dataset.remove }); await loadSettings(); flash('Accès retiré.'); } catch (err) { b.disabled = false; }
  });
  $('g-add').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget, email = form.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return ophirForm(form, $('g-msg'), 'Entrez une adresse e-mail valide.', true);
    try { await rpc('admin_add_admin', { new_email: email }); form.reset(); $('g-msg').hidden = true; await loadSettings(); flash(email + ' a maintenant accès à l’administration.'); } catch (err) {}
  });

  /* ---------- Démarrage ---------- */
  const start = LOADERS[location.hash.slice(1)] ? location.hash.slice(1) : 'bord';
  go(start);
  if (start !== 'bord') { loaded.bord = true; loadStats(); }
  /* Revenir sur le tableau de bord recharge les chiffres si une action a eu lieu */
  $('t-bord').addEventListener('click', () => { if (!loaded.bord) { loaded.bord = true; loadStats(); } });
});
