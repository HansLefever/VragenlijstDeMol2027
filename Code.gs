/**
 * De Mol 2027 - Google Sheets / Drive / Mail backend
 * Deploy as a Web App: Execute as you, access: Anyone.
 */
const ACCESS_CODE = '5594'; // Nieuwe willekeurige toegangscode
const ADMIN_EMAIL = 'VUL_HIER_JE_EMAILADRES_IN'; // Vervang dit door het e-mailadres waarop je inzendingen wilt ontvangen.
const SPREADSHEET_NAME = 'De Mol 2027 - Inzendingen';
const PHOTO_FOLDER_NAME = 'De Mol 2027 - Foto uploads';
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const RESPONSE_SHEET = 'Inzendingen';
const QUESTION_SHEET = 'Vragen';
const STATUS_PREFIX = 'demol_status_';

// Deze structuur volgt de definitieve Word-vragenlijst.
const QUESTIONS_META = [
  {type:'mc', question:'Je krijgt onverwacht een vrije dag. Wat doe je waarschijnlijk ?', A:'Sporten', B:'Uitslapen', C:'Afspreken met vrienden', D:'klusjes'},
  {type:'open', question:'Wat is de raarste gewoonte die je stiekem hebt?'},
  {type:'open', question:'Welk liedje zet jij op keihard in de auto als je alleen bent?'},
  {type:'mc', question:'Wat zou jij als mol vooral doen ?', A:'kleine foutjes maken', B:'de leiding nemen', C:'anderen aanduiden als de mol', D:'andere manipuleren'},
  {type:'open', question:'Noem 1 puntje van je bucketlijst dat je zeker in 2027 wilt doen.'},
  {type:'mc', question:'Als je als Mol een foutje maakt en bijna door de mand valt, hoe reageren ze dan?', A:'direct de aanval inzetten: "Waarom beschuldig jij mij? Jij doet zelf super vaag!"', B:'heel hard in de lach schieten en doen alsof het een grapje was.', C:'volledig bevriezen met een heel ongemakkelijke pokerface.', D:'de schuld direct afschuiven op de alcohol of de vermoeidheid van het afgelopen jaar.'},
  {type:'open', question:'Als je vanaf vandaag nog maar één gerecht de rest van je leven mag eten, wat is het?'},
  {type:'open', question:'Welke fobie of irrationele angst heb jij waar anderen om lachen?'},
  {type:'mc', question:'Je wint, 1.000.000 € ! Wat doe je ?', A:'Reizen', B:'investeren', C:'huis verbouwen', D:'familie of vrienden verwennen'},
  {type:'open', question:'Wanneer voel jij je op je allerbest en meest energieke momenten?'},
  {type:'open', question:'Wie denk je dat de mol zal zijn ?'},
  {type:'mc', question:'Aan welk soort opdrachten zou je het liefst deelnemen ?', A:'logica staat centraal', B:'snelheid belangrijk is', C:'samenwerken noodzakelijk is', D:'durf gevraagd wordt'},
  {type:'open', question:'Wat vind jij het moeilijkste aan \'volwassen zijn\'?'},
  {type:'open', question:'Wat is een droom of doel die je nog nooit aan iemand hebt verteld?'},
  {type:'mc', question:'Waarmee begint jouw ideale dag ?', A:'op snooze duwen', B:'koffie !', C:'e-mails nakijken', D:'socials nakijken (insta, fb)'},
  {type:'open', question:'Welke gebeurtenis uit je jeugd heeft jou het meeste gevormd tot wie je nu bent?'},
  {type:'open', question:'Waar ben jij op dit moment in je leven het meest dankbaar voor?'},
  {type:'mc', question:'Je bent 1 dag onzichtbaar, wat zou je doen ?', A:'mensen observeren', B:'grappen uit halen', C:'op avontuur gaan', D:'helemaal niets'},
  {type:'open', question:'Wat is iets waar je weleens onzeker over bent, maar wat je goed weet te verbergen?'},
  {type:'mc', question:'Hoe ontspan je het liefst ?', A:'een boek lezen', B:'wandelen', C:'TV of serie kijken', D:'een relaxeren warm badje nemen'},
  {type:'open', question:'Wie van deze vriendengroep zou volgens jou de meest meedogenloze Mol zijn en waarom?'},
  {type:'open', question:'Wat is de grootste leugen die je het afgelopen jaar met een stalen gezicht hebt verteld?'},
  {type:'mc', question:'Als je nu ter plekke een gekke improvisatie-opdracht moet doen (zoals praten met een Frans accent tot middernacht), hoe lang hou je dat vol voor je door de mand valt?', A:'een paar minuten', B:'een uurtje', C:'½ dag', D:'een hele dag, no problem'},
  {type:'open', question:'Wat is jouw grootste guilty pleasure ?'},
  {type:'open', question:'Wat is de grootste miskoop  die je ooit hebt gedaan?'},
  {type:'open', question:'Wat is iets waar je opvallend goed in bent, maar wat niet iedereen van jou weet ?'},
  {type:'open', question:'Noem 1 goed voornemen dat je wil doen in 2027'},
  {type:'open', question:'Wat is het meest belachelijke gerucht dat je over jezelf zou kunnen verspreiden dat we tóch zouden geloven?'},
  {type:'mc', question:'Je mag 1 superkracht kiezen. Welke ?', A:'vliegen', B:'onzichtbaar zijn', C:'gedachten lezen', D:'tijd stil zetten'},
  {type:'mc', question:'Wil je de mol zijn ?', A:'ja', B:'nee'}
];

