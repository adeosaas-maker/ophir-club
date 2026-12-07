/* Ophir Club — espace pro : statistiques (Prestige et Élite) et vérification de l'agence */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString(window.OPHIR_LOCALE || 'fr-FR');
  const dayLabel = (d) => new Date(d + 'T12:00:00').toLocaleDateString(window.OPHIR_LOCALE || 'fr-FR', { day: 'numeric', month: 'short' });

  /* Histogramme des vues par jour : une seule série, info-bulle au survol */
  function chart(days) {
    const W = 760, H = 220, pad = { l: 40, r: 8, t: 12, b: 26 };
    const max = Math.max(4, ...days.map((d) => d.views));
    const step = Math.pow(10, Math.floor(Math.log10(max))); const top = Math.ceil(max / step) * step;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, bw = iw / days.length, gap = days.length > 60 ? 1 : 2;
    const y = (v) => pad.t + ih - (v / top) * ih;
    const ticks = [0, top / 2, top];
    const every = Math.ceil(days.length / 6);
    return `<svg class="st-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vues par jour">
      ${ticks.map((t) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" class="st-grid"/><text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end" class="st-ax">${fmt(t)}</text>`).join('')}
      ${days.map((d, i) => { const x = pad.l + i * bw, h = Math.max(0, ih - (y(d.views) - pad.t));
        return `<g class="st-bar" data-tip="${esc(dayLabel(d.day))} · Vues : ${fmt(d.views)} · Numéros : ${fmt(d.reveals)} · Demandes : ${fmt(d.leads)}">
          <rect x="${x}" y="${pad.t}" width="${bw}" height="${ih}" fill="transparent"/>
          ${h > 0 ? `<rect x="${x + gap / 2}" y="${y(d.views)}" width="${Math.max(1, bw - gap)}" height="${h}" rx="${bw > 10 ? 3 : 0}" class="st-fill"/>` : ''}
          ${i % every === 0 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="st-ax">${esc(dayLabel(d.day))}</text>` : ''}</g>`; }).join('')}
    </svg>`;
  }

  window.ophirProStats = async function (box, user) {
    let period = 30;
    async function paint() {
      box.innerHTML = '<p class="muted" style="margin-top:28px">Chargement…</p>';
      const { data, error } = await ophirDb.rpc('pro_stats', { period });
      if (error) {
        box.innerHTML = `<div class="pro-empty"><p class="serif">Statistiques détaillées</p>
          <p class="muted">Suivez chaque jour les vues, les numéros affichés et les demandes de vos annonces, et comparez-les au marché. Inclus dans les formules Prestige (90 jours) et Élite (12 mois, avec export).</p>
          ${user.manager ? '<a href="/pro/formule" class="btn">Voir les formules</a>' : ''}</div>`;
        return;
      }
      const days = data.days || [], rows = data.listings || [];
      const sum = (k) => days.reduce((s, d) => s + Number(d[k] || 0), 0);
      const v = sum('views'), r = sum('reveals'), l = sum('leads');
      const choices = [7, 30, 90, 365].filter((p) => p <= data.max_days);
      box.innerHTML = `
        <div class="st-head">
          <div class="seg-mini" role="group" aria-label="Période">${choices.map((p) => `<button type="button" data-p="${p}" aria-pressed="${p === period}">${p === 365 ? '12 mois' : p + ' jours'}</button>`).join('')}</div>
          ${data.plan === 'elite' ? '<button type="button" class="btn-ghost sm" data-csv>Exporter (CSV)</button>' : ''}
        </div>
        <div class="st-kpis">
          <div><span class="n">${fmt(v)}</span><span>Vues</span></div>
          <div><span class="n">${fmt(r)}</span><span>Numéros affichés</span></div>
          <div><span class="n">${fmt(l)}</span><span>Demandes reçues</span></div>
          <div><span class="n">${v ? ((l + r) / v * 100).toLocaleString(window.OPHIR_LOCALE || 'fr-FR', { maximumFractionDigits: 1 }) + ' %' : '–'}</span><span>Taux de contact</span></div>
        </div>
        <h3 class="st-h">Vues par jour</h3>
        <div class="st-chart-wrap">${chart(days)}<div class="st-tip" hidden></div></div>
        <h3 class="st-h">Par annonce</h3>
        <div class="pro-table-wrap"><table class="pro-table">
          <thead><tr><th>Annonce</th><th>Vues</th><th>Numéros</th><th>Demandes</th><th>Vues moyennes du marché</th></tr></thead>
          <tbody>${rows.map((x) => `<tr><td><a class="link-u" href="/annonce?id=${encodeURIComponent(x.id)}">${esc(x.title)}</a><span class="muted"> · ${esc(x.place)}</span></td>
            <td>${fmt(x.views)}</td><td>${fmt(x.reveals)}</td><td>${fmt(x.leads)}</td>
            <td>${x.market_views == null ? '–' : `${fmt(x.market_views)} <span class="st-cmp ${x.views >= x.market_views ? 'up' : 'down'}">${x.views >= x.market_views ? 'au-dessus' : 'en dessous'}</span>`}</td></tr>`).join('')}</tbody>
        </table></div>
        <p class="muted st-note">Le marché : la moyenne des autres annonces publiées de la même catégorie, dans le même pays, sur la même période.</p>`;
      box.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { period = Number(b.dataset.p); paint(); }));
      const tip = box.querySelector('.st-tip'), wrap = box.querySelector('.st-chart-wrap');
      wrap.addEventListener('pointermove', (e) => {
        const g = e.target.closest('.st-bar'); if (!g) { tip.hidden = true; return; }
        tip.textContent = g.dataset.tip; tip.hidden = false;
        const rc = wrap.getBoundingClientRect();
        tip.style.left = Math.min(rc.width - tip.offsetWidth, Math.max(0, e.clientX - rc.left - tip.offsetWidth / 2)) + 'px';
        tip.style.top = (e.clientY - rc.top - 44) + 'px';
      });
      wrap.addEventListener('pointerleave', () => { tip.hidden = true; });
      const csv = box.querySelector('[data-csv]');
      if (csv) csv.addEventListener('click', () => {
        const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
        const lines = ['Jour;Vues;Numéros affichés;Demandes', ...days.map((d) => [d.day, d.views, d.reveals, d.leads].join(';')), '',
          'Annonce;Lieu;Vues;Numéros affichés;Demandes;Vues moyennes du marché', ...rows.map((x) => [q(x.title), q(x.place), x.views, x.reveals, x.leads, x.market_views ?? ''].join(';'))];
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
        a.download = `ophir-club-statistiques-${data.since}.csv`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
    }
    paint();
  };

  /* Badge « Agence vérifiée » : envoi des documents, contrôlés par l'équipe Ophir Club */
  window.ophirVerification = async function (box, user) {
    const { data: rows } = await ophirDb.from('verification_requests').select('*').order('created_at', { ascending: false }).limit(1);
    const last = (rows || [])[0];
    const { data: acc } = await ophirDb.rpc('my_account');
    const verified = acc && acc.verified;
    const head = `<h2 class="serif ver-h">Badge « Agence vérifiée »</h2>`;
    if (verified) { box.innerHTML = `${head}<p>${window.ophirListings.verifiedBadge(true)}</p><p class="muted">Votre badge s’affiche sur vos annonces, dans l’annuaire et sur la page de votre agence. Il est retiré si le nom de l’entreprise ou son immatriculation change.</p>`; return; }
    if (last && last.status === 'en_attente') { box.innerHTML = `${head}<p class="muted">Vos documents ont été envoyés le ${ophirDate(last.created_at)}. Notre équipe les contrôle, en général sous 2 jours ouvrés.</p>`; return; }
    box.innerHTML = `${head}
      ${last && last.status === 'refusee' ? `<p class="form-msg is-error">Votre dernière demande a été refusée${last.admin_note ? ' : ' + esc(last.admin_note) : '.'}</p>` : ''}
      <p class="muted">Envoyez l’extrait d’immatriculation de votre entreprise (RCCM ou équivalent) et une pièce d’identité du gérant. Ces documents restent privés : seule l’équipe Ophir Club peut les consulter.</p>
      <form class="stack ver-form" style="gap:14px" novalidate>
        <label class="btn-ghost sm photo-pick" style="align-self:flex-start"><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" multiple hidden><span>Choisir les documents</span></label>
        <ul class="ver-files muted"></ul>
        <label class="field">Message (facultatif)<textarea class="input" name="note" rows="3" maxlength="1000"></textarea></label>
        <button type="submit" class="btn" style="align-self:flex-start">Envoyer pour vérification</button>
        <p class="form-msg" role="status" hidden></p>
      </form>`;
    const form = box.querySelector('form'), input = form.querySelector('input[type=file]'), list = form.querySelector('.ver-files'), msg = form.querySelector('.form-msg');
    let files = [];
    input.addEventListener('change', () => {
      files = [...input.files].slice(0, 5);
      list.innerHTML = files.map((f) => `<li>${esc(f.name)} · ${(f.size / 1048576).toFixed(1)} Mo</li>`).join('');
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!files.length) return ophirForm(form, msg, 'Ajoutez au moins un document.', true);
      if (files.some((f) => f.size > 10485760)) return ophirForm(form, msg, 'Chaque document doit peser moins de 10 Mo.', true);
      const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      ophirForm(form, msg, 'Envoi en cours…', false);
      const paths = [];
      for (const f of files) {
        const ext = (f.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z]/g, '').slice(0, 4) || 'pdf';
        const path = `${user.owner || user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await ophirDb.storage.from('verification-docs').upload(path, f, { contentType: f.type });
        if (error) { btn.disabled = false; return ophirForm(form, msg, 'Ce document n’a pas pu être envoyé (PDF, JPEG, PNG ou WebP, 10 Mo au plus).', true); }
        paths.push(path);
      }
      const { error } = await ophirDb.from('verification_requests').insert({ files: paths, note: form.note.value.trim() || null });
      if (error) { btn.disabled = false; return ophirForm(form, msg, /DEMANDE_EN_COURS/.test(error.message || '') ? 'Une demande est déjà en cours de contrôle.' : 'Une erreur est survenue. Réessayez dans un instant.', true); }
      ophirVerification(box, user);
    });
  };
})();
