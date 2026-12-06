/**
 * EchoDeck SRS Engine (Anki-compatible SM-2 with Learning Steps & Learn-Ahead)
 */
(function (global) {
  'use strict';

  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * 60 * 1000;

  const LEARNING_STEPS_MIN = [1, 10]; // 1m -> 10m -> graduate
  const RELEARNING_STEPS_MIN = [10];  // 10m -> review
  const LEARN_AHEAD_MIN = 20;

  function createInitialSrs() {
    return {
      state: 'new',       // 'new' | 'learning' | 'review' | 'relearning'
      ease: 2.5,
      interval: 0,        // days (for review state)
      stepIndex: 0,
      reps: 0,
      lapses: 0,
      due: 0,
      lastReviewed: null
    };
  }

  function formatDurationMs(ms) {
    const mins = Math.max(1, Math.round(ms / MINUTE));
    if (mins < 60) return `${mins}분`;
    const hours = mins / 60;
    if (hours < 24) return `${Math.round(hours)}시간`;
    const days = ms / DAY;
    if (days < 30) {
      const rounded = Math.max(1, Math.round(days));
      return `${rounded}일`;
    }
    const months = days / 30;
    if (months < 12) return `${months.toFixed(1).replace(/\.0$/, '')}개월`;
    const years = days / 365;
    return `${years.toFixed(1).replace(/\.0$/, '')}년`;
  }

  function scheduleCard(card, rating, now = Date.now()) {
    const srs = Object.assign(createInitialSrs(), card.srs || {});
    const next = Object.assign({}, srs);
    next.lastReviewed = now;

    if (srs.state === 'new' || srs.state === 'learning') {
      const steps = LEARNING_STEPS_MIN;
      const curStep = srs.state === 'new' ? 0 : srs.stepIndex;

      if (rating === 'again') {
        next.state = 'learning';
        next.stepIndex = 0;
        next.due = now + steps[0] * MINUTE;
      } else if (rating === 'hard') {
        next.state = 'learning';
        const waitMin =
          curStep === 0
            ? Math.round((steps[0] + (steps[1] || steps[0] * 2)) / 2)
            : Math.round(steps[curStep] * 1.5);
        next.stepIndex = curStep;
        next.due = now + waitMin * MINUTE;
      } else if (rating === 'good') {
        if (curStep + 1 < steps.length) {
          next.state = 'learning';
          next.stepIndex = curStep + 1;
          next.due = now + steps[next.stepIndex] * MINUTE;
        } else {
          next.state = 'review';
          next.stepIndex = 0;
          next.interval = 1;
          next.reps = srs.reps + 1;
          next.due = now + 1 * DAY;
        }
      } else if (rating === 'easy') {
        next.state = 'review';
        next.stepIndex = 0;
        next.interval = 4;
        next.ease = Math.min(3.0, srs.ease + 0.15);
        next.reps = srs.reps + 1;
        next.due = now + 4 * DAY;
      }
    } else if (srs.state === 'relearning') {
      const steps = RELEARNING_STEPS_MIN;
      if (rating === 'again') {
        next.state = 'relearning';
        next.stepIndex = 0;
        next.due = now + steps[0] * MINUTE;
      } else if (rating === 'hard') {
        next.state = 'relearning';
        next.stepIndex = 0;
        next.due = now + Math.round(steps[0] * 1.5) * MINUTE;
      } else if (rating === 'good') {
        next.state = 'review';
        next.stepIndex = 0;
        const nextInterval = Math.max(1, Math.round(srs.interval * 0.5));
        next.interval = nextInterval;
        next.reps = srs.reps + 1;
        next.due = now + nextInterval * DAY;
      } else if (rating === 'easy') {
        next.state = 'review';
        next.stepIndex = 0;
        const nextInterval = Math.max(2, Math.round(srs.interval * 0.8));
        next.interval = nextInterval;
        next.reps = srs.reps + 1;
        next.due = now + nextInterval * DAY;
      }
    } else {
      // 'review' state (SM-2)
      const ivl = Math.max(1, srs.interval || 1);
      if (rating === 'again') {
        next.state = 'relearning';
        next.stepIndex = 0;
        next.lapses = srs.lapses + 1;
        next.ease = Math.max(1.3, Number((srs.ease - 0.2).toFixed(2)));
        next.interval = Math.max(1, Math.round(ivl * 0.5));
        next.due = now + RELEARNING_STEPS_MIN[0] * MINUTE;
      } else if (rating === 'hard') {
        next.state = 'review';
        next.ease = Math.max(1.3, Number((srs.ease - 0.15).toFixed(2)));
        next.interval = Math.max(ivl + 1, Math.round(ivl * 1.2));
        next.reps = srs.reps + 1;
        next.due = now + next.interval * DAY;
      } else if (rating === 'good') {
        next.state = 'review';
        next.interval = Math.max(ivl + 1, Math.round(ivl * srs.ease));
        next.reps = srs.reps + 1;
        next.due = now + next.interval * DAY;
      } else if (rating === 'easy') {
        next.state = 'review';
        next.ease = Math.min(3.0, Number((srs.ease + 0.15).toFixed(2)));
        next.interval = Math.max(ivl + 2, Math.round(ivl * srs.ease * 1.3));
        next.reps = srs.reps + 1;
        next.due = now + next.interval * DAY;
      }
    }

    return {
      srs: next,
      isCorrect: rating !== 'again',
      wasNew: srs.state === 'new',
      wasReview: srs.state === 'review'
    };
  }

  function previewIntervals(card, now = Date.now()) {
    const ratings = ['again', 'hard', 'good', 'easy'];
    const labels = {};
    for (const r of ratings) {
      const result = scheduleCard(card, r, now);
      labels[r] = formatDurationMs(result.srs.due - now);
    }
    return labels;
  }

  function getCardMaturity(card) {
    const srs = card.srs || createInitialSrs();
    if (srs.state === 'new') return 'new';
    if (srs.state === 'learning' || srs.state === 'relearning') return 'learning';
    if ((srs.interval || 0) >= 21) return 'mature';
    return 'young';
  }

  function buildDailyQueue(cards, settings, deckId, todayStats, now = Date.now()) {
    const filtered = deckId && deckId !== 'all'
      ? cards.filter((c) => c.deckId === deckId)
      : cards;

    const learningDue = [];
    const learningSoon = [];
    const reviewDue = [];
    const newPool = [];

    const learnAheadCutoff = now + LEARN_AHEAD_MIN * MINUTE;

    for (const card of filtered) {
      const srs = card.srs || createInitialSrs();
      if (srs.state === 'learning' || srs.state === 'relearning') {
        if (srs.due <= now) learningDue.push(card);
        else if (srs.due <= learnAheadCutoff) learningSoon.push(card);
      } else if (srs.state === 'review') {
        if (srs.due <= now) reviewDue.push(card);
      } else {
        newPool.push(card);
      }
    }

    learningDue.sort((a, b) => a.srs.due - b.srs.due);
    learningSoon.sort((a, b) => a.srs.due - b.srs.due);
    reviewDue.sort((a, b) => a.srs.due - b.srs.due);

    const newRemaining = Math.max(0, (settings.dailyNewLimit || 20) - (todayStats.newCount || 0));
    const reviewRemaining = Math.max(0, (settings.dailyReviewLimit || 100) - (todayStats.reviewCount || 0));

    const allowedReviews = reviewDue.slice(0, reviewRemaining);
    const allowedNew = newPool.slice(0, newRemaining);

    // Interleave reviews and new cards smoothly after immediate learning cards
    const mixed = [];
    let rIdx = 0;
    let nIdx = 0;
    while (rIdx < allowedReviews.length || nIdx < allowedNew.length) {
      if (rIdx < allowedReviews.length) mixed.push(allowedReviews[rIdx++]);
      if (rIdx < allowedReviews.length) mixed.push(allowedReviews[rIdx++]);
      if (nIdx < allowedNew.length) mixed.push(allowedNew[nIdx++]);
    }

    const queue = [...learningDue, ...mixed, ...learningSoon];

    return {
      queue,
      counts: {
        new: allowedNew.length,
        learning: learningDue.length + learningSoon.length,
        review: allowedReviews.length,
        total: queue.length
      }
    };
  }

  function getDeckSummary(cards, deckId, settings, todayStats, now = Date.now()) {
    const filtered = deckId && deckId !== 'all'
      ? cards.filter((c) => c.deckId === deckId)
      : cards;

    let total = filtered.length;
    let newCount = 0;
    let learningCount = 0;
    let youngCount = 0;
    let matureCount = 0;
    let dueReview = 0;
    let dueLearning = 0;
    const learnAheadCutoff = now + LEARN_AHEAD_MIN * MINUTE;

    for (const c of filtered) {
      const m = getCardMaturity(c);
      if (m === 'new') newCount++;
      else if (m === 'learning') learningCount++;
      else if (m === 'young') youngCount++;
      else matureCount++;

      const srs = c.srs || createInitialSrs();
      if ((srs.state === 'learning' || srs.state === 'relearning') && srs.due <= learnAheadCutoff) {
        dueLearning++;
      } else if (srs.state === 'review' && srs.due <= now) {
        dueReview++;
      }
    }

    const newCap = Math.max(0, (settings.dailyNewLimit || 20) - (todayStats.newCount || 0));
    const reviewCap = Math.max(0, (settings.dailyReviewLimit || 100) - (todayStats.reviewCount || 0));

    return {
      total,
      newCount,
      learningCount,
      youngCount,
      matureCount,
      dueNew: Math.min(newCount, newCap),
      dueLearning,
      dueReview: Math.min(dueReview, reviewCap)
    };
  }

  global.SRS = {
    createInitialSrs,
    scheduleCard,
    previewIntervals,
    getCardMaturity,
    buildDailyQueue,
    getDeckSummary,
    formatDurationMs
  };
})(window);
