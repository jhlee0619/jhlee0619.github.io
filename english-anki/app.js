/**
 * EchoDeck — Main Application Controller
 * iOS-optimized PWA with SM-2 SRS, American TTS, IPA/Tongue Twister trainer,
 * Bulk CSV/ChatGPT Importer, Heatmap Stats, and JSON/CSV Backup.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'echodeck_state_v1';
  const DATA = window.ECHO_DATA;
  const SRS = window.SRS;
  const TTS = window.ECHO_TTS;

  // ==================== Helpers ====================
  function todayKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fallback below */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  // ==================== State Management ====================
  function createDefaultState() {
    return {
      version: 1,
      decks: DATA.DEFAULT_DECKS.map((d) => Object.assign({}, d)),
      cards: DATA.STARTER_CARDS.map((c) =>
        Object.assign({}, c, {
          createdAt: Date.now(),
          srs: SRS.createInitialSrs()
        })
      ),
      settings: {
        dailyGoal: 30,
        dailyNewLimit: 20,
        dailyReviewLimit: 100,
        ttsEngine: 'auto',
        remoteTtsUrl: '',
        remoteTtsModel: 'kokoro',
        remoteTtsVoice: 'af_heart',
        remoteTtsKey: '',
        enableLocalKokoro: false,
        localKokoroVoice: 'af_heart',
        ttsVoice: '',
        ttsRate: 1.0,
        autoSpeakWord: false,
        autoSpeakExample: false,
        theme: 'system',
        dismissInstallBanner: false
      },
      dailyLog: {
        // 'YYYY-MM-DD': { reviewed: 0, newCount: 0, reviewCount: 0, correct: 0 }
      },
      twisterLog: {
        // id: { count: 0, lastDoneDate: 'YYYY-MM-DD' }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        version: 1,
        decks: Array.isArray(parsed.decks) && parsed.decks.length ? parsed.decks : def.decks,
        cards: Array.isArray(parsed.cards) ? parsed.cards.map((c) => ({
          ...c,
          srs: Object.assign(SRS.createInitialSrs(), c.srs || {})
        })) : def.cards,
        settings: Object.assign({}, def.settings, parsed.settings || {}),
        dailyLog: parsed.dailyLog || {},
        twisterLog: parsed.twisterLog || {}
      };
    } catch (err) {
      console.warn('Failed to parse saved state, resetting to defaults:', err);
      return createDefaultState();
    }
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast('저장 공간이 부족합니다. JSON 백업을 권장합니다.');
    }
  }

  function getTodayStats() {
    const key = todayKey();
    if (!state.dailyLog[key]) {
      state.dailyLog[key] = { reviewed: 0, newCount: 0, reviewCount: 0, correct: 0 };
    }
    return state.dailyLog[key];
  }

  // ==================== Runtime UI State ====================
  let activeTab = 'home';
  let activeStudyDeck = 'all';
  let extraNewBonus = 0;
  let currentCard = null;
  let isAnswerShown = false;
  let undoStack = [];
  let selectedIpa = DATA.IPA_GUIDES[0].symbol;
  let seqPlaying = false;
  let seqTimer = null;

  // ==================== Theme ====================
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    const mode = state.settings.theme || 'system';
    const isDark = mode === 'dark' || (mode === 'system' && darkMedia.matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const icon = document.getElementById('themeIcon');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0B1120' : '#4F46E5');
  }

  darkMedia.addEventListener('change', () => {
    if (state.settings.theme === 'system') applyTheme();
  });

  // ==================== Hybrid Studio TTS Integration ====================
  function populateVoiceSelect() {
    const sel = document.getElementById('setVoice');
    if (sel) {
      const voices = TTS.loadBrowserVoices();
      const saved = state.settings.ttsVoice || '';
      sel.innerHTML = `<option value="">자동 선택 (Natural / Premium 최우선)</option>`;
      for (const v of voices) {
        const opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = `${v.name} (${v.lang})`;
        if (v.name === saved) opt.selected = true;
        sel.appendChild(opt);
      }
    }

    const remoteSel = document.getElementById('setRemoteTtsVoice');
    if (remoteSel) {
      const savedRemote = state.settings.remoteTtsVoice || 'af_heart';
      remoteSel.innerHTML = '';
      const addGroup = (label, list) => {
        const og = document.createElement('optgroup');
        og.label = label;
        list.forEach((item) => {
          const o = document.createElement('option');
          o.value = item.id;
          o.textContent = item.label;
          if (item.id === savedRemote) o.selected = true;
          og.appendChild(o);
        });
        remoteSel.appendChild(og);
      };
      addGroup('Kokoro-82M 공식 원어민 보이스', TTS.KOKORO_VOICES);
      addGroup('OpenAI TTS 보이스', TTS.OPENAI_VOICES);
    }
  }

  function stopSpeaking() {
    seqPlaying = false;
    clearTimeout(seqTimer);
    TTS.stop();
  }

  function speakText(text, customRate, onEnd) {
    if (!text) return;
    TTS.speak(text, state.settings, {
      rate: customRate,
      onEnd,
      onStatus: (msg) => showToast(msg)
    }).then(() => {
      if (activeTab === 'settings') refreshAudioCacheStats();
    });
  }

  async function refreshAudioCacheStats() {
    const el = document.getElementById('ttsCacheStats');
    if (!el) return;
    const stats = await TTS.getCacheStats();
    const mb = (stats.bytes / (1024 * 1024)).toFixed(2);
    el.textContent = `저장됨: ${stats.count}개 (${mb} MB)`;
  }

  if ('speechSynthesis' in window) {
    TTS.loadBrowserVoices();
    window.speechSynthesis.onvoiceschanged = populateVoiceSelect;
  }

  // ==================== Navigation ====================
  const TAB_TITLES = {
    home: ['EchoDeck', '과학적 영어 SRS 암기'],
    study: ['집중 학습', 'Active Recall + 간격 반복'],
    pronounce: ['발음 훈련', 'IPA · 텅 트위스터 · 프롬프트'],
    library: ['내 단어장', '카드 관리 및 대량 가져오기'],
    settings: ['설정 & 백업', '루틴 · TTS · Google Drive 백업']
  };

  function switchTab(tab) {
    if (tab !== 'pronounce') stopSpeaking();
    activeTab = tab;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${tab}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.tab-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    const [t, sub] = TAB_TITLES[tab] || TAB_TITLES.home;
    document.getElementById('headerTitle').textContent = t;
    document.getElementById('headerSubtitle').textContent = sub;

    if (tab === 'home') renderHome();
    else if (tab === 'study') renderStudy();
    else if (tab === 'pronounce') renderPronounce();
    else if (tab === 'library') renderLibrary();
    else if (tab === 'settings') renderSettings();

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== Home / Dashboard Rendering ====================
  function computeStreak() {
    let streak = 0;
    const d = new Date();
    const todayLog = state.dailyLog[todayKey(d)];
    if (!todayLog || todayLog.reviewed <= 0) {
      // Check starting from yesterday so active streak isn't lost before today's session
      d.setDate(d.getDate() - 1);
    }
    while (true) {
      const k = todayKey(d);
      const entry = state.dailyLog[k];
      if (entry && entry.reviewed > 0) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function renderHome() {
    const today = getTodayStats();
    const effectiveSettings = {
      ...state.settings,
      dailyNewLimit: (state.settings.dailyNewLimit || 20) + extraNewBonus
    };
    const overall = SRS.getDeckSummary(state.cards, 'all', effectiveSettings, today);

    // iOS Safari install banner detection
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    const banner = document.getElementById('iosInstallBanner');
    if (isIOS && !isStandalone && !state.settings.dismissInstallBanner) {
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }

    // Hero metrics
    const goal = state.settings.dailyGoal || 30;
    document.getElementById('homeTodayDone').textContent = today.reviewed;
    document.getElementById('homeTodayGoal').textContent = goal;
    const pct = Math.min(100, Math.round((today.reviewed / Math.max(1, goal)) * 100));
    document.getElementById('homeGoalBar').style.width = `${pct}%`;
    document.getElementById('homeStreak').textContent = computeStreak();

    document.getElementById('homeDueNew').textContent = overall.dueNew;
    document.getElementById('homeDueLearn').textContent = overall.dueLearning;
    document.getElementById('homeDueReview').textContent = overall.dueReview;

    let totalRev = 0;
    let totalCorrect = 0;
    Object.values(state.dailyLog).forEach((entry) => {
      totalRev += entry.reviewed || 0;
      totalCorrect += entry.correct || 0;
    });
    document.getElementById('homeRetention').textContent =
      totalRev > 0 ? `${Math.round((totalCorrect / totalRev) * 100)}%` : '-';

    const totalDue = overall.dueNew + overall.dueLearning + overall.dueReview;
    const startBtn = document.getElementById('btnStartAllStudy');
    startBtn.textContent = totalDue > 0
      ? `오늘의 학습 시작하기 (${totalDue}장 남음)`
      : '오늘 학습 완료! 복습 화면 보기';

    // Decks list
    const deckListEl = document.getElementById('homeDeckList');
    deckListEl.innerHTML = '';
    for (const deck of state.decks) {
      const sum = SRS.getDeckSummary(state.cards, deck.id, effectiveSettings, today);
      const masteredPct = sum.total > 0 ? Math.round(((sum.youngCount + sum.matureCount) / sum.total) * 100) : 0;
      const el = document.createElement('div');
      el.className = 'deck-card';
      el.innerHTML = `
        <div class="deck-card-top">
          <div class="deck-title-wrap">
            <span class="deck-color-dot" style="background:${escapeHtml(deck.color || '#4F46E5')}"></span>
            <span class="deck-title">${escapeHtml(deck.name)}</span>
          </div>
          <div class="deck-counts">
            <span class="pill-new" title="신규">${sum.dueNew}</span>
            <span class="pill-learn" title="학습">${sum.dueLearning}</span>
            <span class="pill-review" title="복습">${sum.dueReview}</span>
          </div>
        </div>
        <p class="deck-desc">${escapeHtml(deck.description || '')} · 총 ${sum.total}장</p>
        <div class="progress-track">
          <div class="progress-fill" style="width:${masteredPct}%; background:${escapeHtml(deck.color || '#4F46E5')}"></div>
        </div>
      `;
      el.addEventListener('click', () => {
        activeStudyDeck = deck.id;
        switchTab('study');
      });
      deckListEl.appendChild(el);
    }

    // Maturity Bar
    document.getElementById('statTotalCards').textContent = `총 ${overall.total}장`;
    const bar = document.getElementById('maturityBar');
    const legend = document.getElementById('maturityLegend');
    const t = Math.max(1, overall.total);
    const segments = [
      { key: 'new', label: '신규', count: overall.newCount, cls: 'seg-new', color: 'var(--c-new)' },
      { key: 'learn', label: '학습 중', count: overall.learningCount, cls: 'seg-learn', color: 'var(--c-learn)' },
      { key: 'young', label: '복습 중', count: overall.youngCount, cls: 'seg-young', color: 'var(--c-review)' },
      { key: 'mature', label: '마스터 (21일+)', count: overall.matureCount, cls: 'seg-mature', color: 'var(--c-mature)' }
    ];
    bar.innerHTML = segments
      .map((s) => `<div class="stacked-seg ${s.cls}" style="width:${(s.count / t) * 100}%"></div>`)
      .join('');
    legend.innerHTML = segments
      .map(
        (s) => `
      <div class="legend-item">
        <span class="legend-left">
          <span class="legend-swatch" style="background:${s.color}"></span>
          <span>${s.label}</span>
        </span>
        <strong>${s.count}</strong>
      </div>`
      )
      .join('');

    // Heatmap (84 days = 12 weeks)
    document.getElementById('statTotalReviews').textContent = `누적 ${totalRev}회`;
    const heatEl = document.getElementById('heatmapGrid');
    heatEl.innerHTML = '';
    const todayDate = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - i);
      const k = todayKey(d);
      const cnt = (state.dailyLog[k] && state.dailyLog[k].reviewed) || 0;
      let lv = 'lv0';
      if (cnt >= 40) lv = 'lv4';
      else if (cnt >= 25) lv = 'lv3';
      else if (cnt >= 10) lv = 'lv2';
      else if (cnt >= 1) lv = 'lv1';
      const cell = document.createElement('div');
      cell.className = `heat-cell ${lv}`;
      cell.title = `${k}: ${cnt}카드 학습`;
      heatEl.appendChild(cell);
    }
  }

  // ==================== Study Tab ====================
  function populateDeckSelect(selectEl, includeAll, selectedVal) {
    selectEl.innerHTML = '';
    if (includeAll) {
      const opt = document.createElement('option');
      opt.value = 'all';
      opt.textContent = '전체 덱 통합';
      selectEl.appendChild(opt);
    }
    for (const d of state.decks) {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = d.name;
      selectEl.appendChild(opt);
    }
    if (selectedVal) selectEl.value = selectedVal;
  }

  function renderStudy() {
    const sel = document.getElementById('studyDeckSelect');
    populateDeckSelect(sel, true, activeStudyDeck);

    const today = getTodayStats();
    const effectiveSettings = {
      ...state.settings,
      dailyNewLimit: (state.settings.dailyNewLimit || 20) + extraNewBonus
    };

    const { queue, counts } = SRS.buildDailyQueue(
      state.cards,
      effectiveSettings,
      activeStudyDeck,
      today
    );

    document.getElementById('studyCntNew').textContent = counts.new;
    document.getElementById('studyCntLearn').textContent = counts.learning;
    document.getElementById('studyCntReview').textContent = counts.review;
    document.getElementById('btnStudyUndo').disabled = undoStack.length === 0;

    const goal = Math.max(1, state.settings.dailyGoal || 30);
    document.getElementById('studyProgressBar').style.width = `${Math.min(100, Math.round((today.reviewed / goal) * 100))}%`;

    // Sync speed chips
    document.querySelectorAll('.speed-chip').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.rate) === Number(state.settings.ttsRate));
    });

    const cardArea = document.getElementById('studyCardArea');
    const doneArea = document.getElementById('studyDoneArea');
    const actionArea = document.getElementById('studyActionArea');

    if (!queue.length) {
      currentCard = null;
      isAnswerShown = false;
      cardArea.classList.add('hidden');
      actionArea.classList.add('hidden');
      doneArea.classList.remove('hidden');
      document.getElementById('studyDoneMsg').textContent =
        `오늘 총 ${today.reviewed}장의 카드를 학습했습니다. 꾸준함이 원어민 귀와 입을 만듭니다!`;
      return;
    }

    cardArea.classList.remove('hidden');
    actionArea.classList.remove('hidden');
    doneArea.classList.add('hidden');

    currentCard = queue[0];
    isAnswerShown = false;

    const deck = state.decks.find((d) => d.id === currentCard.deckId);
    document.getElementById('fcDeckBadge').textContent = deck ? deck.name : '기본 덱';
    document.getElementById('fcPosBadge').textContent = currentCard.pos || '표현';

    const maturity = SRS.getCardMaturity(currentCard);
    const stateLabels = { new: '신규', learning: '학습 중', young: '복습', mature: '마스터' };
    const stateBadge = document.getElementById('fcStateBadge');
    stateBadge.textContent = stateLabels[maturity] || '신규';

    document.getElementById('fcWord').textContent = currentCard.word;
    document.getElementById('fcIpa').textContent = currentCard.ipa || '';

    document.getElementById('fcMeaning').textContent = currentCard.meaning || '';
    document.getElementById('fcExampleEn').textContent = currentCard.exampleEn || '예문이 등록되지 않았습니다.';
    document.getElementById('fcExampleKo').textContent = currentCard.exampleKo || '';

    const nuanceWrap = document.getElementById('fcNuanceWrap');
    if (currentCard.nuance) {
      nuanceWrap.classList.remove('hidden');
      document.getElementById('fcNuance').textContent = currentCard.nuance;
    } else {
      nuanceWrap.classList.add('hidden');
    }

    // IPA tags on card back
    const tagsWrap = document.getElementById('fcIpaTagsWrap');
    tagsWrap.innerHTML = '';
    if (Array.isArray(currentCard.ipaTags) && currentCard.ipaTags.length) {
      currentCard.ipaTags.forEach((sym) => {
        const b = document.createElement('button');
        b.className = 'ipa-pill-btn';
        b.textContent = `/${sym}/ 발음 연습 →`;
        b.addEventListener('click', () => {
          const match = DATA.IPA_GUIDES.find((g) => g.symbol === sym);
          if (match) selectedIpa = match.symbol;
          switchTab('pronounce');
          setPronounceSubtab('ipa');
        });
        tagsWrap.appendChild(b);
      });
    }

    // Hide back, show answer button
    document.getElementById('fcBack').classList.add('hidden');
    document.getElementById('fcTapHint').classList.remove('hidden');
    document.getElementById('btnShowAnswer').classList.remove('hidden');
    document.getElementById('ratingButtons').classList.add('hidden');

    // Update predicted next intervals
    const previews = SRS.previewIntervals(currentCard);
    document.getElementById('ivlAgain').textContent = previews.again;
    document.getElementById('ivlHard').textContent = previews.hard;
    document.getElementById('ivlGood').textContent = previews.good;
    document.getElementById('ivlEasy').textContent = previews.easy;

    if (state.settings.autoSpeakWord) {
      speakText(currentCard.word);
    }
  }

  function revealAnswer() {
    if (!currentCard || isAnswerShown) return;
    isAnswerShown = true;
    document.getElementById('fcBack').classList.remove('hidden');
    document.getElementById('fcTapHint').classList.add('hidden');
    document.getElementById('btnShowAnswer').classList.add('hidden');
    document.getElementById('ratingButtons').classList.remove('hidden');

    if (state.settings.autoSpeakExample && currentCard.exampleEn) {
      speakText(currentCard.exampleEn);
    }
  }

  function rateCurrentCard(rating) {
    if (!currentCard || !isAnswerShown) return;
    stopSpeaking();

    const idx = state.cards.findIndex((c) => c.id === currentCard.id);
    if (idx === -1) return;

    const today = getTodayStats();
    // Save snapshot for Undo
    undoStack.push({
      cardId: currentCard.id,
      prevSrs: JSON.parse(JSON.stringify(state.cards[idx].srs)),
      prevToday: JSON.parse(JSON.stringify(today)),
      dateKey: todayKey()
    });
    if (undoStack.length > 20) undoStack.shift();

    const result = SRS.scheduleCard(state.cards[idx], rating);
    state.cards[idx].srs = result.srs;

    today.reviewed += 1;
    if (result.isCorrect) today.correct += 1;
    if (result.wasNew) today.newCount += 1;
    if (result.wasReview) today.reviewCount += 1;

    saveState();
    renderStudy();
  }

  function undoLastRating() {
    if (!undoStack.length) return;
    const snap = undoStack.pop();
    const idx = state.cards.findIndex((c) => c.id === snap.cardId);
    if (idx !== -1) {
      state.cards[idx].srs = snap.prevSrs;
    }
    state.dailyLog[snap.dateKey] = snap.prevToday;
    saveState();
    showToast('방금 평가를 되돌렸습니다.');
    renderStudy();
  }

  // ==================== Pronunciation Tab ====================
  function setPronounceSubtab(name) {
    document.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.subtab === name);
    });
    document.querySelectorAll('.subtab').forEach((s) => {
      s.classList.toggle('active', s.id === `subtab-${name}`);
    });
  }

  function renderPronounce() {
    renderIpaGuide();
    renderTwisters();
    renderPrompts();
  }

  function renderIpaGuide() {
    const chipsEl = document.getElementById('ipaChipList');
    chipsEl.innerHTML = '';
    DATA.IPA_GUIDES.forEach((g) => {
      const btn = document.createElement('button');
      btn.className = `ipa-chip ${g.symbol === selectedIpa ? 'active' : ''}`;
      btn.textContent = `/${g.symbol}/`;
      btn.addEventListener('click', () => {
        stopSpeaking();
        selectedIpa = g.symbol;
        renderIpaGuide();
      });
      chipsEl.appendChild(btn);
    });

    const guide = DATA.IPA_GUIDES.find((g) => g.symbol === selectedIpa) || DATA.IPA_GUIDES[0];
    const myWords = state.cards.filter(
      (c) =>
        (Array.isArray(c.ipaTags) && c.ipaTags.includes(guide.symbol)) ||
        (c.ipa && c.ipa.includes(guide.symbol))
    );

    const allPracticeWords = Array.from(
      new Set([...myWords.map((c) => c.word), ...guide.words])
    );

    const detail = document.getElementById('ipaDetailCard');
    detail.innerHTML = `
      <div class="panel-head">
        <h3>/${escapeHtml(guide.symbol)}/ · ${escapeHtml(guide.name)}</h3>
        <button id="btnPlayAllIpaWords" class="btn-tts-sm">▶ 연속 듣기 (${allPracticeWords.length}개)</button>
      </div>
      <div class="fc-nuance-box" style="margin-bottom:12px;">
        <span class="field-label">👅 혀 · 입 모양 가이드</span>
        <p class="fc-nuance">${escapeHtml(guide.tip)}</p>
        <p class="muted-text" style="margin-top:6px;"><b>비교 연습:</b> ${escapeHtml(guide.contrast)}</p>
      </div>
      <span class="field-label">내 단어장 연동 단어 (${myWords.length}개)</span>
      <div class="ipa-word-grid" id="ipaMyWordsGrid">
        ${
          myWords.length
            ? myWords
                .map(
                  (c) =>
                    `<button class="word-speak-chip" data-speak="${escapeHtml(c.word)}">🔊 ${escapeHtml(c.word)} <span class="muted-text">${escapeHtml(c.meaning)}</span></button>`
                )
                .join('')
            : '<p class="muted-text">아직 이 발음 태그가 붙은 카드가 없습니다.</p>'
        }
      </div>
      <div style="margin-top:14px;">
        <span class="field-label">기본 연습 단어 (탭해서 미국식 발음 듣기)</span>
        <div class="ipa-word-grid" id="ipaBaseWordsGrid">
          ${guide.words
            .map((w) => `<button class="word-speak-chip" data-speak="${escapeHtml(w)}">🔊 ${escapeHtml(w)}</button>`)
            .join('')}
        </div>
      </div>
    `;

    detail.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        speakText(btn.dataset.speak);
      });
    });

    const playAllBtn = document.getElementById('btnPlayAllIpaWords');
    playAllBtn.addEventListener('click', () => {
      if (seqPlaying) {
        stopSpeaking();
        playAllBtn.textContent = `▶ 연속 듣기 (${allPracticeWords.length}개)`;
        return;
      }
      seqPlaying = true;
      playAllBtn.textContent = '⏹ 멈추기';
      let i = 0;
      const next = () => {
        if (!seqPlaying || i >= allPracticeWords.length) {
          seqPlaying = false;
          playAllBtn.textContent = `▶ 연속 듣기 (${allPracticeWords.length}개)`;
          return;
        }
        speakText(allPracticeWords[i++], state.settings.ttsRate, () => {
          seqTimer = setTimeout(next, 550);
        });
      };
      next();
    });
  }

  function renderTwisters() {
    const today = todayKey();
    let doneTodayCount = 0;
    Object.values(state.twisterLog).forEach((entry) => {
      if (entry && entry.lastDoneDate === today) doneTodayCount++;
    });
    document.getElementById('twisterDoneCount').textContent = doneTodayCount;

    const listEl = document.getElementById('twisterList');
    listEl.innerHTML = '';
    DATA.TONGUE_TWISTERS.forEach((tt) => {
      const log = state.twisterLog[tt.id] || { count: 0, lastDoneDate: null };
      const isDoneToday = log.lastDoneDate === today;

      const card = document.createElement('div');
      card.className = `twister-card ${isDoneToday ? 'done-today' : ''}`;
      card.innerHTML = `
        <div class="twister-head">
          <span class="badge badge-deck">${escapeHtml(tt.level)} · ${escapeHtml(tt.focus)}</span>
          <span class="muted-text">누적 ${log.count}회</span>
        </div>
        <p class="twister-text">${escapeHtml(tt.text)}</p>
        <p class="twister-tip">💡 ${escapeHtml(tt.tip)}</p>
        <div class="twister-actions">
          <button class="btn-tts-sm" data-tt-slow="${tt.id}">🐢 0.75x 듣기</button>
          <button class="btn-tts-sm" data-tt-norm="${tt.id}">🔊 1.0x 듣기</button>
          <button class="btn ${isDoneToday ? 'btn-secondary' : 'btn-primary'}" style="margin-left:auto; padding:6px 12px; font-size:12px;" data-tt-done="${tt.id}">
            ${isDoneToday ? '✅ 오늘 연습 완료 (+1)' : '연습 체크 (+1)'}
          </button>
        </div>
      `;

      card.querySelector('[data-tt-slow]').addEventListener('click', () => speakText(tt.text, 0.75));
      card.querySelector('[data-tt-norm]').addEventListener('click', () => speakText(tt.text, 1.0));
      card.querySelector('[data-tt-done]').addEventListener('click', () => {
        state.twisterLog[tt.id] = {
          count: (log.count || 0) + 1,
          lastDoneDate: today
        };
        saveState();
        showToast('텅 트위스터 연습 +1 기록되었습니다!');
        renderTwisters();
      });

      listEl.appendChild(card);
    });
  }

  function renderPrompts() {
    const wordVal = (document.getElementById('promptVarWord').value || '').trim();
    const ipaVal = (document.getElementById('promptVarIpa').value || '').trim();
    const listEl = document.getElementById('promptList');
    listEl.innerHTML = '';

    DATA.CHATGPT_PROMPTS.forEach((p) => {
      let text = p.template;
      if (wordVal) {
        text = text.replace(/\[궁금한 영단어를 여기다가 적어주세요\]/g, wordVal);
        text = text.replace(/\[여기에 원하는 주제나 단어 목록을 적어주세요\]/g, wordVal);
      }
      if (ipaVal) {
        text = text.replace(/\[연습할 발음기호를 여기다가 적어주세요\]/g, ipaVal);
      }

      const card = document.createElement('div');
      card.className = 'card-panel prompt-card';
      card.innerHTML = `
        <h3>${escapeHtml(p.title)}</h3>
        <p class="muted-text">${escapeHtml(p.desc)}</p>
        <pre>${escapeHtml(text)}</pre>
        <button class="btn btn-secondary btn-block">📋 프롬프트 복사하기</button>
      `;
      card.querySelector('button').addEventListener('click', async () => {
        const ok = await copyText(text);
        showToast(ok ? '클립보드에 복사되었습니다! ChatGPT에 붙여넣으세요.' : '복사에 실패했습니다.');
      });
      listEl.appendChild(card);
    });
  }

  // ==================== Library Tab ====================
  function renderLibrary() {
    const deckFilter = document.getElementById('libDeckFilter');
    const prevDeck = deckFilter.value || 'all';
    populateDeckSelect(deckFilter, true, prevDeck);

    const query = (document.getElementById('libSearch').value || '').trim().toLowerCase();
    const selectedDeck = deckFilter.value;
    const statusFilter = document.getElementById('libStatusFilter').value;

    const filtered = state.cards.filter((c) => {
      if (selectedDeck !== 'all' && c.deckId !== selectedDeck) return false;
      if (statusFilter !== 'all' && SRS.getCardMaturity(c) !== statusFilter) return false;
      if (query) {
        const hay = `${c.word} ${c.meaning} ${c.ipa || ''} ${c.exampleEn || ''} ${c.nuance || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    document.getElementById('libResultCount').textContent = `총 ${filtered.length}개 카드`;
    const listEl = document.getElementById('libCardList');
    listEl.innerHTML = '';

    if (!filtered.length) {
      listEl.innerHTML = `<div class="card-panel" style="text-align:center;"><p class="muted-text">조건에 맞는 카드가 없습니다.</p></div>`;
      return;
    }

    const stateLabels = {
      new: ['신규', 'pill-new'],
      learning: ['학습 중', 'pill-learn'],
      young: ['복습', 'pill-review'],
      mature: ['마스터', 'badge-deck']
    };

    filtered.forEach((c) => {
      const deck = state.decks.find((d) => d.id === c.deckId);
      const m = SRS.getCardMaturity(c);
      const [mLabel, mCls] = stateLabels[m] || stateLabels.new;

      const item = document.createElement('div');
      item.className = 'lib-card';
      item.innerHTML = `
        <div class="lib-card-top">
          <div>
            <span class="lib-word">${escapeHtml(c.word)}</span>
            <span class="lib-ipa">${escapeHtml(c.ipa || '')}</span>
          </div>
          <span class="badge ${mCls}">${mLabel}</span>
        </div>
        <p class="lib-meaning">${escapeHtml(c.meaning)}</p>
        ${c.exampleEn ? `<p class="lib-example">${escapeHtml(c.exampleEn)}</p>` : ''}
        <div class="lib-card-foot">
          <span class="muted-text">${escapeHtml(deck ? deck.name : '')}</span>
          <div class="lib-btn-group">
            <button class="btn-tts-sm" data-act="speak">🔊</button>
            <button class="btn-tts-sm" data-act="edit">수정</button>
            <button class="btn-tts-sm" style="color:var(--rate-again)" data-act="del">삭제</button>
          </div>
        </div>
      `;

      item.querySelector('[data-act="speak"]').addEventListener('click', () => speakText(c.word));
      item.querySelector('[data-act="edit"]').addEventListener('click', () => openCardModal(c));
      item.querySelector('[data-act="del"]').addEventListener('click', () => {
        if (!confirm(`"${c.word}" 카드를 삭제할까요?`)) return;
        state.cards = state.cards.filter((x) => x.id !== c.id);
        saveState();
        renderLibrary();
        showToast('카드를 삭제했습니다.');
      });

      listEl.appendChild(item);
    });
  }

  // ==================== Modals: Card / Deck / Bulk Import ====================
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function openCardModal(card = null) {
    populateDeckSelect(document.getElementById('cardDeck'), false, card ? card.deckId : state.decks[0].id);
    document.getElementById('modalCardTitle').textContent = card ? '카드 수정' : '새 카드 추가';
    document.getElementById('cardEditId').value = card ? card.id : '';
    document.getElementById('cardWord').value = card ? card.word : '';
    document.getElementById('cardPos').value = card ? (card.pos || '') : '';
    document.getElementById('cardIpa').value = card ? (card.ipa || '') : '';
    document.getElementById('cardIpaTags').value = card && Array.isArray(card.ipaTags) ? card.ipaTags.join(', ') : '';
    document.getElementById('cardMeaning').value = card ? card.meaning : '';
    document.getElementById('cardExampleEn').value = card ? (card.exampleEn || '') : '';
    document.getElementById('cardExampleKo').value = card ? (card.exampleKo || '') : '';
    document.getElementById('cardNuance').value = card ? (card.nuance || '') : '';
    openModal('modalCard');
  }

  function parseCsvLine(line, delimiter) {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur.trim());
    return result;
  }

  function parseBulkInput(rawText, targetDeckId) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return [];

    // Try JSON array first
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.cards) ? parsed.cards : []);
        return arr
          .filter((item) => item && item.word && item.meaning)
          .map((item) => ({
            id: uid('c'),
            deckId: targetDeckId,
            word: String(item.word).trim(),
            ipa: String(item.ipa || '').trim(),
            pos: String(item.pos || '').trim(),
            meaning: String(item.meaning).trim(),
            exampleEn: String(item.exampleEn || '').trim(),
            exampleKo: String(item.exampleKo || '').trim(),
            nuance: String(item.nuance || '').trim(),
            ipaTags: Array.isArray(item.ipaTags)
              ? item.ipaTags
              : String(item.ipaTags || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean),
            createdAt: Date.now(),
            srs: SRS.createInitialSrs()
          }));
      } catch (_) {}
    }

    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return [];

    // Detect delimiter from first non-empty line
    const sample = lines[0];
    let delimiter = '|';
    if (sample.includes('|')) delimiter = '|';
    else if (sample.includes('\t')) delimiter = '\t';
    else delimiter = ',';

    const cards = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i], delimiter);
      if (cols.length < 2) continue;

      // Skip header line
      const firstLower = cols[0].toLowerCase();
      if (i === 0 && (firstLower === 'word' || firstLower === '단어' || firstLower === '영단어')) {
        continue;
      }

      if (cols.length === 2) {
        cards.push({
          id: uid('c'),
          deckId: targetDeckId,
          word: cols[0],
          ipa: '',
          pos: '',
          meaning: cols[1],
          exampleEn: '',
          exampleKo: '',
          nuance: '',
          ipaTags: [],
          createdAt: Date.now(),
          srs: SRS.createInitialSrs()
        });
      } else if (cols.length === 3) {
        cards.push({
          id: uid('c'),
          deckId: targetDeckId,
          word: cols[0],
          ipa: '',
          pos: '',
          meaning: cols[1],
          exampleEn: cols[2],
          exampleKo: '',
          nuance: '',
          ipaTags: [],
          createdAt: Date.now(),
          srs: SRS.createInitialSrs()
        });
      } else {
        // Full format: word|ipa|pos|meaning|exampleEn|exampleKo|nuance|ipaTags
        cards.push({
          id: uid('c'),
          deckId: targetDeckId,
          word: cols[0] || '',
          ipa: cols[1] || '',
          pos: cols[2] || '',
          meaning: cols[3] || '',
          exampleEn: cols[4] || '',
          exampleKo: cols[5] || '',
          nuance: cols[6] || '',
          ipaTags: (cols[7] || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean),
          createdAt: Date.now(),
          srs: SRS.createInitialSrs()
        });
      }
    }

    return cards.filter((c) => c.word && c.meaning);
  }

  // ==================== Settings & Backup Tab ====================
  function renderSettings() {
    document.getElementById('setDailyGoal').value = state.settings.dailyGoal;
    document.getElementById('setDailyNew').value = state.settings.dailyNewLimit;
    document.getElementById('setDailyReview').value = state.settings.dailyReviewLimit;
    document.getElementById('setTtsEngine').value = state.settings.ttsEngine || 'auto';
    document.getElementById('setRemoteTtsUrl').value = state.settings.remoteTtsUrl || '';
    document.getElementById('setRemoteTtsModel').value = state.settings.remoteTtsModel || 'kokoro';
    document.getElementById('setRemoteTtsKey').value = state.settings.remoteTtsKey || '';
    document.getElementById('setEnableLocalKokoro').checked = !!state.settings.enableLocalKokoro;
    document.getElementById('setTtsRate').value = String(state.settings.ttsRate);
    document.getElementById('setAutoSpeakWord').checked = !!state.settings.autoSpeakWord;
    document.getElementById('setAutoSpeakExample').checked = !!state.settings.autoSpeakExample;
    document.getElementById('setTheme').value = state.settings.theme || 'system';
    populateVoiceSelect();
    refreshAudioCacheStats();
  }

  async function shareOrDownloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const file = new File([blob], filename, { type: mimeType });

    // On iPhone Safari / PWA, Web Share API lets the user save directly to Google Drive or Files app!
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'EchoDeck 백업 파일',
          text: 'Google Drive 또는 파일 앱에 저장하세요.',
          files: [file]
        });
        showToast('공유 시트에서 백업을 완료했습니다.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // Standard download fallback (PC & browsers without file share)
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${filename} 파일이 저장되었습니다.`);
  }

  function exportCsvForAnki() {
    const esc = (v = '') => `"${String(v).replace(/"/g, '""')}"`;
    const header = ['word', 'ipa', 'pos', 'meaning', 'exampleEn', 'exampleKo', 'nuance', 'deck', 'ipaTags'].join(',');
    const rows = state.cards.map((c) => {
      const deck = state.decks.find((d) => d.id === c.deckId);
      return [
        esc(c.word),
        esc(c.ipa),
        esc(c.pos),
        esc(c.meaning),
        esc(c.exampleEn),
        esc(c.exampleKo),
        esc(c.nuance),
        esc(deck ? deck.name : ''),
        esc((c.ipaTags || []).join(';'))
      ].join(',');
    });
    const csv = '\uFEFF' + [header, ...rows].join('\r\n');
    shareOrDownloadFile(csv, `echodeck-anki-${todayKey()}.csv`, 'text/csv;charset=utf-8');
  }

  // ==================== Event Bindings ====================
  function bindEvents() {
    // Bottom tab bar
    document.querySelectorAll('.tab-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Quick theme toggle
    document.getElementById('btnQuickTheme').addEventListener('click', () => {
      const curDark = document.documentElement.getAttribute('data-theme') === 'dark';
      state.settings.theme = curDark ? 'light' : 'dark';
      saveState();
      applyTheme();
      if (activeTab === 'settings') renderSettings();
    });

    // Home actions
    document.getElementById('btnDismissInstall').addEventListener('click', () => {
      state.settings.dismissInstallBanner = true;
      saveState();
      document.getElementById('iosInstallBanner').classList.add('hidden');
    });

    document.getElementById('btnStartAllStudy').addEventListener('click', () => {
      activeStudyDeck = 'all';
      switchTab('study');
    });

    document.getElementById('btnHomeAddDeck').addEventListener('click', () => openModal('modalDeck'));
    document.getElementById('btnLibAddDeck').addEventListener('click', () => openModal('modalDeck'));

    // Study actions
    document.getElementById('studyDeckSelect').addEventListener('change', (e) => {
      activeStudyDeck = e.target.value;
      renderStudy();
    });

    document.getElementById('flashcard').addEventListener('click', () => {
      if (!isAnswerShown) revealAnswer();
    });

    document.getElementById('btnShowAnswer').addEventListener('click', revealAnswer);

    document.querySelectorAll('.rate-btn').forEach((btn) => {
      btn.addEventListener('click', () => rateCurrentCard(btn.dataset.rating));
    });

    document.getElementById('btnStudyUndo').addEventListener('click', undoLastRating);

    document.getElementById('btnSpeakWord').addEventListener('click', () => {
      if (currentCard) speakText(currentCard.word);
    });

    document.getElementById('btnSpeakExample').addEventListener('click', () => {
      if (currentCard && currentCard.exampleEn) speakText(currentCard.exampleEn);
    });

    document.querySelectorAll('.speed-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.settings.ttsRate = Number(chip.dataset.rate);
        saveState();
        document.querySelectorAll('.speed-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        if (currentCard) speakText(currentCard.word);
      });
    });

    document.getElementById('btnExtraNew').addEventListener('click', () => {
      extraNewBonus += 10;
      renderStudy();
      showToast('오늘 신규 단어 한도가 +10장 늘어났습니다!');
    });

    document.getElementById('btnGoPronounce').addEventListener('click', () => {
      switchTab('pronounce');
      setPronounceSubtab('twister');
    });

    // Keyboard shortcuts (Desktop study UX)
    document.addEventListener('keydown', (e) => {
      if (activeTab !== 'study') return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (!isAnswerShown) revealAnswer();
        } else if (isAnswerShown && e.key === '1') {
          rateCurrentCard('again');
        } else if (isAnswerShown && e.key === '2') {
          rateCurrentCard('hard');
        } else if (isAnswerShown && e.key === '3') {
          rateCurrentCard('good');
        } else if (isAnswerShown && e.key === '4') {
          rateCurrentCard('easy');
        } else if (e.key.toLowerCase() === 'z') {
          undoLastRating();
        } else if (e.key.toLowerCase() === 'r' && currentCard) {
          speakText(isAnswerShown && currentCard.exampleEn ? currentCard.exampleEn : currentCard.word);
        }
      }
    });

    // Pronounce subtabs & live prompt vars
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeaking();
        setPronounceSubtab(btn.dataset.subtab);
      });
    });
    document.getElementById('promptVarWord').addEventListener('input', renderPrompts);
    document.getElementById('promptVarIpa').addEventListener('input', renderPrompts);

    // Library filters & actions
    document.getElementById('libSearch').addEventListener('input', renderLibrary);
    document.getElementById('libDeckFilter').addEventListener('change', renderLibrary);
    document.getElementById('libStatusFilter').addEventListener('change', renderLibrary);
    document.getElementById('btnAddCard').addEventListener('click', () => openCardModal(null));
    document.getElementById('btnOpenImport').addEventListener('click', () => {
      populateDeckSelect(document.getElementById('importDeck'), false, state.decks[0].id);
      document.getElementById('importPreviewBox').classList.add('hidden');
      openModal('modalImport');
    });

    // Card Form Submit
    document.getElementById('formCard').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('cardEditId').value;
      const payload = {
        deckId: document.getElementById('cardDeck').value,
        word: document.getElementById('cardWord').value.trim(),
        pos: document.getElementById('cardPos').value.trim(),
        ipa: document.getElementById('cardIpa').value.trim(),
        ipaTags: document
          .getElementById('cardIpaTags')
          .value.split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean),
        meaning: document.getElementById('cardMeaning').value.trim(),
        exampleEn: document.getElementById('cardExampleEn').value.trim(),
        exampleKo: document.getElementById('cardExampleKo').value.trim(),
        nuance: document.getElementById('cardNuance').value.trim()
      };

      if (!payload.word || !payload.meaning) return;

      if (editId) {
        const idx = state.cards.findIndex((c) => c.id === editId);
        if (idx !== -1) {
          state.cards[idx] = Object.assign({}, state.cards[idx], payload);
          showToast('카드를 수정했습니다.');
        }
      } else {
        state.cards.unshift({
          id: uid('c'),
          ...payload,
          createdAt: Date.now(),
          srs: SRS.createInitialSrs()
        });
        showToast('새 카드를 추가했습니다!');
      }
      saveState();
      closeModal('modalCard');
      renderLibrary();
    });

    // Deck Form Submit
    document.getElementById('formDeck').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('deckName').value.trim();
      if (!name) return;
      state.decks.push({
        id: uid('deck'),
        name,
        description: document.getElementById('deckDesc').value.trim(),
        color: document.getElementById('deckColor').value || '#4F46E5'
      });
      saveState();
      document.getElementById('formDeck').reset();
      closeModal('modalDeck');
      showToast(`"${name}" 덱이 생성되었습니다.`);
      if (activeTab === 'home') renderHome();
      if (activeTab === 'library') renderLibrary();
    });

    // Bulk Import Events
    document.getElementById('importFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('importText').value = reader.result || '';
        document.getElementById('btnPreviewImport').click();
      };
      reader.readAsText(file, 'utf-8');
    });

    document.getElementById('btnPreviewImport').addEventListener('click', () => {
      const deckId = document.getElementById('importDeck').value;
      const parsed = parseBulkInput(document.getElementById('importText').value, deckId);
      const box = document.getElementById('importPreviewBox');
      box.classList.remove('hidden');
      if (!parsed.length) {
        box.innerHTML = `<span style="color:var(--rate-again)">인식된 카드가 없습니다. 형식을 확인해 주세요.</span>`;
        return;
      }
      box.innerHTML = `
        <strong>총 ${parsed.length}개 카드 인식됨 (상위 5개 미리보기):</strong>
        <ul style="margin:6px 0 0; padding-left:16px;">
          ${parsed
            .slice(0, 5)
            .map((c) => `<li><b>${escapeHtml(c.word)}</b> ${escapeHtml(c.ipa)} — ${escapeHtml(c.meaning)}</li>`)
            .join('')}
        </ul>
      `;
    });

    document.getElementById('btnConfirmImport').addEventListener('click', () => {
      const deckId = document.getElementById('importDeck').value;
      const parsed = parseBulkInput(document.getElementById('importText').value, deckId);
      if (!parsed.length) {
        showToast('추가할 카드가 없습니다. 텍스트를 확인해 주세요.');
        return;
      }
      const existingWords = new Set(state.cards.map((c) => c.word.toLowerCase()));
      const fresh = parsed.filter((c) => !existingWords.has(c.word.toLowerCase()));
      const skipped = parsed.length - fresh.length;
      state.cards = [...fresh, ...state.cards];
      saveState();
      document.getElementById('importText').value = '';
      document.getElementById('importFile').value = '';
      closeModal('modalImport');
      renderLibrary();
      showToast(
        skipped > 0
          ? `${fresh.length}개 카드 추가 완료! (중복 ${skipped}개 건너뜀)`
          : `${fresh.length}개 카드가 추가되었습니다!`
      );
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.classList.add('hidden');
      });
    });

    // Settings bindings
    const saveNumSetting = (elId, key, min, max) => {
      document.getElementById(elId).addEventListener('change', (e) => {
        const v = Math.min(max, Math.max(min, Number(e.target.value) || min));
        e.target.value = v;
        state.settings[key] = v;
        saveState();
        showToast('학습 한도가 저장되었습니다.');
      });
    };
    saveNumSetting('setDailyGoal', 'dailyGoal', 5, 300);
    saveNumSetting('setDailyNew', 'dailyNewLimit', 1, 100);
    saveNumSetting('setDailyReview', 'dailyReviewLimit', 10, 500);

    document.getElementById('setTtsEngine').addEventListener('change', (e) => {
      state.settings.ttsEngine = e.target.value;
      saveState();
      showToast('TTS 엔진 모드가 저장되었습니다.');
    });
    document.getElementById('setRemoteTtsUrl').addEventListener('change', (e) => {
      state.settings.remoteTtsUrl = e.target.value.trim();
      saveState();
      showToast('TTS 서버 주소가 저장되었습니다.');
    });
    document.getElementById('setRemoteTtsModel').addEventListener('change', (e) => {
      state.settings.remoteTtsModel = e.target.value.trim() || 'kokoro';
      saveState();
    });
    document.getElementById('setRemoteTtsVoice').addEventListener('change', (e) => {
      state.settings.remoteTtsVoice = e.target.value;
      state.settings.localKokoroVoice = e.target.value;
      saveState();
    });
    document.getElementById('setRemoteTtsKey').addEventListener('change', (e) => {
      state.settings.remoteTtsKey = e.target.value.trim();
      saveState();
    });
    document.getElementById('setEnableLocalKokoro').addEventListener('change', (e) => {
      if (e.target.checked && TTS.isIOS) {
        showToast('아이폰 Safari는 메모리 제한으로 로컬 Kokoro가 비활성화됩니다. 서버 URL을 권장합니다.');
      }
      state.settings.enableLocalKokoro = e.target.checked;
      saveState();
    });
    document.getElementById('btnPresetKokoro').addEventListener('click', () => {
      state.settings.ttsEngine = 'auto';
      state.settings.remoteTtsModel = 'kokoro';
      state.settings.remoteTtsVoice = 'af_heart';
      saveState();
      renderSettings();
      showToast('Kokoro-FastAPI 프리셋 적용! 서버 HTTPS 주소를 입력해 주세요.');
    });
    document.getElementById('btnPresetOpenai').addEventListener('click', () => {
      state.settings.ttsEngine = 'auto';
      state.settings.remoteTtsUrl = 'https://api.openai.com/v1/audio/speech';
      state.settings.remoteTtsModel = 'gpt-4o-mini-tts';
      state.settings.remoteTtsVoice = 'coral';
      saveState();
      renderSettings();
      showToast('OpenAI TTS 프리셋 적용! API 키를 입력하면 바로 동작합니다.');
    });
    document.getElementById('btnCopyKokoroDocker').addEventListener('click', async () => {
      const cmd = document.getElementById('kokoroDockerCmd').textContent;
      const ok = await copyText(cmd);
      showToast(ok ? 'Docker 실행 명령어가 복사되었습니다!' : '복사에 실패했습니다.');
    });
    document.getElementById('btnPreCacheAudio').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const items = [];
      state.cards.forEach((c) => {
        if (c.word) items.push(c.word);
        if (c.exampleEn && state.settings.remoteTtsUrl) items.push(c.exampleEn);
      });
      const uniqueItems = Array.from(new Set(items));
      showToast(`총 ${uniqueItems.length}개 오디오를 미리 다운로드합니다...`);
      const res = await TTS.preCacheTexts(uniqueItems, state.settings, ({ done, total }) => {
        btn.textContent = `⏳ 캐싱 중 (${done}/${total})`;
      });
      btn.disabled = false;
      btn.textContent = '⬇️ 전체 카드 오디오 미리 받기';
      await refreshAudioCacheStats();
      showToast(`오프라인 캐싱 완료! (${res.cachedNow}개 저장됨)`);
    });
    document.getElementById('btnClearAudioCache').addEventListener('click', async () => {
      if (!confirm('기기에 캐시된 모든 오디오 파일을 삭제할까요?')) return;
      await TTS.clearCache();
      await refreshAudioCacheStats();
      showToast('오디오 캐시를 비웠습니다.');
    });

    document.getElementById('setVoice').addEventListener('change', (e) => {
      state.settings.ttsVoice = e.target.value;
      saveState();
    });
    document.getElementById('setTtsRate').addEventListener('change', (e) => {
      state.settings.ttsRate = Number(e.target.value);
      saveState();
    });
    document.getElementById('setAutoSpeakWord').addEventListener('change', (e) => {
      state.settings.autoSpeakWord = e.target.checked;
      saveState();
    });
    document.getElementById('setAutoSpeakExample').addEventListener('change', (e) => {
      state.settings.autoSpeakExample = e.target.checked;
      saveState();
    });
    document.getElementById('setTheme').addEventListener('change', (e) => {
      state.settings.theme = e.target.value;
      saveState();
      applyTheme();
    });
    document.getElementById('btnTestTts').addEventListener('click', () => {
      speakText('We had to abort the whole plan when it started pouring.');
    });

    // Backup & Restore
    document.getElementById('btnExportJson').addEventListener('click', () => {
      const json = JSON.stringify(state, null, 2);
      shareOrDownloadFile(json, `echodeck-backup-${todayKey()}.json`, 'application/json');
    });

    document.getElementById('btnImportJsonTrigger').addEventListener('click', () => {
      document.getElementById('inputRestoreJson').click();
    });

    document.getElementById('inputRestoreJson').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!Array.isArray(data.cards) || !Array.isArray(data.decks)) {
            throw new Error('Invalid backup format');
          }
          if (!confirm(`백업 파일(${data.cards.length}장 카드)로 현재 데이터를 덮어쓸까요?`)) return;
          state = Object.assign(createDefaultState(), data);
          saveState();
          applyTheme();
          renderSettings();
          showToast('백업이 성공적으로 복원되었습니다!');
        } catch (_) {
          showToast('유효한 EchoDeck JSON 백업 파일이 아닙니다.');
        }
        e.target.value = '';
      };
      reader.readAsText(file, 'utf-8');
    });

    document.getElementById('btnExportCsv').addEventListener('click', exportCsvForAnki);

    document.getElementById('btnResetProgress').addEventListener('click', () => {
      if (!confirm('모든 카드의 학습 진도와 통계만 초기화할까요? (카드 자체는 유지됩니다)')) return;
      state.cards.forEach((c) => {
        c.srs = SRS.createInitialSrs();
      });
      state.dailyLog = {};
      state.twisterLog = {};
      undoStack = [];
      extraNewBonus = 0;
      saveState();
      showToast('학습 진도가 초기화되었습니다.');
    });
  }

  // ==================== Service Worker Registration ====================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }
  }

  // ==================== Init ====================
  applyTheme();
  bindEvents();
  renderHome();
  registerServiceWorker();
})();
