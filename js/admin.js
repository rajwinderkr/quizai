/* js/admin.js — Admin portal rendering */

const AdminView = {

  init() {
    this.renderOverview();
    this.renderAIPerformance();
    this.renderUsers();
    this.renderReports();
  },

  getAllUsers() {
    return JSON.parse(localStorage.getItem('quizai_users')) || [];
  },

  getStudentRecords() {
    const users = this.getAllUsers().filter(u => u.role === 'student');
    return users.map(u => {
      const stored = JSON.parse(localStorage.getItem('quizai_studentData_' + u.email));
      return stored || DB.students.find(s => s.email === u.email) || {
        name: u.name,
        email: u.email,
        ability: 50,
        accuracy: 50,
        streak: 0,
        trend: [50],
        quizzesTaken: 0,
        quizzesCompleted: []
      };
    });
  },

  getQuizHistoryRecords() {
    const savedHistory = this.getStudentRecords().flatMap(student =>
      (student.quizzesCompleted || []).map(record => ({
        ...record,
        subject: DB.quizzes.find(q => q.title === record.title)?.subject || 'General'
      }))
    );
    return [...(DB.quizHistory || []), ...savedHistory];
  },

  isDateToday(value) {
    if (!value) return false;
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower.includes('today')) return true;
      const parsed = new Date(value);
      if (!isNaN(parsed)) {
        const todayKey = new Date().toISOString().split('T')[0];
        return parsed.toISOString().split('T')[0] === todayKey;
      }
    }
    return false;
  },

  daysAgo(value) {
    if (!value) return null;
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      const match = lower.match(/(\d+)\s*days?\s*ago/);
      if (match) return Number(match[1]);
      if (lower.includes('today')) return 0;
      const parsed = new Date(value);
      if (!isNaN(parsed)) {
        const diff = Math.floor((new Date().setHours(0,0,0,0) - parsed.setHours(0,0,0,0)) / 86400000);
        return diff;
      }
    }
    return null;
  },

  getWeeklyActivityCounts(records) {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    records.forEach(record => {
      const ago = this.daysAgo(record.date);
      if (ago !== null && ago >= 0 && ago < 7) {
        counts[6 - ago]++;
      }
    });
    return counts;
  },

  getLast7DayLabels() {
    const labels = [];
    const weekdayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      labels.push(weekdayLabels[day.getDay()]);
    }
    return labels;
  },

  formatJoinDate(user) {
    if (user.createdAt) {
      return new Date(user.createdAt).toLocaleDateString();
    }
    return 'Unknown';
  },

  getRecentRegistrations() {
    return this.getAllUsers().filter(u => this.isDateToday(u.createdAt)).length;
  },

  getNotificationsSent() {
    return (DB.sentNotifications || []).length;
  },

  getAIAdaptationEvents() {
    return (DB.aiLog || []).length;
  },

  getAverageAbilityDelta() {
    const students = this.getStudentRecords();
    if (!students.length) return 0;
    const deltas = students.map(s => {
      if (Array.isArray(s.trend) && s.trend.length > 1) {
        return s.trend[s.trend.length - 1] - s.trend[0];
      }
      return 0;
    });
    return Math.round(deltas.reduce((sum, value) => sum + value, 0) / students.length);
  },

  getAveragePrecision() {
    const students = this.getStudentRecords();
    if (!students.length) return 0;
    const total = students.reduce((sum, s) => sum + (s.accuracy || 0), 0);
    return Math.round(total / students.length);
  },

  getFlaggedQuestionsCount() {
    return (DB.aiLog || []).filter(entry => entry.action.toLowerCase().includes('flagged')).length;
  },

  getAbilityDistribution() {
    const students = this.getStudentRecords();
    const buckets = [0, 0, 0, 0, 0];
    students.forEach(s => {
      const ability = s.ability || 0;
      if (ability < 40) buckets[0]++;
      else if (ability < 55) buckets[1]++;
      else if (ability < 70) buckets[2]++;
      else if (ability < 85) buckets[3]++;
      else buckets[4]++;
    });
    return buckets;
  },

  getQuestionsCount() {
    return DB.quizzes.reduce((sum, quiz) => sum + (quiz.questions?.length || 0), 0);
  },

  getScoreRecordCount() {
    return this.getQuizHistoryRecords().length;
  },

  getQuizzesTodayCount() {
    return this.getQuizHistoryRecords().filter(record => this.isDateToday(record.date)).length;
  },

  getUsersByRole() {
    const allUsers = this.getAllUsers();
    return {
      students: allUsers.filter(u => u.role === 'student').length,
      teachers: allUsers.filter(u => u.role === 'teacher').length,
      admins: allUsers.filter(u => u.role === 'admin').length
    };
  },

  buildCSV(rows, headers) {
    const escapeValue = value => `"${String(value).replace(/"/g, '""')}"`;
    const csvRows = [headers.map(escapeValue).join(',')];
    rows.forEach(row => {
      csvRows.push(row.map(escapeValue).join(','));
    });
    return csvRows.join('\r\n');
  },

  buildExcelHtml(rows, headers) {
    const escapeXml = value => String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    const headerHtml = `<tr>${headers.map(h => `<th style="background:#f2f2f2;padding:8px;border:1px solid #ccc">${escapeXml(h)}</th>`).join('')}</tr>`;
    const rowHtml = rows.map(row => `<tr>${row.map(cell => `<td style="padding:8px;border:1px solid #ccc">${escapeXml(cell)}</td>`).join('')}</tr>`).join('');
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body><table>${headerHtml}${rowHtml}</table></body></html>`;
  },

  downloadExcelFile(filename, rows, headers) {
    const html = this.buildExcelHtml(rows, headers);
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    this.toast(filename + ' downloaded');
  },

  downloadReport(type) {
    let filename = 'report.xls';
    let headers = [];
    let rows = [];

    if (type === 'student-performance') {
      filename = 'student-performance-report.xls';
      headers = ['Name', 'Email', 'Ability', 'Accuracy', 'Streak', 'Quizzes Taken'];
      rows = this.getStudentRecords().map(s => [s.name, s.email, s.ability, `${s.accuracy}%`, s.streak, s.quizzesTaken]);
    } else if (type === 'quiz-analytics') {
      filename = 'quiz-analytics-report.xls';
      headers = ['Title', 'Subject', 'Score', 'Correct', 'Total', 'Date'];
      rows = this.getQuizHistoryRecords().map(r => [r.title, r.subject, `${r.score}%`, r.correct, r.total, r.date]);
    } else if (type === 'ai-adaptation') {
      filename = 'ai-adaptation-log.xls';
      headers = ['Time', 'User', 'Action'];
      rows = (DB.aiLog || []).map(l => [l.time, l.user, l.action]);
    } else if (type === 'notification-delivery') {
      filename = 'notification-delivery-report.xls';
      headers = ['Type', 'Message', 'Audience', 'Time'];
      rows = (DB.sentNotifications || []).map(n => [n.type, n.msg, n.audience, n.time]);
    }

    if (!rows.length) {
      this.toast('No data available for this report');
      return;
    }

    this.downloadExcelFile(filename, rows, headers);
  },

  downloadUserListCSV() {
    const headers = ['Name', 'Email', 'Role', 'Status', 'Joined'];
    const rows = this.getAllUsers().map(u => [u.name, u.email, u.role, 'Active', this.formatJoinDate(u)]);
    this.downloadExcelFile('user-list.xls', rows, headers);
  },

  openDoc(type) {
    const docs = {
      api: '<html><head><title>API reference</title></head><body><h1>API reference</h1><p>This page contains API usage details.</p></body></html>',
      ai: '<html><head><title>AI algorithm documentation</title></head><body><h1>AI algorithm documentation</h1><p>Details about adaptive scoring and IRT.</p></body></html>',
      db: '<html><head><title>Database schema (ERD)</title></head><body><h1>Database schema (ERD)</h1><p>Conceptual tables and relationships.</p></body></html>',
      usability: '<html><head><title>Usability test results</title></head><body><h1>Usability test results</h1><p>Summary of user testing and findings.</p></body></html>'
    };
    const content = docs[type] || '<html><body><p>Document not available.</p></body></html>';
    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  },

  /* ── System Overview ────────────────────────────────────── */
  renderOverview() {
    const el = document.getElementById('adm-overview');
    if (!el) return;

    const allUsers = this.getAllUsers();
    const roleCounts = this.getUsersByRole();
    const quizHistory = this.getQuizHistoryRecords();
    const quizzesToday = this.getQuizzesTodayCount();
    const aiAdaptations = this.getAIAdaptationEvents();

    el.innerHTML = `
      <div class="grid-4 mb-20">
        <div class="metric-card"><div class="metric-label">Total users</div><div class="metric-value">${allUsers.length}</div><div class="metric-sub">${roleCounts.students} students · ${roleCounts.teachers} teachers</div></div>
        <div class="metric-card"><div class="metric-label">Quizzes today</div><div class="metric-value">${quizzesToday}</div><div class="metric-sub">Active attempts</div></div>
        <div class="metric-card"><div class="metric-label">AI adaptations</div><div class="metric-value">${aiAdaptations}</div><div class="metric-sub">Recorded events</div></div>
        <div class="metric-card"><div class="metric-label">System uptime</div><div class="metric-value">99.8%</div><div class="metric-sub">Last 30 days</div></div>
      </div>

      <div class="grid-2 mb-20">
        <div class="card">
          <div class="card-title">Weekly quiz activity</div>
          <div id="adm-activity-chart"></div>
          <div style="display:flex;justify-content:space-between;margin-top:6px">
            <span class="chart-label">Mon</span><span class="chart-label">Tue</span>
            <span class="chart-label">Wed</span><span class="chart-label">Thu</span>
            <span class="chart-label">Fri</span><span class="chart-label">Sat</span>
            <span class="chart-label">Sun</span>
          </div>
        </div>
        <div class="card">
          <div class="card-title">User breakdown</div>
          <div id="adm-user-breakdown"></div>
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <div class="card-title">Database health</div>
          ${Charts.progressRow('Users table', allUsers.length, 'var(--teal)', Math.max(100, allUsers.length * 2))}
          ${Charts.progressRow('Quizzes table', DB.quizzes.length, 'var(--teal)', Math.max(20, DB.quizzes.length * 2))}
          ${Charts.progressRow('Questions bank', this.getQuestionsCount(), 'var(--teal)', Math.max(100, this.getQuestionsCount() * 2))}
          ${Charts.progressRow('Score records', this.getScoreRecordCount(), 'var(--teal)', Math.max(20, this.getScoreRecordCount() * 2))}
        </div>
        <div class="card">
          <div class="card-title">Response times</div>
          ${Charts.progressRow('API avg (ms)', 45, 'var(--green)', 200)}
          ${Charts.progressRow('DB query (ms)', 12, 'var(--green)', 100)}
          ${Charts.progressRow('AI engine (ms)', 180, 'var(--amber)', 500)}
          ${Charts.progressRow('Auth (ms)', 22, 'var(--green)', 100)}
        </div>
        <div class="card">
          <div class="card-title">Today's summary</div>
          <div class="list-item row-between"><span class="text-sm">New registrations</span><span class="font-500">${this.getRecentRegistrations()}</span></div>
          <div class="list-item row-between"><span class="text-sm">Quizzes completed</span><span class="font-500">${quizzesToday}</span></div>
          <div class="list-item row-between"><span class="text-sm">AI level changes</span><span class="font-500">${aiAdaptations}</span></div>
          <div class="list-item row-between"><span class="text-sm">Notifications sent</span><span class="font-500">${this.getNotificationsSent()}</span></div>
          <div class="list-item row-between"><span class="text-sm">Errors logged</span><span class="font-500 text-muted">0</span></div>
        </div>
      </div>`;

    Charts.bars('adm-activity-chart',
      this.getWeeklyActivityCounts(quizHistory),
      this.getLast7DayLabels(),
      'var(--purple)');

    Charts.donutSegments([
      { label: `Students — ${DB.students.length}`,     value: DB.students.length,  color: 'var(--purple)' },
      { label: `Teachers — ${DB.teachers.length}`,     value: DB.teachers.length,  color: 'var(--teal)'   },
      { label: 'Admins — 1',                           value: 1,                   color: 'var(--amber)'  }
    ], 'adm-user-breakdown');
  },

  /* ── AI Performance ─────────────────────────────────────── */
  renderAIPerformance() {
    const el = document.getElementById('adm-ai');
    if (!el) return;

    const irtData = [
      { label: 'Q101 — Algebra basics',         a: 0.8,  b: -1.2, diff: 'easy'   },
      { label: 'Q102 — Linear equations',       a: 1.0,  b:  0.1, diff: 'medium' },
      { label: 'Q103 — Functions',              a: 1.1,  b:  0.3, diff: 'medium' },
      { label: 'Q104 — Quadratics',             a: 1.3,  b:  1.4, diff: 'hard'   },
      { label: 'Q201 — Newton 1st law',         a: 0.7,  b: -1.0, diff: 'easy'   },
      { label: 'Q205 — Acceleration calc',      a: 1.3,  b:  1.2, diff: 'hard'   },
      { label: 'Q305 — Electronegativity',      a: 1.3,  b:  1.5, diff: 'hard'   },
      { label: 'Q403 — Time complexity',        a: 1.4,  b:  1.6, diff: 'hard'   }
    ];

    el.innerHTML = `
      <div class="grid-3 mb-20">
        <div class="metric-card"><div class="metric-label">Model precision</div><div class="metric-value">${this.getAveragePrecision()}%</div><div class="metric-sub">Ability prediction</div></div>
        <div class="metric-card"><div class="metric-label">Avg ability delta</div><div class="metric-value">+${this.getAverageAbilityDelta()}</div><div class="metric-sub">Per student</div></div>
        <div class="metric-card"><div class="metric-label">Flagged questions</div><div class="metric-value">${this.getFlaggedQuestionsCount()}</div><div class="metric-sub">Needs review</div></div>
      </div>

      <div class="grid-2 mb-20">
        <div class="card">
          <div class="card-title">Ability distribution across students</div>
          <div id="adm-ability-dist"></div>
          <div style="display:flex;justify-content:space-between;margin-top:6px">
            <span class="chart-label">&lt;40</span><span class="chart-label">40–55</span>
            <span class="chart-label">55–70</span><span class="chart-label">70–85</span>
            <span class="chart-label">&gt;85</span>
          </div>
        </div>
        <div class="card">
          <div class="card-title">AI algorithm settings</div>
          ${Charts.progressRow('Learning rate (α)', 40, 'var(--purple)', 100)}
          ${Charts.progressRow('IRT weight', 80, 'var(--teal)', 100)}
          ${Charts.progressRow('Difficulty step', 60, 'var(--amber)', 100)}
          <hr class="divider">
          <div class="text-muted text-sm">Model: 2-Parameter Logistic IRT (2PL)</div>
          <div class="text-muted text-sm mt-8">Update: Newton-Raphson gradient step</div>
        </div>
      </div>

      <div class="card mb-20">
        <div class="card-title">IRT calibration — question parameters</div>
        ${irtData.map(q => `
          <div class="irt-row">
            <span class="irt-label">${q.label}</span>
            <span class="irt-params">a = ${q.a} (discrimination) · b = ${q.b} (difficulty)</span>
            <span class="badge ${q.diff === 'hard' ? 'badge-red' : q.diff === 'easy' ? 'badge-teal' : 'badge-amber'}">${q.diff}</span>
          </div>`).join('')}
      </div>

      <div class="card">
        <div class="card-title">Adaptive algorithm log</div>
        ${DB.aiLog.map(l => `
          <div class="log-entry">
            <span class="log-time">${l.time}</span>
            <span class="log-user">${l.user}</span>
            <div class="log-action">${l.action}</div>
          </div>`).join('')}
      </div>`;

    // Ability distribution bars
    const buckets = [0, 0, 0, 0, 0];
    DB.students.forEach(s => {
      if (s.ability < 40) buckets[0]++;
      else if (s.ability < 55) buckets[1]++;
      else if (s.ability < 70) buckets[2]++;
      else if (s.ability < 85) buckets[3]++;
      else buckets[4]++;
    });
    Charts.bars('adm-ability-dist', buckets, null,
      ['var(--teal)', 'var(--teal)', 'var(--amber)', 'var(--red)', 'var(--red)']);
  },

  /* ── Users ──────────────────────────────────────────────── */
  renderUsers() {
    const el = document.getElementById('adm-users');
    if (!el) return;

    const allUsers = this.getAllUsers().map(u => ({
      name: u.name,
      email: u.email,
      role: u.role,
      status: 'Active',
      joined: this.formatJoinDate(u)
    }));

    el.innerHTML = `
      <div class="row-between mb-16">
        <div class="section-title" style="margin-bottom:0">All users (${allUsers.length})</div>
        <button class="btn btn-primary btn-sm" onclick="AdminView.downloadUserListCSV()">Export CSV</button>
      </div>
      <div class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${allUsers.map(u => `
              <tr>
                <td class="font-500">${u.name}</td>
                <td class="text-muted">${u.email}</td>
                <td><span class="badge ${u.role === 'admin' ? 'badge-amber' : u.role === 'teacher' ? 'badge-teal' : 'badge-purple'}">${u.role.charAt(0).toUpperCase() + u.role.slice(1)}</span></td>
                <td><span class="badge badge-green">${u.status}</span></td>
                <td class="text-muted">${u.joined}</td>
                <td>
                  <button class="btn btn-sm" onclick="AdminView.startEditUser('${u.email}')">Edit</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  },

  /* ── Reports ────────────────────────────────────────────── */
  renderReports() {
    const el = document.getElementById('adm-reports');
    if (!el) return;

    el.innerHTML = `
      <div class="section-title">Reports &amp; analytics</div>
      <div class="grid-2 mb-20">
        <div class="card">
          <div class="card-title">Export reports</div>
          <div class="col">
            <button class="btn" onclick="AdminView.downloadReport('student-performance')">Student performance report</button>
            <button class="btn" onclick="AdminView.downloadReport('quiz-analytics')">Quiz analytics report</button>
            <button class="btn" onclick="AdminView.downloadReport('ai-adaptation')">AI adaptation log</button>
            <button class="btn" onclick="AdminView.downloadReport('notification-delivery')">Notification delivery report</button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">System documentation</div>
          <div class="col">
            <button class="btn btn-ghost" onclick="AdminView.openDoc('api')">API reference</button>
            <button class="btn btn-ghost" onclick="AdminView.openDoc('ai')">AI algorithm documentation</button>
            <button class="btn btn-ghost" onclick="AdminView.openDoc('db')">Database schema (ERD)</button>
            <button class="btn btn-ghost" onclick="AdminView.openDoc('usability')">Usability test results</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Project documentation</div>
        <div class="list-item row-between">
          <div><div class="font-500 text-sm">System architecture</div><div class="text-muted" style="font-size:12px">Frontend, backend, AI engine layers</div></div>
          <span class="badge badge-green">Complete</span>
        </div>
        <div class="list-item row-between">
          <div><div class="font-500 text-sm">IRT model documentation</div><div class="text-muted" style="font-size:12px">2PL model, parameter estimation, scoring</div></div>
          <span class="badge badge-green">Complete</span>
        </div>
        <div class="list-item row-between">
          <div><div class="font-500 text-sm">API endpoint reference</div><div class="text-muted" style="font-size:12px">Auth, quiz, student, admin routes</div></div>
          <span class="badge badge-amber">In progress</span>
        </div>
        <div class="list-item row-between">
          <div><div class="font-500 text-sm">Usability test report</div><div class="text-muted" style="font-size:12px">20 student sessions, SUS score 84/100</div></div>
          <span class="badge badge-green">Complete</span>
        </div>
        <div class="list-item row-between">
          <div><div class="font-500 text-sm">Deployment guide</div><div class="text-muted" style="font-size:12px">Docker, Nginx, PostgreSQL setup</div></div>
          <span class="badge badge-amber">In progress</span>
        </div>
      </div>`;
  }
};

/* Tab switcher for admin */
UI.admTab = function(el, id) {
  document.querySelectorAll('#admin-screen .tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('#admin-screen .tab-panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('active');
  if (id === 'adm-profile') App.renderProfile(id);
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