function setup() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty('SPREADSHEET_ID');
  let spreadsheet;
  if (spreadsheetId) {
    try { spreadsheet = SpreadsheetApp.openById(spreadsheetId); }
    catch (err) { spreadsheet = null; }
  }
  if (!spreadsheet) {
    spreadsheet = SpreadsheetApp.create(SPREADSHEET_NAME);
    props.setProperty('SPREADSHEET_ID', spreadsheet.getId());
  }

  let responseSheet = spreadsheet.getSheetByName(RESPONSE_SHEET);
  if (!responseSheet) {
    const first = spreadsheet.getSheets()[0];
    if (first && first.getLastRow() === 0) {
      first.setName(RESPONSE_SHEET);
      responseSheet = first;
    } else {
      responseSheet = spreadsheet.insertSheet(RESPONSE_SHEET);
    }
  }
  const responseHeaders = ['Inzendings-ID', 'Ingediend op', 'Naam', 'Foto in Google Drive']
    .concat(QUESTIONS_META.map((q, i) => `${String(i + 1).padStart(2, '0')}. ${q.question}`));
  responseSheet.getRange(1, 1, 1, responseHeaders.length).setValues([responseHeaders]);
  responseSheet.setFrozenRows(1);
  responseSheet.getRange(1, 1, 1, responseHeaders.length)
    .setFontWeight('bold').setWrap(true).setBackground('#254734').setFontColor('#FFFFFF');
  responseSheet.getRange('B:B').setNumberFormat('dd-mm-yyyy hh:mm');
  responseSheet.getRange(1, 1, Math.max(responseSheet.getLastRow(), 1), responseHeaders.length).setVerticalAlignment('top');
  responseSheet.setColumnWidth(1, 210);
  responseSheet.setColumnWidth(2, 150);
  responseSheet.setColumnWidth(3, 180);
  responseSheet.setColumnWidth(4, 240);
  responseSheet.setFrozenColumns(3);

  let questionSheet = spreadsheet.getSheetByName(QUESTION_SHEET);
  if (!questionSheet) questionSheet = spreadsheet.insertSheet(QUESTION_SHEET);
  const questionRows = [['Nr.', 'Type', 'Vraag', 'Antwoord A', 'Antwoord B', 'Antwoord C', 'Antwoord D']];
  QUESTIONS_META.forEach((q, i) => questionRows.push([i + 1, q.type === 'mc' ? 'Meerkeuze' : 'Open vraag', q.question, q.A || '', q.B || '', q.C || '', q.D || '']));
  questionSheet.clearContents();
  questionSheet.getRange(1, 1, questionRows.length, 7).setValues(questionRows);
  questionSheet.setFrozenRows(1);
  questionSheet.getRange(1, 1, 1, 7)
    .setFontWeight('bold').setBackground('#254734').setFontColor('#FFFFFF');
  questionSheet.setColumnWidth(1, 55);
  questionSheet.setColumnWidth(2, 110);
  questionSheet.setColumnWidth(3, 550);
  questionSheet.setColumnWidths(4, 4, 260);
  questionSheet.getDataRange().setWrap(true);

  let folderId = props.getProperty('PHOTO_FOLDER_ID');
  let folder;
  if (folderId) {
    try { folder = DriveApp.getFolderById(folderId); }
    catch (err) { folder = null; }
  }
  if (!folder) {
    folder = DriveApp.createFolder(PHOTO_FOLDER_NAME);
    props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  }

  Logger.log('Setup voltooid. Spreadsheet: ' + spreadsheet.getUrl());
  Logger.log('Foto-map: ' + folder.getUrl());
  Logger.log('Vul ADMIN_EMAIL bovenaan Code.gs in vóór je de webapp publiceert.');
  return { spreadsheetUrl: spreadsheet.getUrl(), photoFolderUrl: folder.getUrl() };
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.status) {
    const statusText = CacheService.getScriptCache().get(STATUS_PREFIX + String(p.status));
    const status = statusText ? JSON.parse(statusText) : { state: 'pending' };
    return jsonp_(p.callback, status);
  }
  return ContentService.createTextOutput('De Mol 2027 - endpoint actief.');
}

