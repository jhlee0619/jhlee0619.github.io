/**
 * EchoDeck Hybrid Studio-Grade TTS Engine (`tts.js`)
 *
 * Priority pipeline (configurable in Settings):
 * 1. Native iOS Bridge (if ever wrapped in WKWebView + mlalma/kokoro-ios)
 * 2. IndexedDB Persistent Audio Cache (instant + 100% offline replay)
 * 3. Remote OpenAI-compatible TTS Server (Kokoro-FastAPI / OpenAI TTS)
 * 4. Free Dictionary API Native American Studio MP3 (for single English words)
 * 5. Local Browser Kokoro-82M via kokoro-js (PC WebGPU/WASM, guarded on iOS Safari)
 * 6. Upgraded Web Speech API (prioritizing Natural / Premium / Enhanced neural voices)
 */
(function (global) {
  'use strict';

  const DB_NAME = 'echodeck_audio_cache_v1';
  const STORE_NAME = 'clips';

  const KOKORO_VOICES = [
    { id: 'af_heart', label: 'af_heart (미국 여성 · 최상급 추천 ❤️)' },
    { id: 'af_bella', label: 'af_bella (미국 여성 · 자연스럽고 따뜻함)' },
    { id: 'af_sarah', label: 'af_sarah (미국 여성 · 차분한 아나운서)' },
    { id: 'af_nicole', label: 'af_nicole (미국 여성 · 부드러운 톤)' },
    { id: 'af_sky', label: 'af_sky (미국 여성 · 밝고 또렷함)' },
    { id: 'am_michael', label: 'am_michael (미국 남성 · 자연스러운 회화)' },
    { id: 'am_adam', label: 'am_adam (미국 남성 · 중저음)' },
    { id: 'am_fenrir', label: 'am_fenrir (미국 남성 · 힘있는 톤)' },
    { id: 'bf_emma', label: 'bf_emma (영국 여성)' },
    { id: 'bm_george', label: 'bm_george (영국 남성)' }
  ];

  const OPENAI_VOICES = [
    { id: 'coral', label: 'coral (OpenAI · 매우 자연스러운 미국 여성)' },
    { id: 'nova', label: 'nova (OpenAI · 밝고 선명한 미국 여성)' },
    { id: 'sage', label: 'sage (OpenAI · 차분한 미국 여성)' },
    { id: 'alloy', label: 'alloy (OpenAI · 중립적)' },
    { id: 'echo', label: 'echo (OpenAI · 미국 남성)' },
    { id: 'shimmer', label: 'shimmer (OpenAI · 부드러운 여성)' }
  ];

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  // ==================== IndexedDB Audio Cache ====================
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!('indexedDB' in window)) return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function cacheGet(key) {
    const db = await openDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result ? req.result.blob : null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function cachePut(key, blob) {
    const db = await openDb();
    if (!db || !blob) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          key,
          blob,
          size: blob.size || 0,
          updatedAt: Date.now()
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function getCacheStats() {
    const db = await openDb();
    if (!db) return { count: 0, bytes: 0 };
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          const bytes = rows.reduce((sum, r) => sum + (r.size || (r.blob ? r.blob.size : 0)), 0);
          resolve({ count: rows.length, bytes });
        };
        req.onerror = () => resolve({ count: 0, bytes: 0 });
      } catch (_) {
        resolve({ count: 0, bytes: 0 });
      }
    });
  }

  async function clearCache() {
    const db = await openDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  // ==================== Audio Element Player (iOS Safari Safe) ====================
  const sharedAudio = new Audio();
  sharedAudio.preload = 'auto';
  sharedAudio.playsInline = true;
  let currentObjectUrl = null;
  let activeToken = 0;

  function stop() {
    activeToken++;
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch (_) {}
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function playBlob(blob, rate = 1.0, token, onEnd) {
    return new Promise((resolve, reject) => {
      if (token !== activeToken) return resolve(false);
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = null;
      }
      const url = URL.createObjectURL(blob);
      currentObjectUrl = url;
      sharedAudio.src = url;
      sharedAudio.playbackRate = Math.min(2.0, Math.max(0.5, Number(rate) || 1.0));

      const cleanup = () => {
        sharedAudio.onended = null;
        sharedAudio.onerror = null;
      };

      sharedAudio.onended = () => {
        cleanup();
        if (typeof onEnd === 'function') onEnd();
        resolve(true);
      };
      sharedAudio.onerror = (err) => {
        cleanup();
        reject(err || new Error('Audio playback failed'));
      };

      const p = sharedAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          cleanup();
          reject(err);
        });
      }
    });
  }

  // ==================== Free Dictionary Native MP3 ====================
  function isSingleWord(text) {
    const clean = text.trim();
    return /^[a-zA-Z][a-zA-Z'-]{0,30}$/.test(clean);
  }

  async function fetchDictionaryAudio(word) {
    const clean = word.trim().toLowerCase();
    const cacheKey = `dict|us|${clean}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return { blob: cached, source: '원어민 사전(캐시)' };

    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
    if (!res.ok) throw new Error('Dictionary entry not found');
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Invalid dictionary response');

    const audioUrls = [];
    for (const entry of data) {
      for (const p of entry.phonetics || []) {
        if (p && p.audio && typeof p.audio === 'string' && p.audio.trim()) {
          let u = p.audio.trim();
          if (u.startsWith('//')) u = 'https:' + u;
          audioUrls.push(u);
        }
      }
    }
    if (!audioUrls.length) throw new Error('No audio URL in dictionary');

    // Prioritize American English recordings (-us.mp3)
    audioUrls.sort((a, b) => {
      const aUs = /-us\.mp3/i.test(a) || /\/us\//i.test(a) ? 0 : 1;
      const bUs = /-us\.mp3/i.test(b) || /\/us\//i.test(b) ? 0 : 1;
      return aUs - bUs;
    });

    const audioRes = await fetch(audioUrls[0]);
    if (!audioRes.ok) throw new Error('Failed to fetch dictionary mp3');
    const blob = await audioRes.blob();
    if (!blob || blob.size < 200) throw new Error('Empty dictionary audio');

    await cachePut(cacheKey, blob);
    return { blob, source: '원어민 사전 MP3' };
  }

  // ==================== Remote Kokoro-FastAPI / OpenAI TTS ====================
  function normalizeEndpoint(rawUrl) {
    const u = (rawUrl || '').trim().replace(/\/+$/, '');
    if (!u) return '';
    if (/\/v1\/audio\/speech$/i.test(u)) return u;
    if (/\/v1$/i.test(u)) return `${u}/audio/speech`;
    return `${u}/v1/audio/speech`;
  }

  async function fetchRemoteTtsAudio(text, settings) {
    const endpoint = normalizeEndpoint(settings.remoteTtsUrl);
    if (!endpoint) throw new Error('No remote TTS URL configured');

    const model = (settings.remoteTtsModel || 'kokoro').trim();
    const voice = (settings.remoteTtsVoice || 'af_heart').trim();
    const cleanText = text.trim();
    const cacheKey = `remote|${model}|${voice}|${cleanText}`;

    const cached = await cacheGet(cacheKey);
    if (cached) return { blob: cached, source: `${model}(캐시)` };

    const headers = { 'Content-Type': 'application/json' };
    if (settings.remoteTtsKey && settings.remoteTtsKey.trim()) {
      headers['Authorization'] = `Bearer ${settings.remoteTtsKey.trim()}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model,
          input: cleanText,
          voice,
          response_format: 'mp3'
        })
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${errText.slice(0, 120)}`);
      }
      const blob = await res.blob();
      if (!blob || blob.size < 200) throw new Error('Empty TTS audio response');

      await cachePut(cacheKey, blob);
      return { blob, source: model === 'kokoro' ? 'Kokoro 서버' : 'AI TTS' };
    } finally {
      clearTimeout(timer);
    }
  }

  // ==================== Browser Local Kokoro-82M (kokoro-js, PC Only) ====================
  let kokoroInstance = null;
  let kokoroLoadingPromise = null;

  function encodeWavFromFloat32(samples, sampleRate = 24000) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  async function ensureLocalKokoro(onStatus) {
    if (kokoroInstance) return kokoroInstance;
    if (kokoroLoadingPromise) return kokoroLoadingPromise;

    kokoroLoadingPromise = (async () => {
      if (typeof onStatus === 'function') {
        onStatus('로컬 Kokoro-82M 모델 로딩 중 (~86MB, 최초 1회)...');
      }
      let mod;
      try {
        mod = await import('https://cdn.jsdelivr.net/npm/kokoro-js@latest/+esm');
      } catch (_) {
        mod = await import('https://esm.sh/kokoro-js');
      }
      const KokoroTTS = mod.KokoroTTS;
      if (!KokoroTTS) throw new Error('KokoroTTS export not found');

      let device = 'wasm';
      if (navigator.gpu) {
        try {
          const adapter = await navigator.gpu.requestAdapter();
          if (adapter) device = 'webgpu';
        } catch (_) {}
      }

      try {
        kokoroInstance = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
          dtype: device === 'webgpu' ? 'fp32' : 'q8',
          device
        });
      } catch (_) {
        // Fallback to q8 wasm if webgpu shader fails
        kokoroInstance = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
          dtype: 'q8',
          device: 'wasm'
        });
      }

      if (typeof onStatus === 'function') onStatus('로컬 Kokoro-82M 준비 완료!');
      return kokoroInstance;
    })().catch((err) => {
      kokoroLoadingPromise = null;
      throw err;
    });

    return kokoroLoadingPromise;
  }

  async function generateLocalKokoroAudio(text, settings, onStatus) {
    const voice = (settings.localKokoroVoice || 'af_heart').trim();
    const cleanText = text.trim();
    const cacheKey = `kokoro-local|${voice}|${cleanText}`;

    const cached = await cacheGet(cacheKey);
    if (cached) return { blob: cached, source: 'Kokoro 로컬(캐시)' };

    const tts = await ensureLocalKokoro(onStatus);
    if (typeof onStatus === 'function') onStatus('Kokoro 음성 생성 중...');

    const audio = await tts.generate(cleanText, { voice });
    let blob = null;
    if (audio && typeof audio.toBlob === 'function') {
      blob = audio.toBlob();
    } else if (audio && typeof audio.toWav === 'function') {
      blob = new Blob([audio.toWav()], { type: 'audio/wav' });
    } else if (audio && audio.audio instanceof Float32Array) {
      blob = encodeWavFromFloat32(audio.audio, audio.sampling_rate || 24000);
    } else if (audio && audio.buffer) {
      blob = new Blob([audio.buffer], { type: 'audio/wav' });
    }
    if (!blob || blob.size < 200) throw new Error('Invalid local Kokoro audio');

    await cachePut(cacheKey, blob);
    return { blob, source: 'Kokoro-82M 로컬' };
  }

  // ==================== Upgraded Web Speech API Fallback ====================
  let availableVoices = [];

  function scoreVoice(v) {
    let score = 0;
    const name = v.name || '';
    const lang = v.lang || '';

    if (/^en[-_]US$/i.test(lang)) score += 100;
    else if (/^en[-_]/i.test(lang)) score += 40;
    else return -100;

    // Best cloud/neural voices first!
    if (/Natural/i.test(name)) score += 90;
    if (/Premium/i.test(name)) score += 85;
    if (/Enhanced/i.test(name)) score += 80;
    if (/Online/i.test(name)) score += 60;
    if (/Google US English/i.test(name)) score += 75;
    if (/(Aria|Jenny|Guy|Ava|Zoe|Samantha|Allison|Nicky|Aaron)/i.test(name)) score += 45;
    // Deprioritize robotic legacy SAPI voices
    if (/(David|Zira|Mark|Desktop)/i.test(name)) score -= 50;
    return score;
  }

  function loadBrowserVoices() {
    if (!('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    const enVoices = all.filter((v) => /^en[-_]/i.test(v.lang));
    enVoices.sort((a, b) => scoreVoice(b) - scoreVoice(a));
    availableVoices = enVoices.length ? enVoices : all;
    return availableVoices;
  }

  function speakWebSpeech(text, settings, customRate, token, onEnd) {
    return new Promise((resolve) => {
      if (token !== activeToken) return resolve(false);
      if (!('speechSynthesis' in window)) {
        if (typeof onEnd === 'function') onEnd();
        return resolve(false);
      }

      if (!availableVoices.length) loadBrowserVoices();
      let voice = null;
      if (settings.ttsVoice) {
        voice = availableVoices.find((v) => v.name === settings.ttsVoice) || null;
      }
      if (!voice) voice = availableVoices[0] || null;

      try {
        window.speechSynthesis.cancel();
      } catch (_) {}

      const utter = new SpeechSynthesisUtterance(text);
      if (voice) utter.voice = voice;
      utter.lang = (voice && voice.lang) || 'en-US';
      utter.rate = Number(customRate || settings.ttsRate || 1.0);
      utter.pitch = 1.0;

      const done = () => {
        if (typeof onEnd === 'function') onEnd();
        resolve(true);
      };
      utter.onend = done;
      utter.onerror = done;

      setTimeout(() => {
        if (token !== activeToken) return resolve(false);
        try {
          window.speechSynthesis.speak(utter);
        } catch (_) {
          done();
        }
      }, 45);
    });
  }

  // ==================== Unified Speak Entrypoint ====================
  async function speak(text, settings, options = {}) {
    const clean = (text || '').trim();
    if (!clean) return { ok: false, source: '' };

    stop();
    const token = activeToken;
    const rate = Number(options.rate || settings.ttsRate || 1.0);
    const onEnd = options.onEnd;
    const onStatus = options.onStatus;

    // 0. Native iOS mlalma/kokoro-ios WKWebView bridge (future-proof)
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.kokoroTTS) {
      try {
        window.webkit.messageHandlers.kokoroTTS.postMessage({
          text: clean,
          voice: settings.remoteTtsVoice || 'af_heart',
          speed: rate
        });
        return { ok: true, source: 'Kokoro-iOS 네이티브' };
      } catch (_) {}
    }

    const mode = settings.ttsEngine || 'auto';
    const hasRemote = !!(settings.remoteTtsUrl && settings.remoteTtsUrl.trim());
    const single = isSingleWord(clean);

    // 1. Remote Kokoro-FastAPI / OpenAI TTS
    if (hasRemote && (mode === 'auto' || mode === 'remote')) {
      try {
        if (typeof onStatus === 'function') onStatus('Kokoro/AI 음성 생성 중...');
        const { blob, source } = await fetchRemoteTtsAudio(clean, settings);
        await playBlob(blob, rate, token, onEnd);
        return { ok: true, source };
      } catch (err) {
        console.warn('Remote TTS failed, falling back:', err);
        if (mode === 'remote' && typeof onStatus === 'function') {
          onStatus(`원격 TTS 연결 실패(${err.message}) → 기본 음성으로 전환`);
        }
      }
    }

    // 2. Local Browser Kokoro-82M (PC only, or explicitly enabled)
    if (mode === 'kokoro-local' || (mode === 'auto' && settings.enableLocalKokoro && !isIOS)) {
      if (isIOS && mode === 'kokoro-local') {
        if (typeof onStatus === 'function') {
          onStatus('iOS Safari 메모리 제한으로 로컬 Kokoro 대신 원어민 사전/기본 음성을 사용합니다.');
        }
      } else {
        try {
          const { blob, source } = await generateLocalKokoroAudio(clean, settings, onStatus);
          await playBlob(blob, rate, token, onEnd);
          return { ok: true, source };
        } catch (err) {
          console.warn('Local Kokoro failed, falling back:', err);
          if (typeof onStatus === 'function') {
            onStatus('로컬 Kokoro 로드 실패 → 원어민 사전/기본 음성으로 전환');
          }
        }
      }
    }

    // 3. Free Dictionary Native American MP3 (for single words)
    if (single && (mode === 'auto' || mode === 'dictionary' || mode === 'kokoro-local' || mode === 'remote')) {
      try {
        const { blob, source } = await fetchDictionaryAudio(clean);
        await playBlob(blob, rate, token, onEnd);
        return { ok: true, source };
      } catch (_) {
        // Silently fall through to neural browser speech
      }
    }

    // 4. Upgraded Web Speech fallback
    await speakWebSpeech(clean, settings, rate, token, onEnd);
    return { ok: true, source: '기기 기본 음성' };
  }

  // Pre-cache a list of texts (words & examples) into IndexedDB while on Wi-Fi
  async function preCacheTexts(items, settings, onProgress) {
    const hasRemote = !!(settings.remoteTtsUrl && settings.remoteTtsUrl.trim());
    let done = 0;
    let cachedNow = 0;
    const total = items.length;

    for (const item of items) {
      const clean = (item || '').trim();
      done++;
      if (!clean) continue;
      try {
        if (hasRemote) {
          await fetchRemoteTtsAudio(clean, settings);
          cachedNow++;
        } else if (isSingleWord(clean)) {
          await fetchDictionaryAudio(clean);
          cachedNow++;
        }
      } catch (_) {}
      if (typeof onProgress === 'function') {
        onProgress({ done, total, cachedNow });
      }
    }
    return { total, cachedNow };
  }

  if ('speechSynthesis' in window) {
    loadBrowserVoices();
  }

  global.ECHO_TTS = {
    KOKORO_VOICES,
    OPENAI_VOICES,
    isIOS,
    speak,
    stop,
    loadBrowserVoices,
    getCacheStats,
    clearCache,
    preCacheTexts,
    normalizeEndpoint
  };
})(window);
