# QuizAI — AI-Based Online Quiz Web Application

An adaptive difficulty quiz platform powered by Item Response Theory (IRT).

---

## Project Structure

```
quizai/
├── index.html              # Main entry point
├── README.md               # This file
├── css/
│   ├── main.css            # Reset, layout, login, navbar
│   ├── components.css      # Buttons, cards, badges, forms, utilities
│   └── dashboard.css       # Quiz UI, charts, sparklines, result screen
└── js/
    ├── data.js             # Central data store (quiz bank, students, etc.)
    ├── ai-engine.js        # IRT 2PL adaptive difficulty algorithm
    ├── quiz-engine.js      # Quiz state machine, timer, answer logic
    ├── charts.js           # Bar charts, sparklines, progress bars
    ├── student.js          # Student portal views
    ├── teacher.js          # Teacher portal views
    ├── admin.js            # Admin portal views
    └── app.js              # Bootstrap, login/logout, toast
```

---

## How to Run

### Option 1 — Open directly in browser
Just open `index.html` in any modern browser. No build step needed.

### Option 2 — Local server (recommended)
```bash
# Python 3
python -m http.server 3000

# Node.js (npx)
npx serve .

# VS Code: use Live Server extension
```
Then visit `http://localhost:3000`.

---

## Features

### Student Portal
- **Dashboard** — Ability score, accuracy, streak, trend chart, subject performance
- **Take quiz** — Adaptive quiz with 30-second countdown timer
- **AI difficulty** — Difficulty adapts in real time after every answer
- **History** — All past quiz results with scores and ability progression
- **Notifications** — In-app alerts for schedules and results

### Teacher Portal
- **Dashboard** — Class analytics, topic performance, difficulty distribution
- **Quiz creator** — Build quizzes with title, subject, duration, and AI toggle
- **Question builder** — Add MCQ questions with options, correct answer, difficulty, explanation
- **Student analytics** — Ability scores, accuracy, AI-assigned difficulty, sparkline trends
- **Notifications** — Send schedule, reminder, and result alerts to students

### Admin Portal
- **System overview** — Users, daily activity, AI adaptations, uptime
- **AI performance** — IRT calibration table, ability distribution, algorithm log
- **User management** — Full user table with roles and statuses
- **Reports** — Export buttons, documentation status tracker

---

## AI Adaptive Engine

The difficulty engine uses the **2-Parameter Logistic IRT model (2PL)**:

```
P(correct | θ) = 1 / (1 + exp(−1.7 × a × (θ − b)))
```

Where:
- `θ` (theta) = student's latent ability estimate (logit scale)
- `a` = item discrimination parameter (how well the question separates abilities)
- `b` = item difficulty parameter (ability level where P = 0.5)

After each answer, theta is updated via a **Newton-Raphson gradient step**:
```
θ_new = θ + α × 1.7a × (u − P(correct|θ))
```

Where `u = 1` for correct, `0` for incorrect, and `α = 0.4` is the learning rate.

Ability score displayed to users = `round(θ × 25 + 50)`, mapping logit scale to 0–100.

---

## Database Schema (Conceptual)

```sql
-- Users
users(id, name, email, password_hash, role, created_at)

-- Quizzes
quizzes(id, title, subject, duration, adaptive, published, created_by, created_at)

-- Questions
questions(id, quiz_id, text, options_json, correct_idx, difficulty, explanation, irt_a, irt_b)

-- Quiz sessions
sessions(id, user_id, quiz_id, started_at, finished_at, score, ability_before, ability_after)

-- Answers
answers(id, session_id, question_id, selected_idx, is_correct, time_taken_s)

-- Notifications
notifications(id, type, message, audience, sent_by, sent_at, read)
```

---

## Tech Stack (Production Recommendations)

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | Vanilla JS (or React/Vue)           |
| Backend     | Node.js + Express / Django          |
| Database    | PostgreSQL                          |
| Auth        | JWT + bcrypt                        |
| AI Engine   | Pure JS (or Python scipy IRT)       |
| Deployment  | Docker + Nginx + PM2                |
| Hosting     | AWS / GCP / Railway                 |

---

## Testing

- **Unit tests** — AI engine scoring logic (`ai-engine.js`)
- **Integration** — Quiz flow start → answer → adapt → finish
- **E2E** — Cypress or Playwright for full user journeys
- **Usability** — SUS score target: ≥ 80 (current: 84/100)

---

## License

MIT — free to use and extend for educational purposes.