function doPost(e) {
  let requestId = '';
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Geen gegevens ontvangen.');
    const payload = JSON.parse(e.postData.contents);
    requestId = String(payload.requestId || '').slice(0, 100);
    if (!requestId) throw new Error('Ontbrekend aanvraag-ID.');

    // Controleer de code via POST, zodat de code niet in de URL terechtkomt.
    if (payload.action === 'verify') {
      const valid = constantTimeEquals_(String(payload.accessCode || ''), ACCESS_CODE);
      setStatus_(requestId, { state: valid ? 'verified' : 'invalid_code' });
      return ContentService.createTextOutput('ok');
    }

    if (payload.action !== 'submit') throw new Error('Onbekend verzoek.');
    if (payload.website) throw new Error('Inzending geweigerd.'); // verborgen anti-spamveld
    if (!constantTimeEquals_(String(payload.accessCode || ''), ACCESS_CODE)) throw new Error('De toegangscode is niet correct.');
    if (!String(payload.name || '').trim()) throw new Error('Naam ontbreekt.');
    if (!Array.isArray(payload.answers) || payload.answers.length !== QUESTIONS_META.length) throw new Error('Het aantal antwoorden klopt niet.');
    payload.answers.forEach((a, i) => {
      const expected = QUESTIONS_META[i];
      if (!a || Number(a.number) !== i + 1 || a.type !== expected.type || a.question !== expected.question) {
        throw new Error(`De gegevens van vraag ${i + 1} kloppen niet. Vernieuw de vragenlijst en probeer opnieuw.`);
      }
      const answer = String(a.answer || '').trim();
      if (!answer) throw new Error(`Vraag ${i + 1} is niet ingevuld.`);
      if (answer.length > 4000) throw new Error(`Het antwoord op vraag ${i + 1} is te lang.`);
      if (expected.type === 'mc') {
        const validChoices = ['A', 'B', 'C', 'D']
          .filter(letter => expected[letter] !== undefined)
          .map(letter => `${letter} — ${expected[letter]}`);
        if (validChoices.indexOf(answer) === -1) throw new Error(`Ongeldig antwoord bij vraag ${i + 1}.`);
      }
    });

    const lock = LockService.getScriptLock();
    let photoResult;
    lock.waitLock(20000);
    try {
      const ss = getSpreadsheet_();
      const sheet = ss.getSheetByName(RESPONSE_SHEET);
      const existing = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1)
        .createTextFinder(requestId).matchEntireCell(true).findNext();
      if (existing) {
        setStatus_(requestId, { state: 'success', duplicate: true });
        return ContentService.createTextOutput('ok');
      }

      photoResult = savePhoto_(payload.photo, String(payload.name).trim());
      const answers = payload.answers.map(a => safeSheetValue_(String(a.answer || '').trim()));
      const row = [requestId, new Date(), safeSheetValue_(String(payload.name).trim()), photoResult.url].concat(answers);
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    // Verstuur de e-mail buiten de spreadsheet-lock, zodat gelijktijdige
    // inzendingen niet onnodig op elkaar moeten wachten.
    let emailState = 'success';
    try {
      sendNotification_(payload, photoResult);
    } catch (mailError) {
      console.error('E-mail niet verzonden: ' + mailError.message);
      emailState = 'saved_warning';
    }
    setStatus_(requestId, { state: emailState });
    return ContentService.createTextOutput('ok');
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    if (requestId) setStatus_(requestId, { state: 'error', message: err.message || 'Onbekende fout.' });
    return ContentService.createTextOutput('error');
  }
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Spreadsheet niet ingesteld. Voer eerst setup() uit.');
  return SpreadsheetApp.openById(id);
}

