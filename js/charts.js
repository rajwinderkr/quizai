/* js/charts.js — Lightweight chart helpers */

const Charts = {

  /* Vertical bar chart into a container element */
  bars(containerId, values, labels, colors) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const max = Math.max(...values, 1);
    const cols = colors || values.map(() => 'var(--purple)');
    el.innerHTML = `
      <div class="chart-bars">
        ${values.map((v, i) => {
          const h = Math.max(4, Math.round((v / max) * 100));
          const col = Array.isArray(cols) ? cols[i % cols.length] : cols;
          return `<div class="chart-col">
            <div class="chart-bar" style="height:${h}px;background:${col};opacity:.8"></div>
          </div>`;
        }).join('')}
      </div>
      ${labels ? `<div style="display:flex;justify-content:space-between;margin-top:6px">
        ${labels.map(l => `<span class="chart-label">${l}</span>`).join('')}
      </div>` : ''}`;
  },

  /* Horizontal progress bar with label */
  progressRow(label, value, color, max) {
    max = max || 100;
    const pct = Math.min(100, Math.round((value / max) * 100));
    const col = color || 'var(--purple)';
    return `
      <div class="mb-12">
        <div class="row-between mb-8">
          <span class="text-sm">${label}</span>
          <span class="text-sm font-500">${value}${max === 100 ? '%' : '/' + max}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:${col}"></div>
        </div>
      </div>`;
  },

  /* Mini sparkline bars */
  sparkline(values, color) {
    const max = Math.max(...values, 1);
    const col = color || 'var(--purple)';
    return `<div class="sparkline">
      ${values.map(v => {
        const h = Math.max(2, Math.round((v / max) * 24));
        return `<div class="spark-bar" style="height:${h}px;background:${col}"></div>`;
      }).join('')}
    </div>`;
  },

  /* Difficulty dots */
  diffDots(level) {
    const dots = ['easy', 'medium', 'hard'];
    const active = dots.indexOf(level);
    return `<div class="diff-indicator">
      ${dots.map((d, i) => `<div class="diff-dot ${i <= active ? d : ''}"></div>`).join('')}
      <span class="text-xs" style="margin-left:4px;color:var(--text-2)">${level}</span>
    </div>`;
  },

  /* Donut / ability ring */
  abilityRing(score, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const r = 40, cx = 50, cy = 50;
    const circ = 2 * Math.PI * r;
    const filled = (score / 100) * circ;
    const col = score >= 75 ? 'var(--red)' : score >= 50 ? 'var(--amber)' : 'var(--teal)';
    el.innerHTML = `
      <div class="ability-ring">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-3)" stroke-width="8"/>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="8"
            stroke-dasharray="${filled.toFixed(1)} ${circ.toFixed(1)}"
            stroke-linecap="round"/>
        </svg>
        <div class="ring-val">${score}</div>
      </div>`;
  },

  /* Simple donut chart (for admin user breakdown) */
  donutSegments(data, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const total = data.reduce((s, d) => s + d.value, 0);
    let html = '';
    data.forEach(d => {
      const pct = Math.round((d.value / total) * 100);
      html += Charts.progressRow(d.label, pct, d.color);
    });
    el.innerHTML = html;
  }
};
