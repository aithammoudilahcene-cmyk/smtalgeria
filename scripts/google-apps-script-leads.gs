/**
 * SMT Algérie (www.smtalgeria.com) — Collecte automatique des leads (PDF & PPI 2027)
 * Intégrateur : SISC | Email officiel : contact@smtalgeria.com
 */

const CONFIG = {
  SHEET_NAME: 'Leads_SMT',
  NOTIFY_EMAIL: 'contact@smtalgeria.com',
  SITE_NAME: 'SMT Algérie — www.smtalgeria.com',
  TIMEZONE: 'Africa/Algiers'
};

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
    const headers = [
      'Date / Heure (Alger)',
      'Type de demande',
      'Raison sociale',
      'Nom & Prénom',
      'Wilaya',
      'Email',
      'Téléphone / WhatsApp',
      'Gamme / Machine souhaitée',
      'Détails techniques & Page source',
      'Statut suivi',
      'Langue'
    ];

    sheet.appendRow(headers);
    sheet.setFrozenRows(1);

    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange
      .setBackground('#0B4F8A')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 32);

    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Nouveau', 'PPI envoyée', 'En négociation', 'Confirmé', 'Clôturé'], true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange('J2:J1000').setDataValidation(statusRule);
  }

  return sheet;
}

function sanitizeCell_(value) {
  const str = String(value || '').trim();
  if (!str) return '';
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function buildWhatsAppUrl_(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('0')) {
    digits = '213' + digits.slice(1);
  }
  return 'https://wa.me/' + digits;
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: CONFIG.SITE_NAME }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    let data = {};
    if (e && e.parameter && Object.keys(e.parameter).length > 0) {
      data = e.parameter;
    } else if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }

    if (data.website && String(data.website).trim() !== '') {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, ignored: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const now = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
    const requestType = sanitizeCell_(data.requestType || 'Demande Devis / PPI 2027');
    const company     = sanitizeCell_(data.company || '');
    const fullName    = sanitizeCell_(data.fullName || '');
    const wilaya      = sanitizeCell_(data.wilaya || '');
    const email       = sanitizeCell_(data.email || '');
    const phoneRaw    = String(data.phone || '').trim();
    const phoneCell   = phoneRaw ? "'" + phoneRaw : '';
    const machine     = sanitizeCell_(data.machine || 'Non précisée');
    const details     = sanitizeCell_(
      [data.message, data.pdfFile ? 'PDF : ' + data.pdfFile : '', data.sourcePage ? 'Page : ' + data.sourcePage : '']
        .filter(Boolean)
        .join(' | ')
    );
    const lang        = sanitizeCell_((data.lang || 'FR').toUpperCase());

    const sheet = getOrCreateSheet_();
    sheet.appendRow([
      now,
      requestType,
      company,
      fullName,
      wilaya,
      email,
      phoneCell,
      machine,
      details,
      'Nouveau',
      lang
    ]);

    sendEmailNotification_({
      now,
      requestType,
      company: data.company || '-',
      fullName: data.fullName || '-',
      wilaya: data.wilaya || '-',
      email: data.email || '-',
      phone: phoneRaw || '-',
      machine: data.machine || 'Non précisée',
      details: details || '-',
      lang
    });

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function sendEmailNotification_(lead) {
  try {
    const waLink = buildWhatsAppUrl_(lead.phone);
    const subject = '[SMT Algérie] ' + lead.requestType + ' — ' + lead.company + ' (' + lead.wilaya + ')';

    const plainBody =
      'Nouvelle demande reçue depuis ' + CONFIG.SITE_NAME + '\n\n' +
      'Date (Alger) : ' + lead.now + '\n' +
      'Type : ' + lead.requestType + '\n' +
      'Raison sociale : ' + lead.company + '\n' +
      'Nom : ' + lead.fullName + '\n' +
      'Wilaya : ' + lead.wilaya + '\n' +
      'Email : ' + lead.email + '\n' +
      'Téléphone / WhatsApp : ' + lead.phone + '\n' +
      'Machine souhaitée : ' + lead.machine + '\n' +
      'Détails : ' + lead.details + '\n' +
      'Langue : ' + lead.lang + '\n' +
      (waLink ? 'Répondre sur WhatsApp : ' + waLink + '\n' : '');

    const htmlBody =
      '<div style="font-family:Arial,sans-serif;max-width:620px;border:1px solid #CBD5E1;border-radius:8px;overflow:hidden;">' +
        '<div style="background:#0B4F8A;color:#FFFFFF;padding:16px 20px;">' +
          '<h2 style="margin:0;font-size:18px;">SMT Algérie · Nouveau Lead (' + lead.requestType + ')</h2>' +
        '</div>' +
        '<div style="padding:20px;color:#1E293B;line-height:1.6;">' +
          '<table style="width:100%;border-collapse:collapse;">' +
            '<tr><td style="padding:6px 0;font-weight:bold;width:40%;">Raison sociale :</td><td>' + lead.company + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Contact :</td><td>' + lead.fullName + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Wilaya :</td><td>' + lead.wilaya + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Email :</td><td>' + lead.email + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Téléphone / WhatsApp :</td><td>' + lead.phone + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Machine souhaitée :</td><td style="color:#0B4F8A;font-weight:bold;">' + lead.machine + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Détails / Source :</td><td>' + lead.details + '</td></tr>' +
            '<tr><td style="padding:6px 0;font-weight:bold;">Date (Alger) :</td><td>' + lead.now + ' (' + lead.lang + ')</td></tr>' +
          '</table>' +
          (waLink
            ? '<p style="margin-top:20px;"><a href="' + waLink + '" style="display:inline-block;background:#0B4F8A;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold;">Contacter ce prospect sur WhatsApp</a></p>'
            : '') +
        '</div>' +
      '</div>';

    const options = {
      name: 'SMT Algérie — Portail Web',
      htmlBody: htmlBody
    };

    if (lead.email && lead.email.indexOf('@') > 0) {
      options.replyTo = lead.email;
    }

    MailApp.sendEmail(CONFIG.NOTIFY_EMAIL, subject, plainBody, options);
  } catch (mailErr) {
    Logger.log('Erreur notification email : ' + mailErr.message);
  }
}
