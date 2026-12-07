/* Ophir Club — informations du compte selon son type (inscription, Mon compte, espace pro). */
(function () {
  const PRO = ['Agence immobilière', 'Concessionnaire automobile'];
  const SELLS = { 'Un bien immobilier': 'immobilier', 'Un véhicule': 'automobile', 'Les deux': 'les-deux' };
  const SELLS_LABEL = Object.fromEntries(Object.entries(SELLS).map(([k, v]) => [v, k]));
  const kindOf = (role) => (PRO.includes(role) ? 'pro' : role === 'Vendeur particulier' ? 'particulier' : 'acheteur');
  window.ophirAccountKind = kindOf;

  /* Champs supplémentaires ; « * » = obligatoire pour ce type de compte */
  window.ophirAccountFields = function () {
    return `
    <div class="acc-group" data-for="pro">
      <label class="field">Nom de l’entreprise<input class="input" name="company" autocomplete="organization" maxlength="200" placeholder="Ex. Teranga Prestige Immobilier"></label>
      <label class="field">Numéro d’immatriculation (RCCM ou équivalent)<input class="input" name="registration_number" maxlength="80" placeholder="Ex. SN-DKR-2024-B-12345"></label>
      <label class="field">Votre fonction<input class="input" name="job_title" autocomplete="organization-title" maxlength="120" placeholder="Ex. Gérant, directeur, agent"></label>
    </div>
    <div class="acc-group acc-row" data-for="pro particulier acheteur">
      <div class="field"><span class="acc-country-label">Pays</span><div class="dd" data-dd="country-name" data-name="acc_country" data-label="Pays"></div></div>
      <label class="field"><span class="acc-city-label">Ville</span><input class="input" name="city" autocomplete="address-level2" maxlength="120" placeholder="Ex. Dakar"></label>
    </div>
    <div class="acc-group" data-for="pro">
      <label class="field">Adresse de l’agence<input class="input" name="address" autocomplete="street-address" maxlength="300" placeholder="Ex. Rue 10, Almadies"></label>
      <label class="field">Site web (facultatif)<input class="input" name="website" type="url" autocomplete="url" maxlength="300" placeholder="https://"></label>
    </div>
    <div class="acc-group" data-for="particulier">
      <div class="field"><span>Vous souhaitez vendre ou louer</span><div class="dd" data-dd data-name="sells" data-label="Vous souhaitez vendre ou louer" data-options='["Un bien immobilier","Un véhicule","Les deux"]'></div></div>
    </div>`;
  };
  /* Affiche les champs du type choisi */
  window.ophirAccountToggle = function (root, role) {
    const k = kindOf(role);
    root.querySelectorAll('.acc-group').forEach((g) => { g.hidden = !g.dataset.for.split(' ').includes(k); });
    const opt = k === 'acheteur' ? ' (facultatif)' : '';
    root.querySelectorAll('.acc-country-label').forEach((el) => { el.textContent = 'Pays' + opt; });
    root.querySelectorAll('.acc-city-label').forEach((el) => { el.textContent = 'Ville' + opt; });
  };
  const val = (root, n) => { const el = root.querySelector(`[name="${n}"]`); return el ? el.value.trim() : ''; };
  const dd = (root, n) => root.querySelector(`[data-name="${n}"]`);
  /* Lit et vérifie les champs ; renvoie { values } ou { error, el } */
  window.ophirAccountRead = function (root, role, phone) {
    const k = kindOf(role);
    const v = {
      country: dd(root, 'acc_country') ? dd(root, 'acc_country').dataset.value || null : null,
      city: val(root, 'city') || null
    };
    const need = (cond, msg, el) => (cond ? null : { error: msg, el });
    if (k !== 'acheteur') {
      const e = need(phone, 'Indiquez un numéro de téléphone : les acheteurs doivent pouvoir vous joindre.', root.querySelector('[name="phone"]'))
        || need(v.city, 'Indiquez votre ville.', root.querySelector('[name="city"]'));
      if (e) return e;
    }
    if (k === 'pro') {
      Object.assign(v, { company: val(root, 'company'), registration_number: val(root, 'registration_number'), job_title: val(root, 'job_title'), address: val(root, 'address'), website: val(root, 'website') || null });
      const e = need(v.company, 'Indiquez le nom de l’entreprise.', root.querySelector('[name="company"]'))
        || need(v.registration_number, 'Indiquez le numéro d’immatriculation de l’entreprise.', root.querySelector('[name="registration_number"]'))
        || need(v.job_title, 'Indiquez votre fonction.', root.querySelector('[name="job_title"]'))
        || need(v.address, 'Indiquez l’adresse de l’agence.', root.querySelector('[name="address"]'))
        || need(!v.website || /^https?:\/\/\S+\.\S+/.test(v.website), 'L’adresse du site web doit commencer par https://', root.querySelector('[name="website"]'));
      if (e) return e;
    }
    if (k === 'particulier') v.sells = SELLS[dd(root, 'sells').dataset.value] || 'immobilier';
    return { values: v };
  };
  /* Remplit les champs depuis un profil */
  window.ophirAccountFill = function (root, p) {
    ['company', 'registration_number', 'job_title', 'city', 'address', 'website'].forEach((n) => { const el = root.querySelector(`[name="${n}"]`); if (el && p[n]) el.value = p[n]; });
    const c = dd(root, 'acc_country'); if (c && p.country && c.ophirSetValue) c.ophirSetValue(p.country);
    const s = dd(root, 'sells'); if (s && p.sells && s.ophirSetOptions) s.ophirSetOptions(JSON.parse(s.dataset.options), SELLS_LABEL[p.sells]);
  };
})();

