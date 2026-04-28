/* js/teacher.js — Teacher portal rendering */

const TeacherView = {

  addedQuestions: [],

  init() {
    this.addedQuestions = [];
    this.renderDashboard();
    this.renderCreateQuiz();
    this.renderStudents();
    this.renderNotifications();
  },

  /* ── Dashboard ──────────────────────────────────────────── */
  renderDashboard() {
    const el = document.getElementById('tch-dashboard');
    if (!el) return;

    const totalStudents = DB.students.length;
    const avgAbility = Math.round(DB.students.reduce((s, st) => s + st.ability, 0) / totalStudents);
    const published = DB.quizzes.filter(q => q.published).length;

    el.innerHTML = `
      <div class="grid-4 mb-20">
        <div class="metric-card"><div class="metric-label">Active students</div><div class="metric-value">${totalStudents}</div></div>
        <div class="metric-card"><div class="metric-label">Published quizzes</div><div class="metric-value">${published}</div></div>
        <div class="metric-card"><div class="metric-label">Avg class ability</div><div class="metric-value">${avgAbility}</div></div>
        <div class="metric-card"><div class="metric-label">Question bank</div><div class="metric-value">${DB.quizzes.reduce((s,q)=>s+q.questions.length,0)}</div></div>
      </div>

      <div class="grid-2 mb-20">
        <div class="card">
          <div class="card-title">Subject performance (class avg)</div>
          <div id="tch-topic-perf"></div>
        </div>
        <div class="card">
          <div class="card-title">AI difficulty distribution</div>
          <div id="tch-diff-dist"></div>
          <hr class="divider">
          <div class="ai-chip"><span class="ai-dot"></span>AI adapting for ${DB.students.filter(s=>s.level!=='easy').length} students currently</div>
        </div>
      </div>

      <div class="card">
        <div class="row-between mb-14">
          <span class="card-title" style="margin-bottom:0">Recent quiz results</span>
        </div>
        <div id="tch-results-list"></div>
      </div>`;

    // Topic performance
    const topicEl = document.getElementById('tch-topic-perf');
    if (topicEl) {
      topicEl.innerHTML = [
        { label: 'Algebra Fundamentals',     value: 64, color: 'var(--purple)' },
        { label: "Newton's Laws",            value: 71, color: 'var(--teal)'   },
        { label: 'Periodic Table',           value: 55, color: 'var(--amber)'  },
        { label: 'CS Fundamentals',          value: 80, color: 'var(--blue)'   }
      ].map(d => Charts.progressRow(d.label, d.value, d.color)).join('');
    }

    // Difficulty distribution
    const diffEl = document.getElementById('tch-diff-dist');
    if (diffEl) {
      const easy   = DB.students.filter(s => s.level === 'easy').length;
      const medium = DB.students.filter(s => s.level === 'medium').length;
      const hard   = DB.students.filter(s => s.level === 'hard').length;
      diffEl.innerHTML = [
        { label: `Easy — ${easy} students`,   value: easy,   color: 'var(--teal)',   max: totalStudents },
        { label: `Medium — ${medium} students`, value: medium, color: 'var(--amber)', max: totalStudents },
        { label: `Hard — ${hard} students`,  value: hard,   color: 'var(--red)',    max: totalStudents }
      ].map(d => Charts.progressRow(d.label, d.value, d.color, d.max)).join('');
    }

    // Results list
    const resultsEl = document.getElementById('tch-results-list');
    if (resultsEl) {
      const results = [
        { quiz: 'Algebra Fundamentals', date: 'Yesterday',  avg: 64, done: 32, total: 38 },
        { quiz: "Newton's Laws",        date: '3 days ago', avg: 71, done: 35, total: 38 },
        { quiz: 'Periodic Table',       date: '1 week ago', avg: 55, done: 30, total: 38 }
      ];
      resultsEl.innerHTML = results.map(r => `
        <div class="list-item row-between">
          <div>
            <div class="font-500 text-sm">${r.quiz}</div>
            <div class="text-muted" style="margin-top:2px">${r.date} · ${r.done}/${r.total} completed</div>
          </div>
          <div class="row gap-8">
            <span class="badge ${r.avg >= 70 ? 'badge-teal' : r.avg >= 55 ? 'badge-amber' : 'badge-red'}">Avg ${r.avg}%</span>
            <button class="btn btn-sm" onclick="App.toast('Full analytics coming soon!')">Analyse</button>
          </div>
        </div>`).join('');
    }
  },

  /* ── Quiz Creator ───────────────────────────────────────── */
  renderCreateQuiz() {
    const el = document.getElementById('tch-create');
    if (!el) return;

    el.innerHTML = `
      <div class="section-title">Create new quiz</div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-bottom:16px">Quiz settings</h3>
          <div class="form-group">
            <label>Quiz title</label>
            <input type="text" id="q-title-inp" placeholder="e.g. Algebra Chapter 3">
          </div>
          <div class="form-group">
            <label>Subject</label>
            <select id="q-subject-inp">
              <option>Mathematics</option><option>Physics</option>
              <option>Chemistry</option><option>Biology</option>
              <option>Computer Science</option><option>English</option>
            </select>
          </div>
          <div class="form-group">
            <label>Starting difficulty</label>
            <select id="q-diff-inp">
              <option value="easy">Easy</option>
              <option value="medium" selected>Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div class="form-group">
            <label>Duration (minutes)</label>
            <input type="number" id="q-duration-inp" value="30" min="5" max="120">
          </div>
          <div class="form-group">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" id="q-adaptive-inp" checked>
              Enable AI adaptive difficulty
            </label>
          </div>
          <button class="btn btn-primary" onclick="TeacherView.createQuizAction()">Create quiz</button>
          <div id="quiz-create-msg" style="margin-top:10px"></div>
        </div>

        <div class="card">
          <h3 style="margin-bottom:16px">Question builder</h3>
          <div class="form-group">
            <label>Question text</label>
            <textarea id="new-q-text" rows="3" placeholder="Enter your question here..."></textarea>
          </div>
          <div class="form-group">
            <label>Option A</label><input type="text" id="opt-a" class="mb-8" placeholder="Option A">
            <label>Option B</label><input type="text" id="opt-b" class="mb-8" placeholder="Option B">
            <label>Option C</label><input type="text" id="opt-c" class="mb-8" placeholder="Option C">
            <label>Option D</label><input type="text" id="opt-d" placeholder="Option D">
          </div>
          <div class="form-group">
            <label>Correct answer</label>
            <select id="new-q-correct">
              <option value="0">Option A</option><option value="1">Option B</option>
              <option value="2">Option C</option><option value="3">Option D</option>
            </select>
          </div>
          <div class="form-group">
            <label>Difficulty</label>
            <select id="new-q-diff">
              <option value="easy">Easy</option>
              <option value="medium" selected>Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div class="form-group">
            <label>Explanation (shown after answer)</label>
            <input type="text" id="new-q-explain" placeholder="Brief explanation of the correct answer">
          </div>
          <button class="btn btn-success" onclick="TeacherView.addQuestionAction()">Add question</button>
          <div id="added-qs-list" style="margin-top:16px"></div>
        </div>
      </div>`;
  },

  createQuizAction() {
    const title = document.getElementById('q-title-inp').value.trim();
    if (!title) { App.toast('Please enter a quiz title.'); return; }
    const msgEl = document.getElementById('quiz-create-msg');
    if (msgEl) msgEl.innerHTML = `<div class="notif notif-success">Quiz "${title}" is ready. Add questions using the builder.</div>`;
    App.toast(`Quiz "${title}" created!`);
  },

  addQuestionAction() {
    const text    = document.getElementById('new-q-text').value.trim();
    const a       = document.getElementById('opt-a').value.trim();
    const b       = document.getElementById('opt-b').value.trim();
    const c       = document.getElementById('opt-c').value.trim();
    const d       = document.getElementById('opt-d').value.trim();
    const correct = parseInt(document.getElementById('new-q-correct').value);
    const diff    = document.getElementById('new-q-diff').value;
    const explain = document.getElementById('new-q-explain').value.trim();

    if (!text || !a || !b) { App.toast('Please enter the question and at least two options.'); return; }

    this.addedQuestions.push({ text, opts: [a, b, c, d].filter(Boolean), correct, diff, explanation: explain });
    document.getElementById('new-q-text').value = '';
    document.getElementById('opt-a').value = '';
    document.getElementById('opt-b').value = '';
    document.getElementById('opt-c').value = '';
    document.getElementById('opt-d').value = '';
    document.getElementById('new-q-explain').value = '';

    const listEl = document.getElementById('added-qs-list');
    if (listEl) {
      listEl.innerHTML = `<div class="text-muted mb-8" style="font-size:12px">${this.addedQuestions.length} question(s) added</div>` +
        this.addedQuestions.map((q, i) => `
          <div class="question-item">
            <span class="question-item-text">${i + 1}. ${q.text.substring(0, 60)}${q.text.length > 60 ? '…' : ''}</span>
            <div class="question-item-meta">
              <span class="badge ${q.diff === 'hard' ? 'badge-red' : q.diff === 'easy' ? 'badge-teal' : 'badge-amber'}">${q.diff}</span>
              <button class="btn btn-sm" onclick="TeacherView.removeQuestion(${i})" style="color:var(--red);border-color:var(--red)">Remove</button>
            </div>
          </div>`).join('');
    }
    App.toast('Question added!');
  },

  removeQuestion(idx) {
    this.addedQuestions.splice(idx, 1);
    this.addQuestionAction.call({ addedQuestions: this.addedQuestions }, null);
    const listEl = document.getElementById('added-qs-list');
    if (listEl && this.addedQuestions.length === 0) listEl.innerHTML = '';
    else if (listEl) {
      listEl.innerHTML = `<div class="text-muted mb-8" style="font-size:12px">${this.addedQuestions.length} question(s) added</div>` +
        this.addedQuestions.map((q, i) => `
          <div class="question-item">
            <span class="question-item-text">${i + 1}. ${q.text.substring(0, 60)}${q.text.length > 60 ? '…' : ''}</span>
            <div class="question-item-meta">
              <span class="badge ${q.diff === 'hard' ? 'badge-red' : q.diff === 'easy' ? 'badge-teal' : 'badge-amber'}">${q.diff}</span>
            </div>
          </div>`).join('');
    }
  },

  /* ── Students ───────────────────────────────────────────── */
  renderStudents() {
    const el = document.getElementById('tch-students');
    if (!el) return;

    el.innerHTML = `
      <div class="section-title">Student analytics</div>
      <div class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Ability</th>
              <th>Accuracy</th>
              <th>AI level</th>
              <th>Streak</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            ${DB.students.map(s => `
              <tr>
                <td>
                  <div class="font-500">${s.name}</div>
                  <div class="text-muted" style="font-size:11px">${s.email}</div>
                </td>
                <td>${s.ability}</td>
                <td>${s.accuracy}%</td>
                <td>${Charts.diffDots(s.level)}</td>
                <td>${s.streak}d</td>
                <td>${Charts.sparkline(s.trend, s.level === 'hard' ? 'var(--red)' : s.level === 'easy' ? 'var(--teal)' : 'var(--amber)')}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  },

  /* ── Notifications ──────────────────────────────────────── */
  renderNotifications() {
    const el = document.getElementById('tch-notifications');
    if (!el) return;

    el.innerHTML = `
      <div class="section-title">Send notification</div>
      <div class="card mb-20" style="max-width:500px">
        <div class="form-group">
          <label>Notification type</label>
          <select id="notif-type">
            <option>Quiz schedule</option>
            <option>Result published</option>
            <option>Reminder</option>
            <option>Important update</option>
          </select>
        </div>
        <div class="form-group">
          <label>Audience</label>
          <select id="notif-audience">
            <option>All students</option>
            <option>Grade 10</option>
            <option>Grade 11</option>
            <option>Grade 12</option>
          </select>
        </div>
        <div class="form-group">
          <label>Message</label>
          <textarea id="notif-msg" rows="3" placeholder="Enter notification message..."></textarea>
        </div>
        <button class="btn btn-primary" onclick="TeacherView.sendNotif()">Send notification</button>
      </div>

      <div class="section-title">Sent notifications</div>
      <div id="tch-sent-notifs">
        ${DB.sentNotifications.map(n => `
          <div class="notif notif-info mb-8">
            <div class="row-between mb-4">
              <span class="font-500 text-sm">${n.type}</span>
              <span class="text-xs" style="opacity:.7">${n.time} · ${n.audience}</span>
            </div>
            ${n.msg}
          </div>`).join('')}
      </div>`;
  },

  sendNotif() {
    const type     = document.getElementById('notif-type').value;
    const audience = document.getElementById('notif-audience').value;
    const msg      = document.getElementById('notif-msg').value.trim();
    if (!msg) { App.toast('Please enter a message.'); return; }

    DB.sentNotifications.unshift({ type, msg, time: 'Just now', audience });
    DB.notifications.unshift({ id: Date.now(), type: 'info', msg, time: 'Just now', read: false });

    document.getElementById('notif-msg').value = '';
    this.renderNotifications();
    // Re-render student notifications too
    StudentView.renderNotifications();
    App.toast(`Notification sent to ${audience}!`);
  }
};

/* Tab switcher for teacher */
UI.tchTab = function(el, id) {
  document.querySelectorAll('#teacher-screen .tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('#teacher-screen .tab-panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('active');
  if (id === 'tch-profile') App.renderProfile(id);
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
