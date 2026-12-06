(() => {
  'use strict';

  const QUESTIONS = window.DEMOL_QUESTIONS || [];
  const CONFIG = window.DEMOL_CONFIG || {};
  const $ = id => document.getElementById(id);
  const sections = ['start', 'photoStep', 'quiz', 'review', 'done'];
  let current = 0;
  let participantName = '';
  let photoDataUrl = '';
  let photoFileName = '';
  let verifiedAccessCode = '';
  const answers = Array(QUESTIONS.length).fill('');

  function show(id) {
    sections.forEach(section => $(section).classList.toggle('hidden', section !== id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setMessage(id, text, isError = true) {
    const el = $(id);
    el.textContent = text;
    el.classList.remove('hidden', 'error');
    if (isError) el.classList.add('error');
  }

  function saveCurrentAnswer() {
    const q = QUESTIONS[current];
    if (q.type === 'open') answers[current] = $('openAnswer').value.trim();
  }

  function renderQuestion() {
    const q = QUESTIONS[current];
    $('participantLabel').textContent = participantName;
    $('counter').textContent = `${current + 1} / ${QUESTIONS.length}`;
    $('bar').style.width = `${((current + 1) / QUESTIONS.length) * 100}%`;
    $('qno').textContent = `Vraag ${current + 1}`;
    $('question').textContent = q.vraag;
    $('options').replaceChildren();
    $('openWrap').classList.toggle('hidden', q.type !== 'open');
    $('openAnswer').value = q.type === 'open' ? answers[current] : '';
    $('quizMsg').classList.add('hidden');

    if (q.type === 'mc') {
      ['A', 'B', 'C', 'D'].filter(letter => q[letter] !== undefined).forEach(letter => {
        const label = document.createElement('label');
        label.className = `option${answers[current].startsWith(`${letter} — `) ? ' selected' : ''}`;
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'questionAnswer';
        input.value = letter;
        input.checked = answers[current].startsWith(`${letter} — `);
        const letterSpan = document.createElement('span');
        letterSpan.className = 'letter';
        letterSpan.textContent = `${letter}:`;
        const textSpan = document.createElement('span');
        textSpan.textContent = q[letter];
        input.addEventListener('change', () => {
          answers[current] = `${letter} — ${q[letter]}`;
          renderQuestion();
        });
        label.append(input, letterSpan, textSpan);
        $('options').appendChild(label);
      });
    }
    $('prev').disabled = current === 0;
    $('prev').style.opacity = current === 0 ? '.45' : '1';
    $('next').textContent = current === QUESTIONS.length - 1 ? 'Naar controle →' : 'Volgende →';
  }

  function buildReview() {
    const box = $('reviewText');
    box.replaceChildren();
    QUESTIONS.forEach((q, index) => {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = `${index + 1}. ${q.vraag}`;
      p.appendChild(strong);
      p.appendChild(document.createElement('br'));
      p.appendChild(document.createTextNode(answers[index]));
      box.appendChild(p);
    });
  }

  function makeRequestId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return `${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
  }

  function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  function jsonp(params, timeoutMs = 9000) {
    return new Promise((resolve, reject) => {
      const callbackName = `__demol_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      let finished = false;
      const cleanup = () => {
        if (finished) return;
        finished = true;
        delete window[callbackName];
        script.remove();
        clearTimeout(timeout);
      };
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('De Google-controle reageert niet. Controleer of het Apps Script gepubliceerd is.'));
      }, timeoutMs);
      window[callbackName] = result => { cleanup(); resolve(result); };
      script.onerror = () => {
        cleanup();
        reject(new Error('De Google-koppeling is tijdelijk niet bereikbaar.'));
      };
      const query = new URLSearchParams({ ...params, callback: callbackName, t: String(Date.now()) });
      script.src = `${CONFIG.googleScriptUrl}?${query.toString()}`;
      document.head.appendChild(script);
    });
  }

  async function postAndWait(payload, terminalStates, timeoutMs = 60000) {
    if (!CONFIG.googleScriptUrl || !CONFIG.googleScriptUrl.endsWith('/exec')) {
      throw new Error('De Google Apps Script-URL is nog niet ingevuld in config.js.');
    }
    await fetch(CONFIG.googleScriptUrl, {
      method: 'POST',
      mode: 'no-cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload)
    });

    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      try {
        const status = await jsonp({ status: payload.requestId });
        if (terminalStates.includes(status.state)) return status;
        if (status.state === 'error') throw new Error(status.message || 'Google kon het verzoek niet verwerken.');
      } catch (error) {
        if (error.message && !error.message.includes('Google-controle reageert niet')) throw error;
      }
      await delay(1200);
    }
    throw new Error('Google heeft nog geen bevestiging gegeven. Controleer de spreadsheet voordat je opnieuw probeert.');
  }

  async function verifyAccessCode(code) {
    const result = await postAndWait({
      action: 'verify',
      requestId: makeRequestId(),
      accessCode: code
    }, ['verified', 'invalid_code'], 30000);
    return result.state === 'verified';
  }

  async function sendToGoogle(payload) {
    payload.action = 'submit';
    return postAndWait(payload, ['success', 'saved_warning'], 60000);
  }

  $('photoInput').addEventListener('change', async () => {
    const file = $('photoInput').files && $('photoInput').files[0];
    $('photoPreview').classList.add('hidden');
    photoDataUrl = '';
    photoFileName = '';
    $('photoMsg').classList.add('hidden');
    if (!file) return;

    const acceptedPhotoTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!acceptedPhotoTypes.includes(file.type)) {
      setMessage('photoMsg', 'Gebruik een JPG-, PNG-, GIF- of WEBP-foto. HEIC-foto’s kun je eerst als JPG exporteren.');
      $('photoInput').value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage('photoMsg', 'De foto is groter dan 4 MB. Kies een kleinere foto.');
      $('photoInput').value = '';
      return;
    }

    $('photoContinueBtn').disabled = true;
    setMessage('photoMsg', 'Foto wordt ingeladen…', false);
    try {
      photoDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('De foto kon niet worden gelezen.'));
        reader.readAsDataURL(file);
      });
      photoFileName = file.name;
      $('photoPreview').src = photoDataUrl;
      $('photoPreview').classList.remove('hidden');
      $('photoMsg').classList.add('hidden');
    } catch (error) {
      photoDataUrl = '';
      photoFileName = '';
      setMessage('photoMsg', error.message);
    } finally {
      $('photoContinueBtn').disabled = false;
    }
  });

  $('startBtn').addEventListener('click', async () => {
    const button = $('startBtn');
    participantName = $('participantName').value.trim();
    const accessCode = $('accessCode').value.trim();
    $('startMsg').classList.add('hidden');
    if (!participantName) return setMessage('startMsg', 'Vul je naam in.');
    if (!/^\d{4}$/.test(accessCode)) return setMessage('startMsg', 'Vul de toegangscode van 4 cijfers in.');

    button.disabled = true;
    button.textContent = 'Code controleren…';
    try {
      const valid = await verifyAccessCode(accessCode);
      if (!valid) {
        verifiedAccessCode = '';
        setMessage('startMsg', 'De toegangscode is niet correct.');
        return;
      }
      verifiedAccessCode = accessCode;
      $('photoParticipant').textContent = `Bedankt, ${participantName}. Je code is juist. Voeg nu je foto toe en daarna start vraag 1.`;
      $('photoMsg').classList.add('hidden');
      show('photoStep');
    } catch (error) {
      verifiedAccessCode = '';
      setMessage('startMsg', error.message);
    } finally {
      button.disabled = false;
      button.textContent = 'Controleer code en verder →';
    }
  });

  $('backToStartBtn').addEventListener('click', () => {
    verifiedAccessCode = '';
    show('start');
  });

  $('photoContinueBtn').addEventListener('click', () => {
    $('photoMsg').classList.add('hidden');
    if (!photoDataUrl) return setMessage('photoMsg', 'Upload eerst een foto om verder te gaan.');
    if (!verifiedAccessCode) {
      show('start');
      return setMessage('startMsg', 'Controleer eerst opnieuw je toegangscode.');
    }
    current = 0;
    show('quiz');
    renderQuestion();
  });

  $('prev').addEventListener('click', () => {
    saveCurrentAnswer();
    if (current > 0) { current -= 1; renderQuestion(); }
  });

  $('next').addEventListener('click', () => {
    saveCurrentAnswer();
    if (!answers[current]) {
      return setMessage('quizMsg', QUESTIONS[current].type === 'open' ? 'Vul eerst je antwoord in.' : 'Kies eerst een antwoord.');
    }
    if (current < QUESTIONS.length - 1) {
      current += 1;
      renderQuestion();
    } else {
      buildReview();
      show('review');
    }
  });

  $('backBtn').addEventListener('click', () => {
    current = QUESTIONS.length - 1;
    show('quiz');
    renderQuestion();
  });

  $('submitBtn').addEventListener('click', async () => {
    const button = $('submitBtn');
    const msg = $('submitMsg');
    button.disabled = true;
    msg.className = 'msg';
    msg.textContent = 'Je antwoorden en foto worden opgeslagen…';
    msg.classList.remove('hidden');

    const payload = {
      requestId: makeRequestId(),
      accessCode: verifiedAccessCode,
      name: participantName,
      website: $('website').value.trim(),
      photo: { fileName: photoFileName, dataUrl: photoDataUrl },
      answers: QUESTIONS.map((q, index) => ({
        number: index + 1,
        type: q.type,
        question: q.vraag,
        answer: answers[index]
      }))
    };

    try {
      const result = await sendToGoogle(payload);
      $('doneText').textContent = result.state === 'saved_warning'
        ? 'Je antwoorden en foto zijn bewaard in Google Sheets en Google Drive. De automatische e-mail kon niet worden verzonden; de inzending is wel veilig opgeslagen.'
        : 'Je antwoorden en foto zijn bewaard. De organisator ontvangt automatisch een e-mail. Je kan deze pagina nu sluiten.';
      show('done');
    } catch (error) {
      console.error(error);
      msg.className = 'msg error';
      msg.textContent = `${error.message} Je antwoorden blijven voorlopig op deze pagina staan.`;
      button.disabled = false;
    }
  });

  if (QUESTIONS.length !== 30) {
    setMessage('startMsg', `Configuratiefout: er zijn ${QUESTIONS.length} vragen geladen in plaats van 30.`);
  }
})();