/* Photo de profil et logo : réduits dans le navigateur, puis envoyés et enregistrés aussitôt */
(function () {
  const load = (file) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(file); });
  /* Photo : carré 400 × 400 (JPEG). Logo : tient dans 600 × 300, fond transparent gardé (PNG). */
  async function shrink(file, kind) {
    const img = await load(file);
    const c = document.createElement('canvas');
    if (kind === 'avatar') {
      const side = Math.min(img.width, img.height), out = Math.min(400, side);
      c.width = c.height = out;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
      return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
    }
    const k = Math.min(1, 600 / img.width, 300 / img.height);
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  }
  const CAM = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
  window.ophirPhotoField = function (kind, url) {
    const avatar = kind === 'avatar';
    return `<div class="photo-field ${avatar ? 'is-avatar' : 'is-logo'}" data-photo-kind="${kind}">
      <span class="photo-prev">${url ? `<img src="${url}" alt="">` : CAM}</span>
      <div class="stack" style="gap:6px">
        <span class="photo-label">${avatar ? 'Photo de profil' : 'Logo de l’entreprise'}</span>
        <span class="muted photo-hint">${avatar ? 'JPG ou PNG. Elle est affichée sur vos annonces et dans votre compte.' : 'PNG à fond transparent de préférence. Il est affiché sur vos annonces et dans l’annuaire.'}</span>
        <div class="photo-btns">
          <label class="btn-ghost sm photo-pick"><input type="file" accept="image/jpeg,image/png,image/webp" hidden><span>${url ? (avatar ? 'Changer la photo' : 'Changer le logo') : (avatar ? 'Ajouter une photo' : 'Ajouter un logo')}</span></label>
          <button type="button" class="btn-ghost sm danger photo-del"${url ? '' : ' hidden'}>Supprimer</button>
        </div>
        <span class="form-msg photo-msg" role="status" hidden></span>
      </div>
    </div>`;
  };
  /* Branche un champ photo : folder = dossier du compte, pid = profil à mettre à jour */
  window.ophirBindPhoto = function (field, folder, pid, onChange) {
    const kind = field.dataset.photoKind, col = kind === 'avatar' ? 'avatar_url' : 'logo_url';
    const input = field.querySelector('input[type=file]'), prev = field.querySelector('.photo-prev');
    const del = field.querySelector('.photo-del'), pickLabel = field.querySelector('.photo-pick span'), msg = field.querySelector('.photo-msg');
    const say = (t, err) => { msg.textContent = t; msg.hidden = !t; msg.classList.toggle('error', !!err); };
    const avatar = kind === 'avatar';
    const paint = (url) => {
      prev.innerHTML = url ? `<img src="${url}" alt="">` : CAM;
      del.hidden = !url;
      pickLabel.textContent = url ? (avatar ? 'Changer la photo' : 'Changer le logo') : (avatar ? 'Ajouter une photo' : 'Ajouter un logo');
    };
    input.addEventListener('change', async () => {
      const file = input.files[0]; input.value = '';
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return say('Choisissez une image JPG, PNG ou WebP.', true);
      say('Envoi en cours…');
      try {
        const blob = await shrink(file, kind);
        const path = `${folder}/${kind}-${Date.now()}.${kind === 'avatar' ? 'jpg' : 'png'}`;
        const up = await ophirDb.storage.from('profile-photos').upload(path, blob, { contentType: blob.type, upsert: false });
        if (up.error) throw up.error;
        const url = ophirDb.storage.from('profile-photos').getPublicUrl(path).data.publicUrl;
        const { error } = await ophirDb.from('profiles').update({ [col]: url, updated_at: new Date().toISOString() }).eq('id', pid);
        if (error) throw error;
        paint(url); say(avatar ? 'Votre photo est enregistrée.' : 'Votre logo est enregistré.');
        if (onChange) onChange(url);
      } catch (e) { say('L’image n’a pas pu être envoyée. Réessayez avec une autre image.', true); }
    });
    del.addEventListener('click', async () => {
      const { error } = await ophirDb.from('profiles').update({ [col]: null, updated_at: new Date().toISOString() }).eq('id', pid);
      if (error) return say('Une erreur est survenue. Réessayez dans un instant.', true);
      paint(null); say(avatar ? 'Votre photo est supprimée.' : 'Votre logo est supprimé.');
      if (onChange) onChange(null);
    });
  };
})();

