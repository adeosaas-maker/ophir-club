/* Ophir Club — équipe d'une agence ou d'un concessionnaire : invitations, rôles, retrait. */
(function () {
  const ROLE = { admin: 'Administrateur', editeur: 'Éditeur' };
  const ROLE_KEY = { Administrateur: 'admin', 'Éditeur': 'editeur' };
  const ERR = {
    LIMITE_EQUIPE: 'Votre formule ne permet pas d’ajouter un membre de plus. Choisissez une formule supérieure pour agrandir votre équipe.',
    DEJA_TITULAIRE: 'Cette adresse est celle du titulaire du compte.',
    EQUIPE_RESERVEE: 'L’équipe est réservée aux agences immobilières et aux concessionnaires automobiles.',
    duplicate: 'Cette personne est déjà invitée.'
  };
  const linkFor = (email) => location.origin + '/invitation?email=' + encodeURIComponent(email);

  window.ophirTeam = function (box, user) {
    const esc = window.ophirListings.esc;
    box.innerHTML = `
      <div class="team">
        <div class="team-intro">
          <p class="muted">Invitez les personnes qui gèrent ce compte avec vous. Chacune se connecte avec sa propre adresse e-mail.</p>
          <p class="team-count" id="team-count"></p>
        </div>
        <form class="team-invite" novalidate>
          <label class="field">Adresse e-mail<input class="input" name="email" type="email" autocomplete="off" maxlength="200" placeholder="Ex. marketing@agence.com"></label>
          <div class="field">Rôle<div class="dd" data-dd data-name="team_role" data-label="Rôle" data-options='["Éditeur","Administrateur"]'></div></div>
          <button type="submit" class="btn">Inviter</button>
          <p class="form-msg" role="status" hidden></p>
        </form>
        <ul class="team-roles muted">
          <li><strong>Administrateur</strong> : tout, comme le titulaire (annonces, demandes, paiements, formule, profil de l’entreprise et équipe).</li>
          <li><strong>Éditeur</strong> : crée, modifie et publie les annonces, et lit les demandes.</li>
        </ul>
        <div class="team-list" id="team-list"></div>
      </div>`;
    const form = box.querySelector('form');
    const msg = form.querySelector('.form-msg');
    const list = box.querySelector('#team-list');
    ophirInitDd(form);

    let full = false;
    async function load() {
      const [{ data: rows }, plan] = await Promise.all([ophirDb.rpc('team_list'), ophirMyPlan()]);
      const members = rows || [];
      /* team_limit : membres invités en plus du titulaire ; on affiche les comptes, titulaire compris */
      const limit = plan.team_limit === undefined ? OPHIR_TEAM_FREE - 1 : plan.team_limit;
      const used = members.length;
      full = limit != null && used >= limit;
      box.querySelector('#team-count').innerHTML = (limit == null ? `<span>${used + 1} comptes utilisateurs</span> · <span>Nombre illimité avec votre formule</span>`
        : `<span>${used + 1} / ${limit + 1} compte${limit > 0 ? 's' : ''} utilisateur${limit > 0 ? 's' : ''}</span>`)
        + (full ? ` · <a class="link-u" href="/pro/formule">Agrandir mon équipe</a>` : '');
      form.querySelector('[type=submit]').disabled = full;
      list.innerHTML = `
        <article class="team-row">
          <div class="team-id"><span class="team-pic">${esc((user.company || 'O').trim()[0].toUpperCase())}</span>
          <div class="team-who"><strong>${esc(user.company || '')}</strong><span class="muted"><span>Titulaire du compte</span>${user.teamRole === 'titulaire' ? ' · <span>vous</span>' : ''}</span></div></div>
          <span class="pill pill-published">Tous les droits</span>
        </article>` + members.map((m) => `
        <article class="team-row" data-id="${m.id}" data-email="${esc(m.email)}">
          <div class="team-id"><span class="team-pic">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc((m.full_name || m.email).trim()[0].toUpperCase())}</span>
          <div class="team-who"><strong>${esc(m.full_name || m.email)}</strong><span class="muted">${m.full_name ? `<span>${esc(m.email)}</span> · ` : ''}<span>${m.joined_at ? `Membre depuis le ${ophirDate(m.joined_at)}` : `Invité le ${ophirDate(m.created_at)}`}</span>${m.is_me ? ' · <span>vous</span>' : ''}</span></div></div>
          <div class="team-actions">
            <span class="pill ${m.joined_at ? 'pill-published' : 'pill-pending'}">${m.joined_at ? ROLE[m.role] : 'Invitation envoyée'}</span>
            ${m.is_me ? '' : `
              ${m.joined_at ? '' : '<button type="button" class="btn-ghost sm" data-act="copy">Copier le lien d’invitation</button>'}
              <button type="button" class="btn-ghost sm" data-act="role" data-to="${m.role === 'admin' ? 'editeur' : 'admin'}">${m.role === 'admin' ? 'Passer éditeur' : 'Passer administrateur'}</button>
              <button type="button" class="btn-ghost sm danger" data-act="remove">Retirer</button>`}
          </div>
        </article>`).join('');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { form.email.focus(); return ophirForm(form, msg, 'Entrez une adresse e-mail valide.', true); }
      const role = ROLE_KEY[form.querySelector('[data-name="team_role"]').dataset.value] || 'editeur';
      form.querySelector('[type=submit]').disabled = true;
      const { error } = await ophirDb.from('team_members').insert({ owner_id: user.owner, email, role });
      form.querySelector('[type=submit]').disabled = false;
      if (error) {
        const k = Object.keys(ERR).find((c) => (error.message || '').includes(c) || (c === 'duplicate' && error.code === '23505'));
        return ophirForm(form, msg, k ? ERR[k] : 'Une erreur est survenue. Réessayez dans un instant.', true);
      }
      form.email.value = '';
      await load();
      try { await navigator.clipboard.writeText(linkFor(email)); } catch (err) {}
      ophirForm(form, msg, 'Invitation créée. Le lien d’invitation est copié : envoyez-le à cette personne, par e-mail ou WhatsApp. Elle devra créer son compte ou se connecter avec cette adresse.');
      form.querySelector('[type=submit]').disabled = full;
    });

    list.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const row = b.closest('[data-id]');
      if (b.dataset.act === 'copy') {
        try { await navigator.clipboard.writeText(linkFor(row.dataset.email)); b.textContent = 'Lien copié'; }
        catch (err) { b.textContent = linkFor(row.dataset.email); }
        setTimeout(() => { if (b.isConnected) b.textContent = 'Copier le lien d’invitation'; }, 2500);
        return;
      }
      if (b.dataset.act === 'remove' && !b.classList.contains('confirm')) {
        b.classList.add('confirm'); b.textContent = 'Confirmer le retrait';
        setTimeout(() => { if (b.isConnected) { b.classList.remove('confirm'); b.textContent = 'Retirer'; } }, 4000);
        return;
      }
      b.disabled = true;
      const q = ophirDb.from('team_members');
      if (b.dataset.act === 'remove') await q.delete().eq('id', row.dataset.id);
      else await q.update({ role: b.dataset.to }).eq('id', row.dataset.id);
      load();
    });

    load();
  };
})();
