/* js/app.js — Application bootstrap & routing */

const App = {

  currentRole: null,
  currentUser: null,

  // Initialize users with demo accounts
  initializeUsers() {
    let users = JSON.parse(localStorage.getItem('quizai_users')) || [];
    if (users.length === 0) {
      const now = new Date().toISOString();
      users = [
        { email: 'demo@quizai.com', password: 'demo1234', name: 'Arjun Sharma', role: 'student', createdAt: now },
        { email: 'teacher@quizai.com', password: 'demo1234', name: 'Dr. Priya Mehta', role: 'teacher', createdAt: now },
        { email: 'admin@quizai.com', password: 'demo1234', name: 'Administrator', role: 'admin', createdAt: now }
      ];
      localStorage.setItem('quizai_users', JSON.stringify(users));
    } else {
      let updated = false;
      users = users.map(u => {
        if (!u.createdAt) {
          updated = true;
          return { ...u, createdAt: new Date().toISOString() };
        }
        return u;
      });
      if (updated) localStorage.setItem('quizai_users', JSON.stringify(users));
    }
  },

  init() {
    // Add toast container
    const toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
    
    // Initialize users
    this.initializeUsers();
    
    console.log('QuizAI initialised.');
  },

  login(role) {
    // If role passed (demo login), try demo login
    if (role) {
      return this.demoLogin(role);
    }

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-pass').value;
    const selectRole = document.getElementById('login-role').value;

    // Validation
    if (!email) { this.toast('Please enter your email'); return; }
    if (!password) { this.toast('Please enter your password'); return; }

    // Check credentials
    const users = JSON.parse(localStorage.getItem('quizai_users')) || [];
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
      this.toast('Invalid email or password');
      return;
    }

    if (user.role !== selectRole) {
      this.toast('This account is registered as ' + user.role + ', not ' + selectRole);
      return;
    }

    // Successful login
    this.currentRole = user.role;
    this.currentUser = user;
    localStorage.setItem('quizai_currentUser', JSON.stringify(user));

    // Hide all screens
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));

    const screen = document.getElementById(user.role + '-screen');
    if (!screen) { alert('Unknown role: ' + user.role); return; }
    screen.classList.add('active');

    // Set name display and avatar
    const rolePrefix = user.role.substring(0, 3);
    const nameEl = document.getElementById(rolePrefix + '-name-display');
    if (nameEl) nameEl.textContent = user.name;

    // Update avatar with initials
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    const avatarEl = document.getElementById(rolePrefix + '-avatar');
    if (avatarEl) avatarEl.textContent = initials;

    // Init correct view
    if (user.role === 'student') StudentView.init();
    if (user.role === 'teacher') TeacherView.init();
    if (user.role === 'admin') AdminView.init();

    this.toast('Welcome, ' + user.name + '!');
  },

  demoLogin(role) {
    const users = JSON.parse(localStorage.getItem('quizai_users')) || [];
    const user = users.find(u => u.role === role);

    if (!user) { alert('Demo user not found'); return; }

    this.currentRole = user.role;
    this.currentUser = user;
    localStorage.setItem('quizai_currentUser', JSON.stringify(user));

    // Hide all screens
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));

    const screen = document.getElementById(user.role + '-screen');
    if (!screen) { alert('Unknown role: ' + user.role); return; }
    screen.classList.add('active');

    // Set name display and avatar
    const rolePrefix = user.role.substring(0, 3);
    const nameEl = document.getElementById(rolePrefix + '-name-display');
    if (nameEl) nameEl.textContent = user.name;

    // Update avatar with initials
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    const avatarEl = document.getElementById(rolePrefix + '-avatar');
    if (avatarEl) avatarEl.textContent = initials;

    // Init correct view
    if (user.role === 'student') StudentView.init();
    if (user.role === 'teacher') TeacherView.init();
    if (user.role === 'admin') AdminView.init();

    this.toast('Demo login as ' + user.name);
  },

  logout() {
    QuizEngine.stop();
    this.currentRole = null;
    this.currentUser = null;
    localStorage.removeItem('quizai_currentUser');
    
    // Clear login form
    document.getElementById('login-email').value = '';
    document.getElementById('login-pass').value = '';
    
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('login-screen').classList.add('active');
    this.toast('Logged out successfully');
  },

  // Get current student data
  getCurrentStudentData() {
    if (!this.currentUser || this.currentUser.role !== 'student') return null;
    
    // Try to get from localStorage first
    const savedData = JSON.parse(localStorage.getItem('quizai_studentData_' + this.currentUser.email));
    if (savedData) return savedData;
    
    // Create initial student data based on user/email
    const demoStudents = {
      'demo@quizai.com': { name: "Arjun Sharma",    email: "demo@quizai.com",   ability: 72, accuracy: 68, level: "medium", streak: 5, lastQuizDate: null, trend: [50,55,60,58,65,70,72], quizzesTaken: 0, quizzesCompleted: [] },
      'arjun@school.edu': { name: "Arjun Sharma",    email: "arjun@school.edu",   ability: 72, accuracy: 68, level: "medium", streak: 5, lastQuizDate: null, trend: [50,55,60,58,65,70,72], quizzesTaken: 0, quizzesCompleted: [] },
    };
    
    const student = demoStudents[this.currentUser.email] || {
      name: this.currentUser.name,
      email: this.currentUser.email,
      ability: 50,
      accuracy: 50,
      level: "easy",
      streak: 0,
      lastQuizDate: null,
      trend: [50],
      quizzesTaken: 0,
      quizzesCompleted: [],
      quizzesStarted: []
    };
    
    localStorage.setItem('quizai_studentData_' + this.currentUser.email, JSON.stringify(student));
    return student;
  },

  saveStudentData(data) {
    if (this.currentUser && this.currentUser.role === 'student') {
      localStorage.setItem('quizai_studentData_' + this.currentUser.email, JSON.stringify(data));
    }
  },

  toggleSignup(event) {
    event.preventDefault();
    const loginCard = document.getElementById('login-card');
    const signupCard = document.getElementById('signup-card');
    
    loginCard.classList.toggle('hidden');
    signupCard.classList.toggle('hidden');
  },

  signup() {
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const pass = document.getElementById('signup-pass').value;
    const confirm = document.getElementById('signup-confirm').value;
    const role = document.getElementById('signup-role').value;

    // Validation
    if (!name) { this.toast('Please enter your name'); return; }
    if (!email) { this.toast('Please enter your email'); return; }
    if (!email.includes('@')) { this.toast('Please enter a valid email'); return; }
    if (!pass) { this.toast('Please enter a password'); return; }
    if (pass.length < 8) { this.toast('Password must be at least 8 characters'); return; }
    if (pass !== confirm) { this.toast('Passwords do not match'); return; }

    // Check if email already exists
    const users = JSON.parse(localStorage.getItem('quizai_users')) || [];
    if (users.find(u => u.email === email)) {
      this.toast('Email already registered');
      return;
    }

    // Save new user
    const newUser = { email, password: pass, name, role, createdAt: new Date().toISOString() };
    users.push(newUser);
    localStorage.setItem('quizai_users', JSON.stringify(users));

    this.toast('Account created successfully!');
    
    // Clear signup form
    document.getElementById('signup-name').value = '';
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-pass').value = '';
    document.getElementById('signup-confirm').value = '';
    
    // Return to login form
    this.toggleSignup({preventDefault: () => {}});
    
    // Auto-fill email for convenience
    document.getElementById('login-email').value = email;
    document.getElementById('login-pass').value = '';
  },

  toast(msg, duration) {
    duration = duration || 2800;
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), duration);
  },

  renderProfile(panelId) {
    if (!this.currentUser) return;

    const user = this.currentUser;
    const avatarColors = { student: 'avatar-purple', teacher: 'avatar-teal', admin: 'avatar-amber' };
    const avatarBg = avatarColors[user.role] || 'avatar-purple';
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    
    // Determine dashboard tab ID
    const dashboardTab = user.role === 'student' ? 'stu-dashboard' : user.role === 'teacher' ? 'tch-dashboard' : 'adm-overview';

    const panel = document.getElementById(panelId);
    if (!panel) return;

    panel.innerHTML = `
      <div style="margin-bottom: 16px;">
        <button class="btn btn-sm" onclick="UI.goToTab('${dashboardTab}')" style="gap: 6px;">
          <span style="font-size: 16px;">←</span> Back to Dashboard
        </button>
      </div>

      <div class="profile-card">
        <div class="profile-header">
          <div class="profile-avatar ${avatarBg}">${initials}</div>
          <div class="profile-info">
            <h3 id="profile-display-name">${user.name}</h3>
            <p>${user.email}</p>
            <p style="text-transform: capitalize; margin-top: 4px;">${user.role}</p>
          </div>
        </div>

        <div class="profile-section">
          <label>Full Name</label>
          <input type="text" id="profile-name-input" value="${user.name}" placeholder="Your full name" />
        </div>

        <div class="profile-section">
          <label>Email</label>
          <input type="email" id="profile-email-input" value="${user.email}" disabled style="opacity: 0.6;" />
          <p class="text-muted" style="margin-top: 4px;">Email cannot be changed</p>
        </div>

        <div class="profile-section">
          <label>Change Password</label>
          <input type="password" id="profile-old-pass" placeholder="Current password" />
          <input type="password" id="profile-new-pass" placeholder="New password (min 8 characters)" style="margin-top: 8px;" />
          <input type="password" id="profile-confirm-pass" placeholder="Confirm new password" style="margin-top: 8px;" />
        </div>

        <div class="profile-actions">
          <button class="btn btn-primary" onclick="App.updateProfile()">Save Changes</button>
          <button class="btn" onclick="App.logout()" style="background: var(--red-l); color: var(--red);">Logout</button>
        </div>
      </div>
    `;
  },

  updateProfile() {
    const newName = document.getElementById('profile-name-input').value.trim();
    const oldPass = document.getElementById('profile-old-pass').value;
    const newPass = document.getElementById('profile-new-pass').value;
    const confirmPass = document.getElementById('profile-confirm-pass').value;

    if (!newName) {
      this.toast('Please enter your name');
      return;
    }

    // Get all users
    const users = JSON.parse(localStorage.getItem('quizai_users')) || [];
    const userIndex = users.findIndex(u => u.email === this.currentUser.email);

    if (userIndex === -1) {
      this.toast('User not found');
      return;
    }

    // Verify old password if changing password
    if (oldPass || newPass || confirmPass) {
      if (!oldPass) {
        this.toast('Please enter your current password');
        return;
      }
      if (users[userIndex].password !== oldPass) {
        this.toast('Current password is incorrect');
        return;
      }
      if (!newPass) {
        this.toast('Please enter a new password');
        return;
      }
      if (newPass.length < 8) {
        this.toast('Password must be at least 8 characters');
        return;
      }
      if (newPass !== confirmPass) {
        this.toast('New passwords do not match');
        return;
      }

      users[userIndex].password = newPass;
    }

    // Update name
    users[userIndex].name = newName;
    this.currentUser.name = newName;

    // Save to localStorage
    localStorage.setItem('quizai_users', JSON.stringify(users));
    localStorage.setItem('quizai_currentUser', JSON.stringify(this.currentUser));

    // Update display name
    const rolePrefix = this.currentUser.role.substring(0, 3);
    const nameEl = document.getElementById(rolePrefix + '-name-display');
    if (nameEl) nameEl.textContent = newName;

    // Update avatar with new initials
    const initials = newName.split(' ').map(n => n[0]).join('').toUpperCase();
    const avatarEl = document.getElementById(rolePrefix + '-avatar');
    if (avatarEl) avatarEl.textContent = initials;

    // Clear password fields
    document.getElementById('profile-old-pass').value = '';
    document.getElementById('profile-new-pass').value = '';
    document.getElementById('profile-confirm-pass').value = '';

    this.toast('Profile updated successfully!');
  }
};

// Bootstrap
document.addEventListener('DOMContentLoaded', () => App.init());