function savePhoto_(photo, participantName) {
  if (!photo || !photo.dataUrl) throw new Error('Er werd geen foto meegestuurd.');
  const match = String(photo.dataUrl).match(/^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error('De foto heeft een ongeldig formaat. Gebruik JPG, PNG, GIF of WEBP.');
  const bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('De foto is groter dan 4 MB.');
  const mimeType = match[1];
  const extension = mimeType.split('/')[1].replace('jpeg', 'jpg');
  const safeName = participantName.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_').slice(0, 50) || 'deelnemer';
  const blob = Utilities.newBlob(bytes, mimeType, `${safeName}_${new Date().getTime()}.${extension}`);
  const folderId = PropertiesService.getScriptProperties().getProperty('PHOTO_FOLDER_ID');
  if (!folderId) throw new Error('Foto-map niet ingesteld. Voer eerst setup() uit.');
  const file = DriveApp.getFolderById(folderId).createFile(blob);
  return { file: file, url: file.getUrl(), blob: blob };
}

function sendNotification_(payload, photoResult) {
  if (!ADMIN_EMAIL || ADMIN_EMAIL.indexOf('@') < 1 || ADMIN_EMAIL.indexOf('VUL_HIER') === 0) {
    throw new Error('Vul eerst je e-mailadres in bij ADMIN_EMAIL bovenaan Code.gs.');
  }
  const name = String(payload.name).trim();
  const subject = `De Mol 2027 - nieuwe vragenlijst van ${name}`;
  const lines = [
    'Nieuwe inzending voor De Mol 2027',
    '',
    'Naam: ' + name,
    'Foto in Google Drive: ' + photoResult.url,
    '',
    'ANTWOORDEN'
  ];
  payload.answers.forEach((a, i) => {
    lines.push('', `${i + 1}. ${a.question || QUESTIONS_META[i].question}`, String(a.answer || ''));
  });
  const htmlAnswers = payload.answers.map((a, i) =>
    `<tr><td style="padding:8px;border-bottom:1px solid #ddd;vertical-align:top"><b>${i + 1}. ${escapeHtml_(a.question || QUESTIONS_META[i].question)}</b><br>${escapeHtml_(a.answer || '')}</td></tr>`
  ).join('');
  const htmlBody = `<div style="font-family:Arial,sans-serif;color:#172117"><h2>Nieuwe inzending - De Mol 2027</h2><p><b>Naam:</b> ${escapeHtml_(name)}<br><b>Foto:</b> <a href="${escapeHtml_(photoResult.url)}">Open foto in Google Drive</a></p><h3>Antwoorden</h3><table style="border-collapse:collapse;width:100%">${htmlAnswers}</table></div>`;
  const options = { name: 'De Mol 2027', htmlBody: htmlBody, attachments: [photoResult.blob] };
  MailApp.sendEmail(ADMIN_EMAIL, subject, lines.join('\n'), options);
}

function setStatus_(requestId, status) {
  if (!requestId) return;
  CacheService.getScriptCache().put(STATUS_PREFIX + requestId, JSON.stringify(status), 1800);
}

function jsonp_(callback, data) {
  const safeCallback = String(callback || '');
  if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(safeCallback)) {
    return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(`${safeCallback}(${JSON.stringify(data)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function constantTimeEquals_(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

function safeSheetValue_(value) {
  // Keep participant text as plain text, never as a spreadsheet formula.
  return /^[=+@\-]/.test(value) ? "'" + value : value;
}

function escapeHtml_(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
