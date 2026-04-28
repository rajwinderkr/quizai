/* js/quiz-engine.js — Quiz state machine & rendering */

const QuizEngine = (() => {

  let state = null;
  let timerInterval = null;

  function start(quiz, onComplete) {
    AIEngine.init(DB.students[0].ability);
    state = {
      quiz,
      usedIds: new Set(),
      currentQ: null,
      answered: false,
      correctCount: 0,
      totalCount: 0,
      maxQuestions: quiz.questions.length,
      timerVal: 30,
      abilityHistory: [AIEngine.getAbilityScore()],
      answerLog: [],
      onComplete
    };
    renderQuizUI();
    nextQuestion();
  }

  function stop() {
    clearTimer();
    state = null;
  }

  function clearTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function startTimer() {
    clearTimer();
    state.timerVal = 30;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      state.timerVal--;
      updateTimerDisplay();
      if (state.timerVal <= 0) { clearTimer(); handleTimeout(); }
    }, 1000);
  }

  function updateTimerDisplay() {
    const el = document.getElementById('q-timer');
    if (!el) return;
    const s = state.timerVal;
    el.textContent = `0:${s < 10 ? '0' + s : s}`;
    el.className = 'q-timer' + (s <= 8 ? ' urgent' : '');
  }

  function handleTimeout() {
    if (!state || state.answered) return;
    // Treat timeout as wrong answer
    processAnswer(-1);
  }

  function nextQuestion() {
    if (!state) return;
    if (state.totalCount >= state.maxQuestions) { finishQuiz(); return; }

    const q = quiz.adaptive
      ? AIEngine.selectQuestion(state.quiz, state.usedIds)
      : state.quiz.questions.find(q => !state.usedIds.has(q.id));

    const quiz = state.quiz;
    const nextQ = quiz.adaptive
      ? AIEngine.selectQuestion(quiz, state.usedIds)
      : quiz.questions.find(q => !state.usedIds.has(q.id));

    if (!nextQ) { finishQuiz(); return; }
    state.currentQ = nextQ;
    state.usedIds.add(nextQ.id);
    state.answered = false;
    renderQuestion(nextQ);
    startTimer();
  }

  function processAnswer(selectedIdx) {
    if (!state || state.answered) return;
    clearTimer();
    state.answered = true;

    const q = state.currentQ;
    const isCorrect = selectedIdx === q.correct;
    state.totalCount++;
    if (isCorrect) state.correctCount++;

    // Update AI model
    AIEngine.updateTheta(q.id, isCorrect);
    const newAbility = AIEngine.getAbilityScore();
    state.abilityHistory.push(newAbility);
    state.answerLog.push({ qid: q.id, correct: isCorrect, diff: q.diff, ability: newAbility });

    // Highlight options
    const btns = document.querySelectorAll('.option-btn');
    btns.forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.correct) btn.classList.add('correct');
      else if (i === selectedIdx) btn.classList.add('wrong');
    });

    // Feedback
    const fb = document.getElementById('q-feedback');
    if (fb) {
      fb.className = 'feedback-box ' + (isCorrect ? 'feedback-correct' : 'feedback-wrong');
      fb.innerHTML = `<strong>${isCorrect ? 'Correct!' : 'Incorrect.'}</strong> ${q.explanation}`;
      fb.style.display = 'block';
    }

    // Update counters
    const counter = document.getElementById('q-counter');
    if (counter) counter.textContent = `${state.totalCount} / ${state.maxQuestions}`;

    // Update progress
    const prog = document.getElementById('q-progress');
    if (prog) prog.style.width = Math.round((state.totalCount / state.maxQuestions) * 100) + '%';

    // Update difficulty chip
    const diffLabel = document.getElementById('q-diff-label');
    if (diffLabel) {
      const dl = AIEngine.getDifficultyLabel();
      diffLabel.textContent = dl.charAt(0).toUpperCase() + dl.slice(1);
    }

    // Show next/finish button
    const isLast = state.totalCount >= state.maxQuestions;
    const nextBtn = document.getElementById('q-next-btn');
    const doneBtn = document.getElementById('q-done-btn');
    if (nextBtn) nextBtn.style.display = isLast ? 'none' : 'inline-flex';
    if (doneBtn) doneBtn.style.display = isLast ? 'inline-flex' : 'none';
  }

  function finishQuiz() {
    clearTimer();
    const pct = state.totalCount > 0
      ? Math.round((state.correctCount / state.totalCount) * 100)
      : 0;
    const result = {
      title: state.quiz.title,
      subject: state.quiz.subject,
      score: pct,
      correct: state.correctCount,
      total: state.totalCount,
      ability: AIEngine.getAbilityScore(),
      abilityHistory: state.abilityHistory,
      answerLog: state.answerLog,
      date: 'Just now'
    };
    DB.quizHistory.unshift(result);
    DB.students[0].ability = result.ability;
    if (state.onComplete) state.onComplete(result);
    renderResult(result);
    state = null;
  }

  /* ── Rendering ────────────────────────────────────────── */
  function renderQuizUI() {
    const panel = document.getElementById('quiz-active-panel');
    if (!panel) return;
    panel.innerHTML = `
      <div class="card" style="max-width:600px;margin:0 auto">
        <div class="row-between mb-8">
          <span class="font-500" id="q-quiz-title">${state.quiz.title}</span>
          <div class="ai-chip"><span class="ai-dot"></span><span id="q-diff-label">Medium</span></div>
        </div>
        <div class="progress-bar mb-12"><div class="progress-fill" id="q-progress" style="width:0%"></div></div>
        <div class="row-between mb-20">
          <span class="text-muted" id="q-counter">0 / ${state.maxQuestions}</span>
          <span class="q-timer" id="q-timer">0:30</span>
        </div>
        <div style="font-size:15px;font-weight:500;margin-bottom:18px;line-height:1.5" id="q-text"></div>
        <div id="q-options"></div>
        <div id="q-feedback" style="display:none"></div>
        <div style="margin-top:16px;text-align:right;display:flex;gap:8px;justify-content:flex-end">
          <button class="btn btn-primary" id="q-next-btn" style="display:none" onclick="QuizEngine.next()">Next question</button>
          <button class="btn btn-success" id="q-done-btn" style="display:none" onclick="QuizEngine.finish()">Finish quiz</button>
        </div>
      </div>`;
  }

  function renderQuestion(q) {
    const textEl = document.getElementById('q-text');
    const optsEl = document.getElementById('q-options');
    const fb     = document.getElementById('q-feedback');
    const nextB  = document.getElementById('q-next-btn');
    const doneB  = document.getElementById('q-done-btn');

    if (textEl) textEl.textContent = q.text;
    if (fb)     { fb.style.display = 'none'; fb.className = 'feedback-box'; }
    if (nextB)  nextB.style.display = 'none';
    if (doneB)  doneB.style.display = 'none';

    const diffLabel = document.getElementById('q-diff-label');
    const dl = AIEngine.getDifficultyLabel();
    if (diffLabel) diffLabel.textContent = dl.charAt(0).toUpperCase() + dl.slice(1);

    if (optsEl) {
      optsEl.innerHTML = q.opts.map((o, i) =>
        `<button class="option-btn" onclick="QuizEngine.answer(${i})">${String.fromCharCode(65 + i)}. ${o}</button>`
      ).join('');
    }
  }

  function renderResult(result) {
    const panel = document.getElementById('quiz-active-panel');
    if (!panel) return;
    const grade = result.score >= 80 ? '🎉 Excellent!' : result.score >= 60 ? 'Good effort!' : 'Keep practising!';
    panel.innerHTML = `
      <div class="card result-card">
        <div class="result-score mb-8">${result.score}%</div>
        <div style="font-size:16px;font-weight:500;margin-bottom:6px">${grade}</div>
        <div class="text-muted mb-20">${result.correct} of ${result.total} correct · Ability: ${result.ability}</div>
        <div class="grid-3 mb-24">
          <div class="metric-card"><div class="metric-label">Score</div><div class="metric-value">${result.score}%</div></div>
          <div class="metric-card"><div class="metric-label">Correct</div><div class="metric-value">${result.correct}/${result.total}</div></div>
          <div class="metric-card"><div class="metric-label">Ability</div><div class="metric-value">${result.ability}</div></div>
        </div>
        <div style="margin-bottom:20px">
          <div class="text-muted mb-8" style="font-size:12px">Ability progression this session</div>
          <div style="display:flex;align-items:flex-end;gap:4px;height:40px">
            ${result.abilityHistory.map(v => {
              const h = Math.max(4, Math.round((v / 100) * 40));
              const col = v >= 75 ? 'var(--red)' : v >= 50 ? 'var(--amber)' : 'var(--teal)';
              return `<div style="flex:1;height:${h}px;background:${col};border-radius:2px;opacity:.8"></div>`;
            }).join('')}
          </div>
        </div>
        <div class="row" style="justify-content:center;gap:10px">
          <button class="btn btn-primary" onclick="StudentView.backToQuizSelect()">Take another quiz</button>
          <button class="btn" onclick="StudentView.showTab('stu-history')">View history</button>
        </div>
      </div>`;
  }

  /* Public API */
  return {
    start,
    stop,
    next: nextQuestion,
    answer: processAnswer,
    finish: finishQuiz,
    getState: () => state
  };
})();
