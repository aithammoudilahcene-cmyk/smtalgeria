/**
 * SMT Algérie (www.smtalgeria.com) — Gestion des Leads (Google Sheets + PDF Gate + WhatsApp)
 * Après déploiement de scripts/google-apps-script-leads.gs, collez votre URL dans APPS_SCRIPT_URL.
 */

window.SMT_LEADS_CONFIG = {
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwaqquPrsSvn-AKn8K0Q-EYdfeptP0NPoaupPcFRFmPrBAeZ_Ypfhr6LnsMtvP0Qe2M/exec',
  STORAGE_KEY: 'smt_dz_visitor_profile_v1'
};

window.SMTLeads = (function () {
  function getLang() {
    return localStorage.getItem('smt_dz_lang') || 'fr';
  }

  function t(key) {
    const lang = getLang();
    return (window.SMT_I18N[lang] && window.SMT_I18N[lang][key]) || window.SMT_I18N.fr[key] || key;
  }

  function saveVisitorProfile(payload) {
    try {
      localStorage.setItem(window.SMT_LEADS_CONFIG.STORAGE_KEY, JSON.stringify({
        company: payload.company || '',
        fullName: payload.fullName || '',
        wilaya: payload.wilaya || '',
        email: payload.email || '',
        phone: payload.phone || ''
      }));
    } catch (e) {}
  }

  function loadVisitorProfile() {
    try {
      const raw = localStorage.getItem(window.SMT_LEADS_CONFIG.STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function prefillForm(form) {
    const profile = loadVisitorProfile();
    if (!profile || !form) return;
    ['company', 'fullName', 'wilaya', 'email', 'phone'].forEach((field) => {
      const el = form.querySelector('[name="' + field + '"]');
      if (el && !el.value && profile[field]) el.value = profile[field];
    });
  }

  function buildWhatsAppLink(payload) {
    const lang = getLang();
    let lines = [];
    if (lang === 'ar') {
      lines = [
        'السلام عليكم، أرجو تزويدي بعرض سعر / فاتورة أولية (PPI 2027) من SMT الجزائر :',
        '• نوع الطلب : ' + (payload.requestType || 'فاتورة أولية PPI 2027'),
        '• الشركة : ' + (payload.company || '-'),
        '• الاسم : ' + (payload.fullName || '-'),
        '• الولاية : ' + (payload.wilaya || '-'),
        '• البريد : ' + (payload.email || '-'),
        '• الهاتف : ' + (payload.phone || '-'),
        '• المعدات المطلوبة : ' + (payload.machine || '-')
      ];
    } else if (lang === 'en') {
      lines = [
        'Hello SMT Algeria (SISC), I would like to request technical documentation / Proforma Invoice (PPI 2027):',
        '• Request type: ' + (payload.requestType || 'Proforma PPI 2027'),
        '• Company: ' + (payload.company || '-'),
        '• Name: ' + (payload.fullName || '-'),
        '• Wilaya: ' + (payload.wilaya || '-'),
        '• Email: ' + (payload.email || '-'),
        '• Phone/WhatsApp: ' + (payload.phone || '-'),
        '• Equipment: ' + (payload.machine || '-')
      ];
    } else {
      lines = [
        'Bonjour SMT Algérie (SISC), je souhaite recevoir un devis / facture proforma (PPI 2027) :',
        '• Type : ' + (payload.requestType || 'Demande Devis / PPI 2027'),
        '• Raison sociale : ' + (payload.company || '-'),
        '• Contact : ' + (payload.fullName || '-'),
        '• Wilaya : ' + (payload.wilaya || '-'),
        '• Email : ' + (payload.email || '-'),
        '• Téléphone / WhatsApp : ' + (payload.phone || '-'),
        '• Machine souhaitée : ' + (payload.machine || '-')
      ];
    }
    if (payload.message) lines.push('• Détails : ' + payload.message);
    return 'https://wa.me/' + window.SMT_CONFIG.whatsappNumber + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  async function sendToGoogleSheets(payload) {
    const endpoint = window.SMT_LEADS_CONFIG.APPS_SCRIPT_URL;
    if (!endpoint || endpoint.indexOf('http') !== 0) {
      return { ok: true, mode: 'local-preview' };
    }
    const params = new URLSearchParams();
    Object.keys(payload).forEach((k) => params.append(k, payload[k] == null ? '' : String(payload[k])));
    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: params.toString()
      });
      return { ok: true, mode: 'sheets' };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function triggerPdfDownload(pdfUrl) {
    if (!pdfUrl) return;
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('download', pdfUrl.split('/').pop());
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function populateWilayaSelects() {
    const lang = getLang();
    const placeholder = t('opt_wilaya');
    document.querySelectorAll('select[name="wilaya"]').forEach((sel) => {
      const current = sel.value;
      sel.innerHTML = '';
      const def = document.createElement('option');
      def.value = '';
      def.textContent = placeholder;
      sel.appendChild(def);
      window.ALGERIA_WILAYAS.forEach((w) => {
        const opt = document.createElement('option');
        opt.value = w[0] + ' - ' + w[1];
        opt.textContent = lang === 'ar' ? (w[0] + ' - ' + w[2] + ' (' + w[1] + ')') : (w[0] + ' - ' + w[1]);
        sel.appendChild(opt);
      });
      if (current) sel.value = current;
    });
  }

  async function handleFormSubmit(form, options) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const feedback = form.parentElement.querySelector('.form-feedback');
    const origText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t('sending');
    }

    const fd = new FormData(form);
    const payload = {
      requestType: options.requestType || fd.get('requestType') || 'Demande Devis / PPI 2027',
      company: (fd.get('company') || '').trim(),
      fullName: (fd.get('fullName') || '').trim(),
      wilaya: (fd.get('wilaya') || '').trim(),
      email: (fd.get('email') || '').trim(),
      phone: (fd.get('phone') || '').trim(),
      machine: (fd.get('machine') || '').trim(),
      message: (fd.get('message') || '').trim(),
      pdfFile: options.pdfUrl || (fd.get('pdfFile') || ''),
      sourcePage: window.location.pathname || 'index.html',
      lang: getLang().toUpperCase(),
      website: (fd.get('website') || '').trim()
    };

    saveVisitorProfile(payload);
    await sendToGoogleSheets(payload);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }

    const waUrl = buildWhatsAppLink(payload);
    if (options.pdfUrl) triggerPdfDownload(options.pdfUrl);

    if (feedback) {
      const titleKey = options.pdfUrl ? 'pdf_ok_title' : 'ppi_ok_title';
      const msgKey = options.pdfUrl ? 'pdf_ok_msg' : 'ppi_ok_msg';
      let html = '<h4>' + t(titleKey) + '</h4><p>' + t(msgKey) + '</p><div class="form-feedback__actions">';
      if (options.pdfUrl) {
        html += '<a class="btn btn--primary btn--sm" href="' + options.pdfUrl + '" target="_blank" rel="noopener">' + t('btn_open_pdf') + '</a>';
      }
      html += '<a class="btn btn--accent btn--sm" href="' + waUrl + '" target="_blank" rel="noopener">' + t('btn_wa_confirm') + '</a>';
      html += '</div>';
      feedback.innerHTML = html;
      feedback.classList.add('show');
    }
  }

  return { populateWilayaSelects, prefillForm, handleFormSubmit, buildWhatsAppLink };
})();
