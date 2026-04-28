/* js/ai-engine.js — IRT-based adaptive difficulty engine */

const AIEngine = (() => {

  /* ── IRT parameters per question ─────────────────────── */
  const irtParams = {
    101: { a: 0.8, b: -1.2 },  102: { a: 1.0, b: 0.1 },
    103: { a: 1.1, b: 0.3 },   104: { a: 1.3, b: 1.4 },
    105: { a: 1.2, b: 1.5 },   106: { a: 0.7, b: -0.8 },
    201: { a: 0.7, b: -1.0 },  202: { a: 0.8, b: -0.8 },
    203: { a: 1.0, b: 0.4 },   204: { a: 0.9, b: 0.2 },
    205: { a: 1.3, b: 1.2 },   206: { a: 1.4, b: 1.6 },
    301: { a: 0.8, b: -1.4 },  302: { a: 1.0, b: 0.2 },
    303: { a: 0.7, b: -0.9 },  304: { a: 0.6, b: -1.1 },
    305: { a: 1.3, b: 1.5 },
    401: { a: 0.7, b: -1.3 },  402: { a: 1.0, b: 0.5 },
    403: { a: 1.4, b: 1.6 },   404: { a: 0.9, b: 0.3 },
    405: { a: 1.0, b: 0.1 }
  };

  /* ── Ability estimate (theta) state ───────────────────── */
  let theta = 0; // logit scale: easy ~ -2, medium ~ 0, hard ~ 1.5

  /* Map raw score (0–100) to theta logit scale */
  function scoreToTheta(score) {
    return (score - 50) / 25;  // 50 → 0, 25 → -1, 75 → 1
  }

  function thetaToScore(t) {
    return Math.min(100, Math.max(0, Math.round(t * 25 + 50)));
  }

  /* IRT 2-parameter logistic model — P(correct | theta) */
  function pCorrect(qid, t) {
    const p = irtParams[qid] || { a: 1.0, b: 0 };
    return 1 / (1 + Math.exp(-1.7 * p.a * (t - p.b)));
  }

  /* Maximum Likelihood update (Newton-Raphson step) */
  function updateTheta(qid, isCorrect) {
    const p = irtParams[qid] || { a: 1.0, b: 0 };
    const u = isCorrect ? 1 : 0;
    const prob = pCorrect(qid, theta);
    // gradient / Fisher information step
    const lr = 0.4;
    const grad = 1.7 * p.a * (u - prob);
    theta = Math.max(-3, Math.min(3, theta + lr * grad));
  }

  /* Difficulty label from theta */
  function getDifficultyLabel() {
    if (theta < -0.5) return "easy";
    if (theta < 0.8)  return "medium";
    return "hard";
  }

  /* Select best-fitting question for current theta */
  function selectQuestion(quiz, usedIds) {
    const available = quiz.questions.filter(q => !usedIds.has(q.id));
    if (!available.length) return null;

    // Pick question whose b-param is closest to current theta
    const scored = available.map(q => {
      const p = irtParams[q.id] || { a: 1.0, b: 0 };
      const dist = Math.abs(p.b - theta);
      return { q, dist };
    });
    scored.sort((a, b) => a.dist - b.dist);
    return scored[0].q;
  }

  /* Init theta from student's stored ability score */
  function init(abilityScore) {
    theta = scoreToTheta(abilityScore || 50);
  }

  /* Public interface */
  return {
    init,
    updateTheta,
    getDifficultyLabel,
    selectQuestion,
    getTheta: () => theta,
    getAbilityScore: () => thetaToScore(theta),
    pCorrect,
    irtParams,
    thetaToScore,
    scoreToTheta
  };
})();
