/* js/data.js — Central data store for QuizAI */

const DB = {

  /* ── Quiz bank ─────────────────────────────────────────── */
  quizzes: [
    {
      id: 1,
      title: "Algebra Fundamentals",
      subject: "Mathematics",
      duration: 30,
      adaptive: true,
      published: true,
      createdBy: "Dr. Priya Mehta",
      questions: [
        { id: 101, text: "What is the value of x in 2x + 6 = 14?",
          opts: ["2","3","4","5"], correct: 2, diff: "easy",
          explanation: "2x = 14 − 6 = 8, so x = 4." },
        { id: 102, text: "Solve: 3(x − 2) = 12",
          opts: ["6","2","4","8"], correct: 0, diff: "medium",
          explanation: "3x − 6 = 12 → 3x = 18 → x = 6." },
        { id: 103, text: "If f(x) = x² − 4, what is f(3)?",
          opts: ["5","9","3","13"], correct: 0, diff: "medium",
          explanation: "f(3) = 9 − 4 = 5." },
        { id: 104, text: "Find the roots of x² − 5x + 6 = 0",
          opts: ["2 and 3","1 and 6","3 and 4","−2 and −3"], correct: 0, diff: "hard",
          explanation: "Factor: (x−2)(x−3) = 0 → x = 2 or 3." },
        { id: 105, text: "What is the slope of the line 3x − 2y = 8?",
          opts: ["3/2","2/3","−3/2","3"], correct: 0, diff: "hard",
          explanation: "Rearrange: y = (3/2)x − 4. Slope = 3/2." },
        { id: 106, text: "Simplify: (a²b³)/(ab²)",
          opts: ["ab","ab³","a²b","a³b⁵"], correct: 0, diff: "easy",
          explanation: "a²/a = a, b³/b² = b. Result = ab." }
      ]
    },
    {
      id: 2,
      title: "Newton's Laws of Motion",
      subject: "Physics",
      duration: 25,
      adaptive: true,
      published: true,
      createdBy: "Dr. Priya Mehta",
      questions: [
        { id: 201, text: "Newton's first law is also called the Law of ___",
          opts: ["Gravitation","Inertia","Acceleration","Momentum"], correct: 1, diff: "easy",
          explanation: "Newton's 1st law — the law of inertia — states that a body at rest stays at rest unless acted on by a net force." },
        { id: 202, text: "F = ma is Newton's ___ law",
          opts: ["1st","2nd","3rd","4th"], correct: 1, diff: "easy",
          explanation: "Force equals mass times acceleration — Newton's second law." },
        { id: 203, text: "A 5 kg object accelerates at 3 m/s². What net force acts on it?",
          opts: ["8 N","15 N","2 N","1.67 N"], correct: 1, diff: "medium",
          explanation: "F = ma = 5 × 3 = 15 N." },
        { id: 204, text: "Action and reaction forces act on ___ objects",
          opts: ["the same","different","imaginary","static"], correct: 1, diff: "medium",
          explanation: "Newton's 3rd law: action-reaction pairs always act on two different objects." },
        { id: 205, text: "A 10 kg block on a frictionless surface. Applied force = 25 N. Acceleration = ?",
          opts: ["2.5 m/s²","250 m/s²","0.4 m/s²","10 m/s²"], correct: 0, diff: "hard",
          explanation: "a = F/m = 25/10 = 2.5 m/s²." },
        { id: 206, text: "Which quantity remains constant in an isolated system?",
          opts: ["Velocity","Acceleration","Momentum","Force"], correct: 2, diff: "hard",
          explanation: "Conservation of momentum: total momentum is constant when no external force acts." }
      ]
    },
    {
      id: 3,
      title: "Periodic Table Basics",
      subject: "Chemistry",
      duration: 20,
      adaptive: true,
      published: true,
      createdBy: "Dr. Priya Mehta",
      questions: [
        { id: 301, text: "What is the chemical symbol for Gold?",
          opts: ["Go","Gd","Au","Ag"], correct: 2, diff: "easy",
          explanation: "Au comes from the Latin word 'Aurum'." },
        { id: 302, text: "How many elements are in Period 2?",
          opts: ["2","8","18","32"], correct: 1, diff: "medium",
          explanation: "Period 2 has 8 elements: Li, Be, B, C, N, O, F, Ne." },
        { id: 303, text: "Which group contains the noble gases?",
          opts: ["Group 1","Group 2","Group 17","Group 18"], correct: 3, diff: "easy",
          explanation: "Noble gases occupy Group 18 (He, Ne, Ar, Kr, Xe, Rn)." },
        { id: 304, text: "What is the atomic number of Carbon?",
          opts: ["6","12","8","14"], correct: 0, diff: "easy",
          explanation: "Carbon (C) has atomic number 6 — 6 protons in its nucleus." },
        { id: 305, text: "Which element has the highest electronegativity?",
          opts: ["Oxygen","Nitrogen","Chlorine","Fluorine"], correct: 3, diff: "hard",
          explanation: "Fluorine (F) is the most electronegative element on the Pauling scale (3.98)." }
      ]
    },
    {
      id: 4,
      title: "Computer Science Fundamentals",
      subject: "Computer Science",
      duration: 30,
      adaptive: true,
      published: true,
      createdBy: "Dr. Priya Mehta",
      questions: [
        { id: 401, text: "What does CPU stand for?",
          opts: ["Central Processing Unit","Computer Personal Unit","Central Program Utility","Core Processing Unit"], correct: 0, diff: "easy",
          explanation: "CPU = Central Processing Unit — the main processing chip of a computer." },
        { id: 402, text: "Which data structure uses LIFO order?",
          opts: ["Queue","Linked List","Stack","Tree"], correct: 2, diff: "medium",
          explanation: "Stack follows LIFO (Last In, First Out) — like a stack of plates." },
        { id: 403, text: "What is the time complexity of binary search?",
          opts: ["O(n)","O(n²)","O(log n)","O(1)"], correct: 2, diff: "hard",
          explanation: "Binary search halves the search space each step → O(log n)." },
        { id: 404, text: "In OOP, what is encapsulation?",
          opts: ["Hiding internal state","Multiple inheritance","Method overriding","Pointer arithmetic"], correct: 0, diff: "medium",
          explanation: "Encapsulation bundles data and methods together, hiding internal implementation details." },
        { id: 405, text: "What is a primary key in a relational database?",
          opts: ["Any column","A column that uniquely identifies each row","Foreign key","Index column"], correct: 1, diff: "medium",
          explanation: "A primary key uniquely identifies every row in a table and cannot be NULL." }
      ]
    }
  ],

  /* ── Students ──────────────────────────────────────────── */
  students: [
    { id: 1, name: "Arjun Sharma",    email: "arjun@school.edu",   ability: 72, accuracy: 68, level: "medium", streak: 5,  trend: [50,55,60,58,65,70,72], quizzesTaken: 14 },
    { id: 2, name: "Priya Patel",     email: "priya@school.edu",   ability: 85, accuracy: 82, level: "hard",   streak: 12, trend: [60,68,72,78,80,83,85], quizzesTaken: 22 },
    { id: 3, name: "Rahul Singh",     email: "rahul@school.edu",   ability: 45, accuracy: 41, level: "easy",   streak: 1,  trend: [40,42,38,44,43,45,45], quizzesTaken: 8  },
    { id: 4, name: "Ananya Gupta",    email: "ananya@school.edu",  ability: 91, accuracy: 89, level: "hard",   streak: 20, trend: [75,80,85,87,88,90,91], quizzesTaken: 31 },
    { id: 5, name: "Vikram Kumar",    email: "vikram@school.edu",  ability: 60, accuracy: 55, level: "medium", streak: 3,  trend: [50,52,55,58,57,60,60], quizzesTaken: 11 },
    { id: 6, name: "Sneha Reddy",     email: "sneha@school.edu",   ability: 77, accuracy: 74, level: "medium", streak: 7,  trend: [55,60,65,68,72,75,77], quizzesTaken: 18 },
    { id: 7, name: "Karan Malhotra",  email: "karan@school.edu",   ability: 38, accuracy: 35, level: "easy",   streak: 0,  trend: [45,40,38,35,38,37,38], quizzesTaken: 6  },
    { id: 8, name: "Deepika Nair",    email: "deepika@school.edu", ability: 88, accuracy: 85, level: "hard",   streak: 15, trend: [70,74,78,82,85,87,88], quizzesTaken: 25 }
  ],

  /* ── Teachers ──────────────────────────────────────────── */
  teachers: [
    { id: 1, name: "Dr. Priya Mehta",   email: "priya.m@school.edu",  subject: "Mathematics & Physics", quizzesCreated: 12 },
    { id: 2, name: "Prof. Anil Sharma", email: "anil.s@school.edu",   subject: "Chemistry & Biology",   quizzesCreated: 8  },
    { id: 3, name: "Ms. Kavya Rao",     email: "kavya.r@school.edu",  subject: "Computer Science",      quizzesCreated: 6  }
  ],

  /* ── Notifications ─────────────────────────────────────── */
  notifications: [
    { id: 1, type: "info",    msg: "Mathematics quiz scheduled for tomorrow at 10:00 AM",       time: "2h ago",   read: false },
    { id: 2, type: "success", msg: "Your Physics quiz result is published — you scored 78%",    time: "5h ago",   read: false },
    { id: 3, type: "warn",    msg: "Reminder: Chemistry quiz is due in 2 days",                 time: "1d ago",   read: true  },
    { id: 4, type: "info",    msg: "New quiz 'CS Fundamentals' is now available",               time: "2d ago",   read: true  },
    { id: 5, type: "success", msg: "You completed a 5-day streak! Keep it up.",                 time: "3d ago",   read: true  }
  ],

  /* ── Quiz history (pre-seeded) ─────────────────────────── */
  quizHistory: [
    { title: "Algebra Fundamentals",       subject: "Mathematics",     score: 68, ability: 72, date: "3 days ago",  correct: 4, total: 6 },
    { title: "Newton's Laws of Motion",    subject: "Physics",         score: 78, ability: 80, date: "5 days ago",  correct: 4, total: 5 },
    { title: "Periodic Table Basics",      subject: "Chemistry",       score: 55, ability: 65, date: "1 week ago",  correct: 3, total: 5 },
    { title: "CS Fundamentals",            subject: "Computer Science", score: 80, ability: 82, date: "2 weeks ago", correct: 4, total: 5 }
  ],

  /* ── AI log ────────────────────────────────────────────── */
  aiLog: [
    { time: "09:42", user: "Arjun Sharma",   action: "Difficulty upgraded: easy → medium after 3 consecutive correct answers" },
    { time: "09:38", user: "Rahul Singh",    action: "Difficulty downgraded: medium → easy after 2 incorrect answers" },
    { time: "09:31", user: "Ananya Gupta",   action: "Difficulty maintained: hard (ability score 91, accuracy 89%)" },
    { time: "09:28", user: "Vikram Kumar",   action: "Question re-selected: original question flagged as ambiguous by AI" },
    { time: "09:15", user: "Priya Patel",    action: "Ability score updated: 83 → 85 after perfect round on hard difficulty" },
    { time: "08:55", user: "Karan Malhotra", action: "Difficulty downgraded: easy maintained (ability score 38)" },
    { time: "08:40", user: "Deepika Nair",   action: "Difficulty upgraded: medium → hard after 5 consecutive correct answers" }
  ],

  /* ── Sent notifications ────────────────────────────────── */
  sentNotifications: [
    { type: "Quiz schedule", msg: "Algebra quiz on Friday at 9:00 AM",        time: "2h ago",  audience: "All students" },
    { type: "Reminder",      msg: "Submit pending quizzes before Sunday",      time: "1d ago",  audience: "All students" },
    { type: "Result",        msg: "Physics test results are now published",    time: "3d ago",  audience: "Grade 10" }
  ]
};
