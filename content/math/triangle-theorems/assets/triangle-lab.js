(() => {
  // Shared geometry helpers and video props for the triangle unit.
  // Load order (all `defer`): lesson.js → triangle-lab.js → the lesson's
  // *-lab.js → cartoon-video.js.
  //
  // - window.KnowtrailTriangle: helpers the lesson labs build on (SVG drawing,
  //   angle maths, goal checklists, completion buttons).
  // - window.KnowtrailVideoCast: props for cartoon-video.js. The guide is the
  //   built-in squirrel 果果; this file adds stick, protractor and scissors.
  //
  // Lab markup contract shared by every *-lab.js:
  // - The lab root carries data-checkpoint / data-checkpoint-id (lesson.js) and
  //   contains a [data-complete-checkpoint] button that starts `disabled`.
  // - Optional <ul class="lab-goals"> with li[data-goal="<id>"]: the lab calls
  //   markGoal(root, id); when every goal is done the button is enabled.
  // - Optional [data-lab-feedback] (aria-live) for the readout.
  //
  // Everything runs on the device; nothing is fetched or sent.

  const NS = "http://www.w3.org/2000/svg";

  const svg = (tag, attrs = {}, parent = null) => {
    const element = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value !== null && value !== undefined) element.setAttribute(key, String(value));
    });
    parent?.append(element);
    return element;
  };

  const clear = (element) => {
    while (element.firstChild) element.firstChild.remove();
  };

  const deg = (radians) => (radians * 180) / Math.PI;
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const pointsAttr = (points) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  // Interior angle at `vertex` between rays vertex→p and vertex→q, in degrees.
  const angleAt = (vertex, p, q) => {
    const a = Math.atan2(p.y - vertex.y, p.x - vertex.x);
    const b = Math.atan2(q.y - vertex.y, q.x - vertex.x);
    let d = Math.abs(deg(a - b)) % 360;
    if (d > 180) d = 360 - d;
    return d;
  };

  // Round values to whole numbers that still add up to `total` (largest
  // remainder), so three displayed angles always read 180 while each stays
  // within 1° of its true size.
  const roundToTotal = (values, total = Math.round(values.reduce((s, v) => s + v, 0))) => {
    const floors = values.map(Math.floor);
    let missing = total - floors.reduce((s, v) => s + v, 0);
    const order = values.map((v, i) => [v - Math.floor(v), i]).sort((x, y) => y[0] - x[0]);
    const result = [...floors];
    for (let k = 0; missing > 0 && k < order.length; k += 1, missing -= 1) result[order[k][1]] += 1;
    return result;
  };

  // Path of an arc of radius r at `vertex`, sweeping the interior angle from
  // ray vertex→p to ray vertex→q.
  const arcPath = (vertex, p, q, r) => {
    const a = Math.atan2(p.y - vertex.y, p.x - vertex.x);
    const b = Math.atan2(q.y - vertex.y, q.x - vertex.x);
    let sweep = b - a;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    const start = { x: vertex.x + r * Math.cos(a), y: vertex.y + r * Math.sin(a) };
    const end = { x: vertex.x + r * Math.cos(a + sweep), y: vertex.y + r * Math.sin(a + sweep) };
    return `M${start.x.toFixed(1)},${start.y.toFixed(1)} A${r},${r} 0 0 ${sweep > 0 ? 1 : 0} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
  };

  // Filled sector (for "tear off the corner" pieces).
  const wedgePath = (vertex, p, q, r) => `M${vertex.x.toFixed(1)},${vertex.y.toFixed(1)} L${arcPath(vertex, p, q, r).slice(1)} Z`;

  // `count` concentric arcs: angle 1 gets one arc, angle 2 two, angle 3 three.
  const angleMarks = (parent, vertex, p, q, count, className, radius = 34) => {
    const group = svg("g", { class: className }, parent);
    for (let i = 0; i < count; i += 1) svg("path", { class: "arc", d: arcPath(vertex, p, q, radius + i * 7) }, group);
    return group;
  };

  // `count` short ticks across the middle of side pq (equal sides share a count).
  const tickMarks = (parent, p, q, count, size = 9) => {
    const group = svg("g", { class: "ticks" }, parent);
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    const len = dist(p, q) || 1;
    const ux = (q.x - p.x) / len;
    const uy = (q.y - p.y) / len;
    for (let i = 0; i < count; i += 1) {
      const offset = (i - (count - 1) / 2) * 7;
      const cx = mx + ux * offset;
      const cy = my + uy * offset;
      svg("line", { class: "tick", x1: cx - uy * size, y1: cy + ux * size, x2: cx + uy * size, y2: cy - ux * size }, group);
    }
    return group;
  };

  // Small square marking a right angle at `vertex`.
  const rightMark = (parent, vertex, p, q, size = 16) => {
    const unit = (to) => {
      const len = dist(vertex, to) || 1;
      return { x: (to.x - vertex.x) / len, y: (to.y - vertex.y) / len };
    };
    const u = unit(p);
    const v = unit(q);
    const a = { x: vertex.x + u.x * size, y: vertex.y + u.y * size };
    const b = { x: a.x + v.x * size, y: a.y + v.y * size };
    const c = { x: vertex.x + v.x * size, y: vertex.y + v.y * size };
    return svg("path", { class: "right-mark", d: `M${a.x},${a.y} L${b.x},${b.y} L${c.x},${c.y}` }, parent);
  };

  // A text label pushed away from the triangle's centre so it does not sit on a side.
  const vertexLabel = (parent, vertex, centre, text, offset = 22, attrs = {}) => {
    const len = dist(centre, vertex) || 1;
    const x = vertex.x + ((vertex.x - centre.x) / len) * offset;
    const y = vertex.y + ((vertex.y - centre.y) / len) * offset;
    const label = svg("text", { x, y, "text-anchor": "middle", "dominant-baseline": "middle", class: "label-halo", ...attrs }, parent);
    label.textContent = text;
    return label;
  };

  const centroid = (points) => ({
    x: points.reduce((s, p) => s + p.x, 0) / points.length,
    y: points.reduce((s, p) => s + p.y, 0) / points.length,
  });

  const triangleKind = (angles) => {
    const largest = Math.max(...angles);
    if (Math.abs(largest - 90) < 0.5) return "直角三角形";
    return largest > 90 ? "钝角三角形" : "锐角三角形";
  };

  const enableCompletion = (root, message) => {
    const button = root.querySelector("[data-complete-checkpoint]");
    const feedback = root.querySelector("[data-lab-feedback]");
    if (feedback && message) {
      feedback.textContent = message;
      feedback.classList.add("correct");
    }
    if (root.dataset.complete === "true" || !button) return;
    button.disabled = false;
    button.setAttribute("aria-disabled", "false");
  };

  // Tick off one goal; returns true once every goal in the list is done.
  const markGoal = (root, id, doneMessage) => {
    const item = root.querySelector(`.lab-goals [data-goal="${id}"]`);
    if (item && !item.classList.contains("is-done")) {
      item.classList.add("is-done");
      item.setAttribute("aria-label", `已完成：${item.textContent.trim()}`);
    }
    const goals = [...root.querySelectorAll(".lab-goals [data-goal]")];
    const allDone = goals.length > 0 && goals.every((goal) => goal.classList.contains("is-done"));
    if (allDone) enableCompletion(root, doneMessage);
    return allDone;
  };

  const setReadout = (root, text, state = null) => {
    const feedback = root.querySelector("[data-lab-feedback]");
    if (!feedback) return;
    feedback.textContent = text;
    feedback.classList.toggle("correct", state === true);
    feedback.classList.toggle("incorrect", state === false);
  };

  const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  window.KnowtrailTriangle = {
    svg, clear, deg, rad, dist, pointsAttr, angleAt, roundToTotal, arcPath, wedgePath,
    angleMarks, tickMarks, rightMark, vertexLabel, centroid, triangleKind,
    enableCompletion, markGoal, setReadout, prefersReducedMotion,
  };

  /* ---------- Video props (cartoon-video.js) ---------- */

  // data-label="<厘米数>": a wooden stick 36 px per centimetre, centred on the
  // origin, coloured by the wrapper's CSS `color` (falls back to wood).
  const stick = (label = "5") => {
    const cm = Number.parseFloat(label) || 5;
    const half = (cm * 36) / 2;
    return `
      <rect x="${-half}" y="-9" width="${half * 2}" height="18" rx="9" fill="currentColor" stroke="#5c3a1a" stroke-width="3"/>
      <circle cx="${-half + 9}" cy="0" r="4" fill="#5c3a1a"/><circle cx="${half - 9}" cy="0" r="4" fill="#5c3a1a"/>
      <text x="0" y="-20" text-anchor="middle" font-size="34" font-weight="900" fill="#172033" class="label">${cm} 厘米</text>`;
  };

  const protractor = () => {
    const ticks = Array.from({ length: 19 }, (_, i) => {
      const a = Math.PI - (i * Math.PI) / 18;
      const r1 = i % 9 === 0 ? 92 : 104;
      return `<line x1="${(r1 * Math.cos(a)).toFixed(1)}" y1="${(-r1 * Math.sin(a)).toFixed(1)}" x2="${(120 * Math.cos(a)).toFixed(1)}" y2="${(-120 * Math.sin(a)).toFixed(1)}" stroke="#31508a" stroke-width="${i % 9 === 0 ? 4 : 2}"/>`;
    }).join("");
    return `
      <path d="M-130,0 A130,130 0 0 1 130,0 Z" fill="#dcecff" fill-opacity=".85" stroke="#31508a" stroke-width="4"/>
      ${ticks}
      <circle cx="0" cy="0" r="6" fill="#31508a"/>
      <text x="0" y="-48" text-anchor="middle" font-size="26" font-weight="800" fill="#31508a">0°–180°</text>`;
  };

  const scissors = () => `
    <g transform="rotate(-20)">
      <path d="M0,0 L90,-14 L92,-6 Z" fill="#b8c2cc" stroke="#4a5563" stroke-width="3" stroke-linejoin="round"/>
      <path d="M0,0 L90,14 L92,6 Z" fill="#cfd7df" stroke="#4a5563" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="-26" cy="-18" r="16" fill="none" stroke="#c0392b" stroke-width="8"/>
      <circle cx="-26" cy="18" r="16" fill="none" stroke="#c0392b" stroke-width="8"/>
      <circle cx="0" cy="0" r="5" fill="#4a5563"/>
    </g>`;

  window.KnowtrailVideoCast = { ...(window.KnowtrailVideoCast || {}), stick, protractor, scissors };
})();
