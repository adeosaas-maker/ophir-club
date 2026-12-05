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

/* Éditeur de profil (Mon compte et espace pro) */
(function () {
  window.ophirProfileEditor = function (box, user, profile, onSaved, opts) {
    /* opts.id : profil à modifier (l'entreprise pour un administrateur) ; opts.lockRole : type de compte non modifiable */
    opts = opts || {};
    const pid = opts.id || user.id;
    box.innerHTML = `<form class="pro-form stack acc-form" style="gap:18px;max-width:600px" novalidate>
      ${opts.lockRole ? '' : '<label class="field">E-mail<input class="input" value="" data-email disabled></label>'}
      <label class="field">Nom complet<input class="input" name="full_name" autocomplete="name" maxlength="200"></label>
      <div class="field"${opts.lockRole ? ' hidden' : ''}>Type de compte<div class="dd" data-dd data-name="role" data-label="Type de compte" data-options='["Acheteur","Agence immobilière","Concessionnaire automobile","Vendeur particulier"]'></div></div>
      <label class="field"><span class="acc-phone-label">Téléphone</span><input class="input" name="phone" type="tel" autocomplete="tel" maxlength="40" placeholder="Ex. +221 77 000 00 00"></label>
      ${ophirAccountFields()}
      <button type="submit" class="btn" style="align-self:flex-start">Enregistrer</button>
      <p class="form-msg" role="status" hidden></p>
    </form>`;
    const form = box.querySelector('form');
    const msg = form.querySelector('.form-msg');
    ophirInitDd(form);
    if (!opts.lockRole) form.querySelector('[data-email]').value = user.email;
    const p = profile || {};
    form.full_name.value = p.full_name || '';
    form.phone.value = p.phone || '';
    const roleDd = form.querySelector('[data-name="role"]');
    roleDd.ophirSetValue(p.role || 'Acheteur');
    ophirAccountFill(form, p);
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
      if (opts.lockRole) delete row.role;
      const { error } = await ophirDb.from('profiles').update(row).eq('id', pid);
      ophirForm(form, msg, error ? 'Une erreur est survenue. Réessayez dans un instant.' : 'Votre profil est enregistré.', !!error);
      if (!error && onSaved) onSaved({ ...p, ...row });
    });
  };
})();
