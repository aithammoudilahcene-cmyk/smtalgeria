/**
 * SMT Algérie (www.smtalgeria.com) — Moteur UI, Catalogue, Vidéos, Modales & i18n RTL
 */

(function () {
  let currentLang = localStorage.getItem('smt_dz_lang') || 'fr';
  let currentFilter = 'all';
  let currentSearch = '';
  let activePdfUrl = '';

  function t(key) {
    return (window.SMT_I18N[currentLang] && window.SMT_I18N[currentLang][key]) || window.SMT_I18N.fr[key] || key;
  }

  function applyLanguage(lang) {
    if (!window.SMT_I18N[lang]) lang = 'fr';
    currentLang = lang;
    localStorage.setItem('smt_dz_lang', lang);

    const htmlEl = document.documentElement;
    htmlEl.lang = lang === 'ar' ? 'ar-DZ' : (lang === 'en' ? 'en' : 'fr-DZ');
    htmlEl.dir = lang === 'ar' ? 'rtl' : 'ltr';

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t(key)) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (t(key)) el.setAttribute('placeholder', t(key));
    });

    window.SMTLeads.populateWilayaSelects();
    renderCatalogs();
    renderVideos();
    updateWhatsAppFloat();
  }

  function updateWhatsAppFloat() {
    const waFloat = document.querySelector('.wa-float');
    if (!waFloat) return;
    const msg = currentLang === 'ar'
      ? 'السلام عليكم SMT الجزائر، أرغب في الاستفسار وطلب فاتورة أولية PPI 2027.'
      : (currentLang === 'en'
        ? 'Hello SMT Algeria (SISC), I would like to inquire about SMT equipment / PPI 2027 Proforma.'
        : 'Bonjour SMT Algérie (SISC), je souhaite obtenir des renseignements techniques ou une facture proforma PPI 2027.');
    waFloat.href = 'https://wa.me/' + window.SMT_CONFIG.whatsappNumber + '?text=' + encodeURIComponent(msg);
  }

  function buildProductCard(p) {
    const name = p.name[currentLang] || p.name.fr;
    const cat = p.catLabel[currentLang] || p.catLabel.fr;
    const desc = p.desc[currentLang] || p.desc.fr;
    const specs = p.specs[currentLang] || p.specs.fr;
    const specsHtml = specs.map((row) => '<li><span>' + row[0] + '</span><strong>' + row[1] + '</strong></li>').join('');

    const mediaClass = 'product-card__media' + (p.mediaFit === 'cover' ? ' product-card__media--cover' : '');
    return (
      '<article class="product-card" data-category="' + p.category + '">' +
        '<div class="' + mediaClass + '">' +
          '<img src="' + p.image + '" alt="' + name + '" loading="lazy">' +
          '<span class="product-card__badge">' + p.badge + '</span>' +
        '</div>' +
        '<div class="product-card__body">' +
          '<div class="product-card__cat">' + cat + '</div>' +
          '<h3 class="product-card__title">' + name + '</h3>' +
          '<p class="product-card__desc">' + desc + '</p>' +
          '<ul class="product-specs">' + specsHtml + '</ul>' +
          '<div class="product-card__note">' + t('no_price_note') + '</div>' +
          '<div class="product-card__actions">' +
            '<button type="button" class="btn btn--outline btn--sm js-open-pdf" data-pdf="' + p.pdf + '" data-machine="' + name.replace(/"/g, '&quot;') + '">' + t('btn_pdf') + '</button>' +
            '<button type="button" class="btn btn--primary btn--sm js-open-ppi" data-machine="' + name.replace(/"/g, '&quot;') + '">' + t('btn_ppi') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderCatalogs() {
    document.querySelectorAll('[data-catalog-grid]').forEach((grid) => {
      const fixedScope = grid.getAttribute('data-catalog-scope') || 'all';
      const items = window.SMT_PRODUCTS.filter((p) => {
        if (fixedScope === 'dust' && !['dust-ms', 'dust-msp', 'dust-central', 'briquette-shredder', 'piping'].includes(p.category)) return false;
        if (fixedScope === 'compressor' && p.category !== 'compressor') return false;
        if (fixedScope === 'all' && currentFilter !== 'all' && p.category !== currentFilter) return false;
        if (currentSearch) {
          const hay = (p.name.fr + ' ' + p.name.ar + ' ' + p.name.en + ' ' + p.desc.fr + ' ' + p.badge + ' ' + JSON.stringify(p.specs.fr)).toLowerCase();
          if (hay.indexOf(currentSearch.toLowerCase()) === -1) return false;
        }
        return true;
      });
      grid.innerHTML = items.map(buildProductCard).join('');
    });
  }

  function renderVideos() {
    document.querySelectorAll('[data-video-grid]').forEach((grid) => {
      grid.innerHTML = window.SMT_VIDEOS.map((v) => {
        const title = v.title[currentLang] || v.title.fr;
        const desc = v.desc[currentLang] || v.desc.fr;
        const tags = (v.tags[currentLang] || v.tags.fr).map((tg) => '<span class="video-tag">' + tg + '</span>').join('');
        const player = v.type === 'youtube'
          ? '<iframe src="https://www.youtube.com/embed/' + v.youtubeId + '" title="' + title + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>'
          : '<video controls playsinline preload="metadata" poster="' + v.poster + '"><source src="' + v.src + '" type="video/mp4">Votre navigateur ne supporte pas la lecture vidéo HTML5.</video>';
        return (
          '<article class="video-card">' +
            '<div class="video-card__player">' + player + '</div>' +
            '<div class="video-card__body">' +
              '<h3>' + title + '</h3>' +
              '<p>' + desc + '</p>' +
              '<div class="video-tags">' + tags + '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    });
  }

  function injectModals() {
    if (document.getElementById('pdfGateModal')) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<div class="modal-backdrop" id="pdfGateModal" aria-hidden="true">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="pdfModalTitle">' +
          '<div class="modal-head">' +
            '<div><h3 id="pdfModalTitle" data-i18n="modal_pdf_title">Télécharger la Fiche Technique PDF</h3><p data-i18n="modal_pdf_sub">Renseignez vos coordonnées pour débloquer immédiatement le PDF officiel.</p></div>' +
            '<button type="button" class="modal-close" data-close-modal aria-label="Fermer">&times;</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="pdfGateForm">' +
              '<input type="text" name="website" class="hp-field" tabindex="-1" autocomplete="off">' +
              '<input type="hidden" name="requestType" value="Fiche Technique PDF">' +
              '<div class="form-grid">' +
                '<div class="form-group"><label data-i18n="lbl_company">Raison sociale / Usine *</label><input type="text" name="company" required placeholder="Ex: SARL Bois & Meubles"></div>' +
                '<div class="form-group"><label data-i18n="lbl_name">Nom & Prénom *</label><input type="text" name="fullName" required></div>' +
                '<div class="form-group"><label data-i18n="lbl_wilaya">Wilaya *</label><select name="wilaya" required></select></div>' +
                '<div class="form-group"><label data-i18n="lbl_phone">Téléphone / WhatsApp *</label><input type="tel" name="phone" required placeholder="+213 5XX XX XX XX"></div>' +
                '<div class="form-group form-group--full"><label data-i18n="lbl_email">Email professionnel *</label><input type="email" name="email" required placeholder="nom@entreprise.dz"></div>' +
                '<div class="form-group form-group--full"><label data-i18n="lbl_machine">Machine / Gamme souhaitée *</label><input type="text" name="machine" id="pdfMachineInput" required></div>' +
              '</div>' +
              '<button type="submit" class="btn btn--primary btn--block" data-i18n="btn_submit_pdf">Valider et télécharger le PDF</button>' +
            '</form>' +
            '<div class="form-feedback" aria-live="polite"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-backdrop" id="ppiQuickModal" aria-hidden="true">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="ppiModalTitle">' +
          '<div class="modal-head">' +
            '<div><h3 id="ppiModalTitle" data-i18n="modal_ppi_title">Demande Rapide de Devis / Facture Proforma (PPI 2027)</h3><p data-i18n="modal_ppi_sub">Réponse technique et proforma export sous 24 à 48h ouvrées.</p></div>' +
            '<button type="button" class="modal-close" data-close-modal aria-label="Fermer">&times;</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<form id="ppiQuickForm">' +
              '<input type="text" name="website" class="hp-field" tabindex="-1" autocomplete="off">' +
              '<input type="hidden" name="requestType" value="Devis / Facture Proforma PPI 2027">' +
              '<div class="form-grid">' +
                '<div class="form-group"><label data-i18n="lbl_company">Raison sociale / Usine *</label><input type="text" name="company" required></div>' +
                '<div class="form-group"><label data-i18n="lbl_name">Nom & Prénom *</label><input type="text" name="fullName" required></div>' +
                '<div class="form-group"><label data-i18n="lbl_wilaya">Wilaya *</label><select name="wilaya" required></select></div>' +
                '<div class="form-group"><label data-i18n="lbl_phone">Téléphone / WhatsApp *</label><input type="tel" name="phone" required placeholder="+213 5XX XX XX XX"></div>' +
                '<div class="form-group form-group--full"><label data-i18n="lbl_email">Email professionnel *</label><input type="email" name="email" required></div>' +
                '<div class="form-group form-group--full"><label data-i18n="lbl_machine">Machine / Gamme souhaitée *</label><input type="text" name="machine" id="ppiMachineInput" required></div>' +
                '<div class="form-group form-group--full"><label data-i18n="lbl_message">Besoins techniques</label><textarea name="message" rows="3"></textarea></div>' +
              '</div>' +
              '<button type="submit" class="btn btn--primary btn--block" data-i18n="btn_submit_ppi">Envoyer ma demande de Proforma</button>' +
            '</form>' +
            '<div class="form-feedback" aria-live="polite"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrapper);

    document.getElementById('pdfGateForm').addEventListener('submit', function (e) {
      e.preventDefault();
      window.SMTLeads.handleFormSubmit(this, { requestType: 'Fiche Technique PDF', pdfUrl: activePdfUrl });
    });

    document.getElementById('ppiQuickForm').addEventListener('submit', function (e) {
      e.preventDefault();
      window.SMTLeads.handleFormSubmit(this, { requestType: 'Devis / Facture Proforma PPI 2027' });
    });
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    const fb = modal.querySelector('.form-feedback');
    if (fb) fb.classList.remove('show');
    const form = modal.querySelector('form');
    if (form) window.SMTLeads.prefillForm(form);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    injectModals();

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });

    const navToggle = document.querySelector('.nav-toggle');
    const mainNav = document.querySelector('.main-nav');
    if (navToggle && mainNav) navToggle.addEventListener('click', () => mainNav.classList.toggle('open'));

    document.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.dataset.filter || 'all';
        renderCatalogs();
      });
    });

    const searchInput = document.getElementById('catalogSearch');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        currentSearch = e.target.value.trim();
        renderCatalogs();
      });
    }

    document.addEventListener('click', function (e) {
      const pdfBtn = e.target.closest('.js-open-pdf');
      if (pdfBtn) {
        e.preventDefault();
        activePdfUrl = pdfBtn.getAttribute('data-pdf') || 'assets/docs/SMT-Catalogue-General-Algerie.pdf';
        document.getElementById('pdfMachineInput').value = pdfBtn.getAttribute('data-machine') || 'Catalogue Général SMT';
        openModal('pdfGateModal');
        return;
      }

      const ppiBtn = e.target.closest('.js-open-ppi');
      if (ppiBtn) {
        e.preventDefault();
        document.getElementById('ppiMachineInput').value = ppiBtn.getAttribute('data-machine') || 'Équipement SMT (PPI 2027)';
        openModal('ppiQuickModal');
        return;
      }

      if (e.target.closest('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) {
        closeAllModals();
      }
    });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllModals(); });

    document.querySelectorAll('form[data-smt-page-form]').forEach((form) => {
      window.SMTLeads.prefillForm(form);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        window.SMTLeads.handleFormSubmit(form, {
          requestType: form.getAttribute('data-smt-page-form') || 'Devis / Facture Proforma PPI 2027'
        });
      });
    });

    applyLanguage(currentLang);
  });
})();
