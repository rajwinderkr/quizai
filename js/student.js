/* js/student.js — Student portal rendering */

const StudentView = {

  currentQuiz: null,
  currentQuestion: 0,
  answers: {},

  init() {
    this.renderDashboard();
    this.renderQuizSelect();
    this.renderHistory();
    this.renderNotifications();
  },

  /* ── Dashboard ──────────────────────────────────────────── */
  renderDashboard() {
    const student = App.getCurrentStudentData();
    if (!student) return;
    
    const el = document.getElementById('stu-dashboard');
    if (!el) return;

    const unread = DB.notifications.filter(n => !n.read).length;

    const weekdayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const today = new Date();
    const trendValues = Array.isArray(student.trend) && student.trend.length ? student.trend.slice(-7) : [student.ability || 50];
    const trendLabels = trendValues.map((_, idx) => {
      const offset = trendValues.length - 1 - idx;
      const dayIndex = (today.getDay() - offset + 7) % 7;
      return weekdayLabels[dayIndex];
    });

    const quizSubjects = Object.fromEntries(DB.quizzes.map(q => [q.title, q.subject]));
    const subjectPerformance = {};
    DB.quizzes.forEach(q => {
      if (!subjectPerformance[q.subject]) {
        subjectPerformance[q.subject] = { score: 0, count: 0 };
      }
    });

    (student.quizzesCompleted || []).forEach(completed => {
      const subject = quizSubjects[completed.title] || 'Other';
      if (!subjectPerformance[subject]) {
        subjectPerformance[subject] = { score: 0, count: 0 };
      }
      subjectPerformance[subject].score += completed.score;
      subjectPerformance[subject].count += 1;
    });

    const perfColors = {
      Mathematics: 'var(--purple)',
      Physics: 'var(--teal)',
      Chemistry: 'var(--amber)',
      'Computer Sci.': 'var(--blue)'
    };

    const perfData = Object.entries(subjectPerformance).map(([subject, data]) => ({
      label: subject,
      value: data.count ? Math.round(data.score / data.count) : 0,
      color: perfColors[subject] || 'var(--purple)'
    }));

    el.innerHTML = `
      <div class="grid-4 mb-20">
        <div class="metric-card">
          <div class="metric-label">Ability score</div>
          <div class="metric-value" id="stu-ability-live">${student.ability}</div>
          <div class="metric-sub">IRT-based estimate</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Quizzes taken</div>
          <div class="metric-value">${student.quizzesTaken}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Avg accuracy</div>
          <div class="metric-value">${student.accuracy}%</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Current streak</div>
          <div class="metric-value">${student.streak} days</div>
          <div class="metric-sub">Keep it up!</div>
        </div>
      </div>

      <div class="grid-2 mb-20">
        <div class="card">
          <div class="row-between mb-12">
            <span class="card-title" style="margin-bottom:0">Ability trend</span>
            <div class="ai-chip"><span class="ai-dot"></span>AI adapted</div>
          </div>
          <div id="stu-trend-chart"></div>
        </div>
        <div class="card">
          <div class="card-title">Subject performance</div>
          <div id="stu-subject-perf"></div>
        </div>
      </div>

      <div class="card">
        <div class="row-between mb-14">
          <span class="card-title" style="margin-bottom:0">Available quizzes</span>
          <span class="text-muted">${DB.quizzes.length} quizzes</span>
        </div>
        <div id="stu-quiz-list-dash"></div>
      </div>`;

    // Trend chart
    Charts.bars('stu-trend-chart', trendValues,
      trendLabels,
      trendValues.map(v => v < 50 ? 'var(--teal)' : v < 75 ? 'var(--amber)' : 'var(--red)'));

    // Subject performance
    const perfEl = document.getElementById('stu-subject-perf');
    if (perfEl) perfEl.innerHTML = perfData.map(d => Charts.progressRow(d.label, d.value, d.color)).join('');

    // Mini quiz list
    const listEl = document.getElementById('stu-quiz-list-dash');
    if (listEl) {
      listEl.innerHTML = DB.quizzes.map(q => `
        <div class="list-item row-between">
          <div>
            <div class="font-500 text-sm">${q.title}</div>
            <div class="text-muted" style="margin-top:2px">${q.subject} · ${q.questions.length} questions · ${q.duration} min</div>
          </div>
          <div class="row gap-8">
            ${q.adaptive ? '<div class="ai-chip"><span class="ai-dot"></span>Adaptive</div>' : ''}
            <button class="btn btn-sm btn-primary" onclick="StudentView.startQuiz(${q.id})">Start Test</button>
          </div>
        </div>`).join('');
    }
  },

  /* ── Start Quiz ────────────────────────────────────────── */
  startQuiz(quizId) {
    const quiz = DB.quizzes.find(q => q.id === quizId);
    if (!quiz) return;

    this.currentQuiz = { ...quiz };
    this.currentQuestion = 0;
    this.answers = {};

    // Hide other tabs and show quiz interface
    document.querySelectorAll('#student-screen .tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('#student-screen .tab').forEach(t => t.classList.remove('active'));
    
    const quizPanel = document.getElementById('stu-quiz');
    quizPanel.classList.add('active');
    document.querySelector('#student-screen .tab[onclick*="stu-quiz"]').classList.add('active');

    this.renderQuizInterface();
  },

  renderQuizInterface() {
    if (!this.currentQuiz) return;

    const el = document.getElementById('stu-quiz');
    if (!el) return;

    const quiz = this.currentQuiz;
    const question = quiz.questions[this.currentQuestion];
    const progress = ((this.currentQuestion + 1) / quiz.questions.length) * 100;

    el.innerHTML = `
      <div class="quiz-interface">
        <div class="quiz-header">
          <div class="quiz-info">
            <button type="button" class="btn btn-sm" onclick="StudentView.exitQuiz()" style="gap: 6px;">
              <span>←</span> Exit
            </button>
            <div style="flex: 1;">
              <h3 style="margin: 0 0 4px 16px;">${quiz.title}</h3>
              <p class="text-muted" style="margin: 0 16px;">
                Question ${this.currentQuestion + 1} of ${quiz.questions.length}
              </p>
            </div>
          </div>
          <div class="quiz-timer">
            <div class="timer-display" id="quiz-timer">${quiz.duration}:00</div>
            <div class="text-muted text-sm">Time remaining</div>
          </div>
        </div>

        <div class="progress-bar">
          <div class="progress-fill" style="width: ${progress}%"></div>
        </div>

        <div class="quiz-content">
          <div class="question-card" style="background: #ffffff; border: 1px solid #ddd; border-radius: 8px; padding: 32px; margin: 0 auto; max-width: 800px; width: 100%;">
            <div class="question-number" style="color: #666; font-size: 12px; margin-bottom: 8px;">Question ${this.currentQuestion + 1}</div>
            <div class="question-difficulty badge" style="background: ${this.getDifficultyColor(question.diff)}; color: #fff; display: inline-block; margin-bottom: 16px;">
              ${question.diff.charAt(0).toUpperCase() + question.diff.slice(1)}
            </div>
            <h4 class="question-text" style="color: #1a1a18; font-size: 18px; font-weight: 600; margin: 12px 0 24px 0;">${question.text}</h4>

            <div class="options-list">
              ${question.opts.map((opt, idx) => {
                const optionId = `quiz-${quiz.id}-q-${question.id}-opt-${idx}`;
                return `
                  <label class="option-item" for="${optionId}" onclick="StudentView.selectAnswer(${question.id}, ${idx})">
                    <input id="${optionId}" type="radio" name="question-${question.id}" value="${idx}" 
                      onchange="StudentView.selectAnswer(${question.id}, ${idx})"
                      ${this.answers[question.id] === idx ? 'checked' : ''}>
                    <span class="option-text">${opt}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <div class="quiz-navigation">
            <button type="button" class="btn" onclick="StudentView.previousQuestion()" 
              ${this.currentQuestion === 0 ? 'disabled' : ''}>
              ← Previous
            </button>
            <button type="button" class="btn btn-primary" onclick="StudentView.nextQuestion()" 
              ${this.currentQuestion === quiz.questions.length - 1 ? 'disabled' : ''}>
              Next →
            </button>
            ${this.currentQuestion === quiz.questions.length - 1 ? 
              '<button type="button" class="btn btn-submit" onclick="StudentView.submitQuiz()">✓ Submit Quiz</button>' 
              : ''}
          </div>
        </div>
      </div>
    `;

    // Start timer
    this.startTimer(quiz.duration);
  },

  selectAnswer(questionId, optionIndex) {
    this.answers[questionId] = optionIndex;
  },

  previousQuestion() {
    if (this.currentQuestion > 0) {
      this.currentQuestion--;
      this.renderQuizInterface();
    }
  },

  nextQuestion() {
    if (this.currentQuestion < this.currentQuiz.questions.length - 1) {
      this.currentQuestion++;
      this.renderQuizInterface();
    }
  },

  submitQuiz() {
    if (!this.currentQuiz) return;

    let correctCount = 0;
    let totalCount = this.currentQuiz.questions.length;

    // Calculate score
    this.currentQuiz.questions.forEach(q => {
      if (this.answers[q.id] === q.correct) {
        correctCount++;
      }
    });

    const percentage = Math.round((correctCount / totalCount) * 100);

    // Update student data
    const student = App.getCurrentStudentData();
    const previousTaken = student.quizzesTaken || 0;
    student.quizzesTaken = previousTaken + 1;
    student.accuracy = Math.round(((student.accuracy * previousTaken) + percentage) / student.quizzesTaken);
    student.ability = Math.min(100, student.ability + (percentage > 80 ? 5 : percentage > 60 ? 2 : -1));

    const today = new Date();
    const todayKey = today.toISOString().split('T')[0];
    const yesterdayKey = new Date(today.getTime() - 86400000).toISOString().split('T')[0];
    if (student.lastQuizDate === todayKey) {
      // already counted for today
    } else if (student.lastQuizDate === yesterdayKey) {
      student.streak = (student.streak || 0) + 1;
    } else {
      student.streak = 1;
    }
    student.lastQuizDate = todayKey;

    student.trend = Array.isArray(student.trend) ? student.trend : [];
    student.trend.push(student.ability);
    student.quizzesCompleted = student.quizzesCompleted || [];
    student.quizzesCompleted.push({
      title: this.currentQuiz.title,
      score: percentage,
      date: today.toLocaleDateString(),
      correct: correctCount,
      total: totalCount
    });

    App.saveStudentData(student);

    // Show result
    const el = document.getElementById('stu-quiz');
    el.innerHTML = `
      <div class="quiz-result">
        <div class="result-card">
          <div style="text-align: center; margin-bottom: 24px;">
            <div class="score-badge" style="font-size: 48px; font-weight: 700; color: var(--purple); margin-bottom: 8px;">
              ${percentage}%
            </div>
            <h3>${this.currentQuiz.title}</h3>
            <p class="text-muted">You answered ${correctCount} out of ${totalCount} questions correctly</p>
          </div>

          <div class="result-details">
            <div class="result-item">
              <span>Score</span>
              <span class="font-500">${percentage}%</span>
            </div>
            <div class="result-item">
              <span>Correct Answers</span>
              <span class="font-500">${correctCount}/${totalCount}</span>
            </div>
            <div class="result-item">
              <span>Difficulty Level</span>
              <span class="font-500" style="text-transform: capitalize;">${this.currentQuiz.questions[0].diff}</span>
            </div>
            <div class="result-item">
              <span>Time Taken</span>
              <span class="font-500" id="time-taken">--</span>
            </div>
          </div>

          <div style="margin-top: 24px;">
            <button type="button" class="btn btn-primary btn-full" onclick="StudentView.backToDashboard()">
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    `;

    // Clear timer
    if (this.timerInterval) clearInterval(this.timerInterval);
  },

  exitQuiz() {
    if (confirm('Are you sure you want to exit? Your progress will not be saved.')) {
      this.currentQuiz = null;
      this.currentQuestion = 0;
      this.answers = {};
      if (this.timerInterval) clearInterval(this.timerInterval);
      this.renderDashboard();
      UI.stuTab(document.querySelector('#student-screen .tab[onclick*="stu-dashboard"]'), 'stu-dashboard');
    }
  },

  backToDashboard() {
    this.currentQuiz = null;
    this.currentQuestion = 0;
    this.answers = {};
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.renderDashboard();
    UI.stuTab(document.querySelector('#student-screen .tab[onclick*="stu-dashboard"]'), 'stu-dashboard');
  },

  timerInterval: null,
  startTimer(minutes) {
    let seconds = minutes * 60;
    if (this.timerInterval) clearInterval(this.timerInterval);

    this.timerInterval = setInterval(() => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      const timerEl = document.getElementById('quiz-timer');
      if (timerEl) {
        timerEl.textContent = mins + ':' + (secs < 10 ? '0' : '') + secs;
        if (seconds <= 60) timerEl.style.color = 'var(--red)';
      }

      seconds--;
      if (seconds < 0) {
        clearInterval(this.timerInterval);
        this.submitQuiz();
      }
    }, 1000);
  },

  getDifficultyColor(diff) {
    return diff === 'easy' ? 'var(--teal)' : diff === 'medium' ? 'var(--amber)' : 'var(--red)';
  },

  /* ── Quiz Select ────────────────────────────────────────── */
  renderQuizSelect() {
    const el = document.getElementById('stu-quiz');
    if (!el) return;
    
    el.innerHTML = `
      <div style="padding: 0;">
        <div class="section-title" style="padding: 0 24px; margin-bottom: 20px;">Available Quizzes</div>
        <div class="grid-2" style="padding: 0 24px;">
          ${DB.quizzes.map(q => {
            const student = App.getCurrentStudentData();
            const completed = (student.quizzesCompleted || []).find(c => c.title === q.title);
            return `
              <div class="quiz-card">
                <div class="quiz-card-header">
                  <span class="badge" style="background: var(--purple-l); color: var(--purple);">${q.subject}</span>
                  ${q.adaptive ? '<div class="ai-chip"><span class="ai-dot"></span>AI</div>' : ''}
                </div>
                <h3 class="quiz-card-title">${q.title}</h3>
                <p class="quiz-card-meta">
                  ${q.questions.length} Questions · ${q.duration} Minutes
                </p>
                <div class="quiz-card-footer">
                  <button type="button" class="btn btn-primary btn-block" onclick="StudentView.startQuiz(${q.id})">
                    ${completed ? '✓ Retake' : 'Start Test'}
                  </button>
                  ${completed ? `<p class="text-muted quiz-card-score">Your Score: ${completed.score}%</p>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>`;
  },


  /* ── History ────────────────────────────────────────────── */
  renderHistory() {
    const student = App.getCurrentStudentData();
    const el = document.getElementById('stu-history');
    if (!el) return;

    const completedQuizzes = student.quizzesCompleted || [];

    if (completedQuizzes.length === 0) {
      el.innerHTML = `
        <div class="section-title">Quiz history</div>
        <div class="card" style="text-align: center; padding: 48px 24px;">
          <div style="font-size: 48px; margin-bottom: 16px;">📋</div>
          <p class="text-muted" style="margin: 0;">No quizzes completed yet.</p>
          <p class="text-muted" style="margin-top: 8px; font-size: 13px;">Start your first quiz to see your results here.</p>
          <button class="btn btn-primary" onclick="UI.stuTab(document.querySelector('#student-screen .tab[onclick*=stu-dashboard]'), 'stu-dashboard')" style="margin-top: 16px;">
            Go to Dashboard
          </button>
        </div>`;
      return;
    }

    el.innerHTML = `
      <div class="section-title">Quiz history (${completedQuizzes.length})</div>
      <div class="card">
        ${completedQuizzes.map((q, idx) => `
          <div class="list-item row-between" style="padding: 16px; border-bottom: ${idx < completedQuizzes.length - 1 ? '1px solid var(--border)' : 'none'}">
            <div style="flex: 1;">
              <div class="font-500 text-sm">${q.title}</div>
              <div class="text-muted" style="margin-top: 4px; font-size: 12px;">
                ${q.date} · ${q.correct}/${q.total} correct
              </div>
            </div>
            <div class="row gap-12">
              <span class="badge ${q.score >= 70 ? 'badge-teal' : q.score >= 50 ? 'badge-amber' : 'badge-red'}">${q.score}%</span>
            </div>
          </div>`).join('')}
      </div>

      <div class="card" style="margin-top: 20px; padding: 20px;">
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; text-align: center;">
          <div>
            <div class="metric-label">Total Tests</div>
            <div class="metric-value">${completedQuizzes.length}</div>
          </div>
          <div>
            <div class="metric-label">Average Score</div>
            <div class="metric-value">
              ${Math.round(completedQuizzes.reduce((sum, q) => sum + q.score, 0) / completedQuizzes.length)}%
            </div>
          </div>
          <div>
            <div class="metric-label">Best Score</div>
            <div class="metric-value">${Math.max(...completedQuizzes.map(q => q.score))}%</div>
          </div>
        </div>
      </div>`;
  },

  /* ── Notifications ──────────────────────────────────────── */
  renderNotifications() {
    const el = document.getElementById('stu-notifications');
    if (!el) return;
    const typeMap = { info: 'notif-info', success: 'notif-success', warn: 'notif-warn', error: 'notif-error' };
    el.innerHTML = `
      <div class="section-title">Notifications</div>
      ${DB.notifications.map(n => `
        <div class="notif ${typeMap[n.type] || 'notif-info'}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span>${n.msg}</span>
            <span class="text-xs" style="margin-left:12px;white-space:nowrap;opacity:.7">${n.time}</span>
          </div>
        </div>`).join('')}`;
  },

  /* ── Tab helper ─────────────────────────────────────────── */
  showTab(tabId) {
    const tabs = document.querySelectorAll('#student-screen .tab');
    const panels = document.querySelectorAll('#student-screen .tab-panel');
    const tabMap = { 'stu-dashboard': 0, 'stu-quiz': 1, 'stu-history': 2, 'stu-notifications': 3 };
    panels.forEach(p => p.classList.remove('active'));
    tabs.forEach(t => t.classList.remove('active'));
    const panel = document.getElementById(tabId);
    if (panel) panel.classList.add('active');
    const idx = tabMap[tabId];
    if (tabs[idx]) tabs[idx].classList.add('active');
  }
};

/* Tab switcher wired in HTML */
const UI = window.UI || {};
UI.stuTab = function(el, id) {
  document.querySelectorAll('#student-screen .tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('#student-screen .tab-panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('active');
  if (id === 'stu-profile') App.renderProfile(id);
};

UI.goToTab = function(tabId) {
  const screen = tabId.substring(0, 3) + '-screen';
  const tabs = document.querySelectorAll('#' + screen + ' .tab');
  tabs.forEach(t => {
    if (t.getAttribute('onclick').includes(tabId)) {
      t.classList.add('active');
    } else {
      t.classList.remove('active');
    }
  });
  document.querySelectorAll('#' + screen + ' .tab-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById(tabId);
  if (panel) panel.classList.add('active');
  if (tabId.includes('profile')) App.renderProfile(tabId);
};

window.UI = UI;
