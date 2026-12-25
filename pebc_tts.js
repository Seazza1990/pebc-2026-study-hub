/* PEBC 2026 Smart English Pronunciation Engine (Offline-ready, zero external servers)
 * Auto-selects highest-quality Enhanced / Premium / Natural English voice (en-CA > en-US > en-GB),
 * expands pharmacy abbreviations & math symbols into clear spoken English, and stores user preferences.
 */
(function (global) {
  'use strict';

  var PREF_KEY = 'pebc2026_tts_pref_v1';
  var state = { voiceURI: '', rate: 0.9, activeBtn: null };

  try {
    var saved = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    if (saved && typeof saved === 'object') {
      if (typeof saved.voiceURI === 'string') state.voiceURI = saved.voiceURI;
      if (typeof saved.rate === 'number' && saved.rate >= 0.6 && saved.rate <= 1.3) state.rate = saved.rate;
    }
  } catch (_) {}

  function savePref() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ voiceURI: state.voiceURI, rate: state.rate })); } catch (_) {}
  }

  function cleanForSpeech(raw) {
    var t = String(raw || '');
    // Strip markdown / formatting noise
    t = t.replace(/`+/g, '').replace(/\*\*+/g, '').replace(/\[[^\]]*\]/g, ' ');
    t = t.replace(/[🔴🟡🟢⚠️✅❌📌💡🧩💊📖🎯🔥🧮🛡️🏠‹↻🔊⏹]/g, ' ');
    // Expand symbols & pharmacy shorthand into natural spoken English
    var pairs = [
      [/≥/g, ' greater than or equal to '],
      [/≤/g, ' less than or equal to '],
      [/>/g, ' greater than '],
      [/</g, ' less than '],
      [/%/g, ' percent '],
      [/±/g, ' plus or minus '],
      [/×/g, ' times '],
      [/÷/g, ' divided by '],
      [/→/g, ' to '],
      [/↔/g, ' and '],
      [/≠/g, ' does not equal '],
      [/µmol\/L|umol\/L/gi, ' micromoles per liter '],
      [/mmol\/L/gi, ' millimoles per liter '],
      [/mEq\/L/gi, ' milliequivalents per liter '],
      [/mL\/min/gi, ' milliliters per minute '],
      [/mL\/h/gi, ' milliliters per hour '],
      [/mg\/kg\/d(?:ay)?/gi, ' milligrams per kilogram per day '],
      [/mg\/kg/gi, ' milligrams per kilogram '],
      [/mg\/d(?:ay)?/gi, ' milligrams per day '],
      [/mcg\/d(?:ay)?/gi, ' micrograms per day '],
      [/\bmg\b/g, ' milligrams '],
      [/\bmcg\b/g, ' micrograms '],
      [/\bmL\b/g, ' milliliters '],
      [/\bkg\b/g, ' kilograms '],
      [/\bg\/L\b/g, ' grams per liter '],
      [/\bCrCl\b/g, ' creatinine clearance '],
      [/\beGFR\b/g, ' e G F R '],
      [/\bSCr\b/g, ' serum creatinine '],
      [/\bACEi\b/g, ' ACE inhibitor '],
      [/\bARB\b/g, ' A R B '],
      [/\bARNI\b/g, ' A R N I '],
      [/\bSGLT2i\b/g, ' S G L T 2 inhibitor '],
      [/\bGLP-1\b/g, ' G L P 1 '],
      [/\bDPP-4i\b/g, ' D P P 4 inhibitor '],
      [/\bNSAIDs?\b/g, ' N SAID '],
      [/\bDOACs?\b/g, ' doh-ack '],
      [/\bLMWH\b/g, ' low molecular weight heparin '],
      [/\bUFH\b/g, ' unfractionated heparin '],
      [/\bHFrEF\b/g, ' heart failure with reduced ejection fraction '],
      [/\bHFpEF\b/g, ' heart failure with preserved ejection fraction '],
      [/\bHTN\b/g, ' hypertension '],
      [/\bCKD\b/g, ' chronic kidney disease '],
      [/\bAKI\b/g, ' acute kidney injury '],
      [/\bCOPD\b/g, ' C O P D '],
      [/\bAERD\b/g, ' aspirin exacerbated respiratory disease '],
      [/\bUTI\b/g, ' U T I '],
      [/\bDKA\b/g, ' D K A '],
      [/\beDKA\b/g, ' euglycemic D K A '],
      [/\bQD\b/g, ' once daily '],
      [/\bBID\b/g, ' twice daily '],
      [/\bTID\b/g, ' three times daily '],
      [/\bQID\b/g, ' four times daily '],
      [/\bQHS\b/g, ' at bedtime '],
      [/\bq4h\b/gi, ' every 4 hours '],
      [/\bq6h\b/gi, ' every 6 hours '],
      [/\bq8h\b/gi, ' every 8 hours '],
      [/\bq12h\b/gi, ' every 12 hours '],
      [/\bPO\b/g, ' by mouth '],
      [/\bIV\b/g, ' intravenous '],
      [/\bIM\b/g, ' intramuscular '],
      [/\bSC\b/g, ' subcutaneous '],
      [/\bPRN\b/g, ' as needed '],
      [/\bCI\b/g, ' contraindicated '],
      [/\bw\/\s?/gi, ' with '],
      [/\bw\/o\s?/gi, ' without '],
      [/\byr?\b/g, ' years '],
      [/\bwks?\b/g, ' weeks '],
      [/\bmo\b/g, ' months '],
      [/\b(\d+)\s*d\b/g, ' $1 days '],
      [/\b(\d+)\s*h\b/g, ' $1 hours '],
      [/K\+/g, ' potassium '],
      [/Na\+/g, ' sodium '],
      [/Ca2\+/g, ' calcium '],
      [/Mg2\+/g, ' magnesium '],
      [/K⁺/g, ' potassium '],
      [/Na⁺/g, ' sodium '],
      [/Ca²⁺/g, ' calcium '],
      [/®|™/g, ''],
      [/&/g, ' and '],
    ];
    for (var i = 0; i < pairs.length; i++) t = t.replace(pairs[i][0], pairs[i][1]);
    return t.replace(/\s+/g, ' ').trim();
  }

  function scoreVoice(v) {
    var lang = (v.lang || '').toLowerCase();
    if (lang.indexOf('en') !== 0) return -1;
    var name = (v.name || '').toLowerCase();
    var s = 10;
    // Language preference (Canadian English first!)
    if (lang === 'en-ca') s += 30;
    else if (lang === 'en-us') s += 26;
    else if (lang === 'en-gb') s += 22;
    else s += 10;
    // Quality tier preference (Enhanced / Premium / Natural / Neural / Siri!)
    if (/premium|natural|neural|wavenet|studio/.test(name)) s += 80;
    else if (/enhanced|siri/.test(name)) s += 65;
    else if (/google us english|google uk english/.test(name)) s += 50;
    else if (/aria|jenny|guy|ava|allison|zoe|evan|nathan|samantha|karen|moira|daniel|serena|martha|nicky|aaron/.test(name)) s += 25;
    // Deprioritize novelty / compact robotic voices
    if (/espeak|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox/.test(name)) s -= 90;
    return s;
  }

  function getEnglishVoices() {
    if (!('speechSynthesis' in global)) return [];
    var all = global.speechSynthesis.getVoices() || [];
    return all
      .map(function (v) { return { v: v, s: scoreVoice(v) }; })
      .filter(function (x) { return x.s >= 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .map(function (x) { return x.v; });
  }

  function pickVoice() {
    var voices = getEnglishVoices();
    if (!voices.length) return null;
    if (state.voiceURI) {
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].voiceURI === state.voiceURI) return voices[i];
      }
    }
    return voices[0];
  }

  function resetBtn(btn) {
    if (!btn) return;
    btn.classList.remove('tts-playing');
    if (btn.dataset.origLabel) btn.textContent = btn.dataset.origLabel;
  }

  function stop() {
    if ('speechSynthesis' in global) {
      try { global.speechSynthesis.cancel(); } catch (_) {}
    }
    if (state.activeBtn) { resetBtn(state.activeBtn); state.activeBtn = null; }
  }

  function speak(rawText, btn) {
    if (!('speechSynthesis' in global)) {
      alert('المتصفح لا يدعم القراءة الصوتية — افتح التطبيق من Safari على الآيفون.');
      return;
    }
    // Toggle off if pressing the same button currently playing
    if (btn && state.activeBtn === btn && global.speechSynthesis.speaking) {
      stop();
      return;
    }
    stop();
    var text = cleanForSpeech(rawText);
    if (!text) return;

    var utter = new SpeechSynthesisUtterance(text);
    var v = pickVoice();
    if (v) { utter.voice = v; utter.lang = v.lang || 'en-CA'; }
    else { utter.lang = 'en-CA'; }
    utter.rate = state.rate || 0.9;
    utter.pitch = 1.0;

    if (btn) {
      if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent;
      btn.textContent = '⏹ إيقاف';
      btn.classList.add('tts-playing');
      state.activeBtn = btn;
    }
    utter.onend = function () { if (state.activeBtn === btn) { resetBtn(btn); state.activeBtn = null; } };
    utter.onerror = function () { if (state.activeBtn === btn) { resetBtn(btn); state.activeBtn = null; } };
    try {
      global.speechSynthesis.speak(utter);
    } catch (_) {
      resetBtn(btn);
      state.activeBtn = null;
    }
  }

  // Reusable Voice Settings Modal (clean iPhone-friendly bottom sheet)
  function ensureModalStyles() {
    if (document.getElementById('pebc-tts-css')) return;
    var st = document.createElement('style');
    st.id = 'pebc-tts-css';
    st.textContent = [
      '.tts-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;border:1px solid #0f4c81;background:#eef5fc;color:#0f4c81;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;line-height:1.3;}',
      '.tts-btn:active{transform:scale(.96);}',
      '.tts-btn.tts-playing{background:#b91c1c;border-color:#b91c1c;color:#fff;}',
      '#pebc-tts-modal{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.52);display:flex;align-items:flex-end;justify-content:center;padding:12px;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);}',
      '#pebc-tts-modal.hidden{display:none;}',
      '#pebc-tts-sheet{width:100%;max-width:520px;background:#fff;color:#132238;border-radius:22px;padding:18px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 20px 50px rgba(0,0,0,.28);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,sans-serif;}',
      '#pebc-tts-sheet select{width:100%;padding:10px;border-radius:12px;border:1px solid #cbd5e1;font-size:13.5px;background:#f8fafc;color:#132238;margin-top:4px;}',
      '.tts-spd-row{display:flex;gap:6px;margin-top:6px;}',
      '.tts-spd-btn{flex:1;padding:8px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;font-size:13px;cursor:pointer;color:#132238;}',
      '.tts-spd-btn.active{background:#0f4c81;border-color:#0f4c81;color:#fff;}',
      '.tts-tip{margin-top:12px;padding:10px 12px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;font-size:12.4px;line-height:1.7;direction:rtl;text-align:right;color:#78350f;}',
      '.tts-actions{display:flex;gap:8px;margin-top:14px;}',
      '.tts-act-btn{flex:1;padding:10px;border-radius:12px;border:1px solid #cbd5e1;background:#f1f5f9;font-weight:800;font-size:13.5px;cursor:pointer;color:#132238;}',
      '.tts-act-btn.pri{background:#0f4c81;border-color:#0f4c81;color:#fff;}',
    ].join('\n');
    document.head.appendChild(st);
  }

  function populateVoices(sel) {
    var voices = getEnglishVoices();
    var current = pickVoice();
    sel.innerHTML = '';
    if (!voices.length) {
      var o0 = document.createElement('option');
      o0.value = '';
      o0.textContent = 'Default iPhone English voice';
      sel.appendChild(o0);
      return;
    }
    voices.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.voiceURI;
      var q = /premium|natural|neural/i.test(v.name) ? ' ★ Studio' : (/enhanced|siri/i.test(v.name) ? ' ★ Enhanced' : '');
      o.textContent = v.name + ' (' + v.lang + ')' + q;
      if (current && v.voiceURI === current.voiceURI) o.selected = true;
      sel.appendChild(o);
    });
  }

  function openSettings() {
    ensureModalStyles();
    var modal = document.getElementById('pebc-tts-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pebc-tts-modal';
      modal.innerHTML =
        '<div id="pebc-tts-sheet">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<strong style="font-size:16px;">🔊 إعدادات الصوت الإنجليزي</strong>' +
            '<button type="button" id="tts-close-x" class="tts-btn">إغلاق</button>' +
          '</div>' +
          '<label style="font-size:12.5px;font-weight:700;display:block;direction:rtl;text-align:right;">اختار الصوت الإنجليزي (التطبيق بيختار أعلى جودة تلقائيًا):</label>' +
          '<select id="tts-voice-sel"></select>' +
          '<div style="font-size:12.5px;font-weight:700;margin-top:12px;direction:rtl;text-align:right;">سرعة القراءة (ممتازة لتحسين النطق):</div>' +
          '<div class="tts-spd-row">' +
            '<button type="button" class="tts-spd-btn" data-rate="0.75">0.75x بطيء</button>' +
            '<button type="button" class="tts-spd-btn" data-rate="0.9">0.9x واضح</button>' +
            '<button type="button" class="tts-spd-btn" data-rate="1">1.0x طبيعي</button>' +
          '</div>' +
          '<div class="tts-tip">' +
            '<strong>💡 سر مهم لصوت استوديو نقي مجانًا على الآيفون (أقوى بكتير من الصوت العادي!):</strong><br />' +
            'ادخل على <strong>Settings → Accessibility → Read &amp; Speak → Voices → English</strong> (في iOS 18 أو أقدم اسمها Spoken Content) ونزّل صوت <strong>Ava (Enhanced)</strong> أو <strong>Samantha (Enhanced)</strong> أو <strong>Karen (Enhanced)</strong> (أو Premium لو متاح). مجاني 100% ويشتغل بدون نت، وأول ما تنزله التطبيق هيختاره تلقائيًا!' +
          '</div>' +
          '<div class="tts-actions">' +
            '<button type="button" id="tts-test-btn" class="tts-act-btn pri">🔊 جرّب الصوت</button>' +
            '<button type="button" id="tts-stop-btn" class="tts-act-btn">⏹ إيقاف</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.add('hidden'); });
      document.getElementById('tts-close-x').addEventListener('click', function () { modal.classList.add('hidden'); });
      document.getElementById('tts-voice-sel').addEventListener('change', function (e) { state.voiceURI = e.target.value; savePref(); });
      modal.querySelectorAll('.tts-spd-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          state.rate = Number(b.dataset.rate);
          savePref();
          modal.querySelectorAll('.tts-spd-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        });
      });
      document.getElementById('tts-test-btn').addEventListener('click', function () {
        speak('Health Canada recommends stopping oral NSAIDs in patients with chronic kidney disease, hypertension, or heart failure. Check creatinine clearance before choosing metformin or nitrofurantoin.', this);
      });
      document.getElementById('tts-stop-btn').addEventListener('click', stop);
    }
    var sel = document.getElementById('tts-voice-sel');
    populateVoices(sel);
    modal.querySelectorAll('.tts-spd-btn').forEach(function (b) {
      b.classList.toggle('active', Math.abs(Number(b.dataset.rate) - state.rate) < 0.02);
    });
    modal.classList.remove('hidden');
  }

  ensureModalStyles();
  if ('speechSynthesis' in global && global.speechSynthesis.addEventListener) {
    try { global.speechSynthesis.addEventListener('voiceschanged', function () {
      var sel = document.getElementById('tts-voice-sel');
      if (sel) populateVoices(sel);
    }); } catch (_) {}
  }

  global.PEBC_TTS = { speak: speak, stop: stop, openSettings: openSettings, cleanForSpeech: cleanForSpeech };
})(window);