/* Éditeur de profil (Mon compte et espace pro) */
(function () {
  window.ophirProfileEditor = function (box, user, profile, onSaved, opts) {
    /* opts.id : profil à modifier (l'entreprise pour un administrateur) ; opts.lockRole : type de compte non modifiable */
    opts = opts || {};
    const pid = opts.id || user.id;
    const p0 = profile || {};
    box.innerHTML = `<form class="pro-form stack acc-form" style="gap:18px;max-width:600px" novalidate>
      ${opts.lockRole ? '' : ophirPhotoField('avatar', p0.avatar_url)}
      <div class="acc-group" data-for="pro">${ophirPhotoField('logo', p0.logo_url)}</div>
      ${opts.lockRole ? '' : '<label class="field">E-mail<input class="input" value="" data-email disabled></label>'}
      <label class="field">Nom complet<input class="input" name="full_name" autocomplete="name" maxlength="200"></label>
      <div class="field"${opts.lockRole ? ' hidden' : ''}>Type de compte<div class="dd" data-dd data-name="role" data-label="Type de compte" data-options='["Acheteur","Agence immobilière","Concessionnaire automobile","Vendeur particulier"]'></div></div>
      <label class="field"><span class="acc-phone-label">Téléphone</span><input class="input" name="phone" type="tel" autocomplete="tel" maxlength="40" placeholder="Ex. +221 77 000 00 00"></label>
      ${ophirAccountFields()}
      <div class="acc-group" data-for="pro"><label class="field">Présentation (affichée sur la page de votre agence)<textarea class="input" name="about" rows="5" maxlength="2000" placeholder="Votre histoire, vos spécialités, vos quartiers."></textarea></label></div>
      <button type="submit" class="btn" style="align-self:flex-start">Enregistrer</button>
      <p class="form-msg" role="status" hidden></p>
    </form>`;
    const form = box.querySelector('form');
    const msg = form.querySelector('.form-msg');
    ophirInitDd(form);
    form.querySelectorAll('[data-photo-kind]').forEach((f) => ophirBindPhoto(f, f.dataset.photoKind === 'avatar' ? user.id : pid, f.dataset.photoKind === 'avatar' ? user.id : pid,
      (url) => { if (f.dataset.photoKind === 'avatar') document.dispatchEvent(new CustomEvent('ophir:avatar', { detail: url })); }));
    if (!opts.lockRole) form.querySelector('[data-email]').value = user.email;
    const p = profile || {};
    form.full_name.value = p.full_name || '';
    form.phone.value = p.phone || '';
    const roleDd = form.querySelector('[data-name="role"]');
    roleDd.ophirSetValue(p.role || 'Acheteur');
    ophirAccountFill(form, p);
    form.about.value = p.about || '';
    const paint = () => {
      ophirAccountToggle(form, roleDd.dataset.value);
      form.querySelector('.acc-phone-label').textContent = ophirAccountKind(roleDd.dataset.value) === 'acheteur' ? 'Téléphone (facultatif)' : 'Téléphone';
    };
    roleDd.addEventListener('dd:change', paint);
    paint();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const role = roleDd.dataset.value;
      const phone = form.phone.value.trim();
      const read = ophirAccountRead(form, role, phone);
      if (read.error) { if (read.el) read.el.focus(); return ophirForm(form, msg, read.error, true); }
      form.querySelector('[type=submit]').disabled = true;
      const row = { full_name: form.full_name.value.trim() || null, role, phone: phone || null, updated_at: new Date().toISOString(),
        company: null, registration_number: null, job_title: null, address: null, website: null, sells: null, ...read.values };
      row.about = ophirAccountKind(role) === 'pro' ? (form.about.value.trim() || null) : null;
      if (opts.lockRole) delete row.role;
      const { error } = await ophirDb.from('profiles').update(row).eq('id', pid);
      ophirForm(form, msg, error ? 'Une erreur est survenue. Réessayez dans un instant.' : 'Votre profil est enregistré.', !!error);
      if (!error && onSaved) onSaved({ ...p, ...row });
    });
  };
})();
