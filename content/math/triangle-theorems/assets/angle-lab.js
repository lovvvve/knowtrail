(() => {
  // Angle labs for lessons 3 and 4 of the triangle unit. Needs triangle-lab.js
  // (window.KnowtrailTriangle); load after it and before cartoon-video.js.
  //
  // [data-angle-lab] (lesson 3, tear off the three corners):
  //   svg[data-angle-svg], button[data-angle-shape="acute|right|obtuse"],
  //   input[type=range][data-angle-apex] (apex x, 60–540, step 10),
  //   output[data-angle-kind], button[data-angle-tear], button[data-angle-reset],
  //   [data-angle-readout]. Goals: li[data-goal="acute|right|obtuse"], ticked
  //   when that kind of triangle has been torn and laid on the line.
  // [data-fold-lab] (lesson 4, fold an isosceles triangle):
  //   svg[data-fold-svg], input[type=range][data-fold-apex] (top angle 20–160,
  //   step 10), output[data-fold-apex-label], button[data-fold-toggle]
  //   (aria-pressed), [data-fold-readout]. Goals: li[data-goal="fold"]
  //   (folded once), "equilateral" (top angle 60°), "right-45" (top angle 90°).
  //
  // Both roots also follow the shared lab contract in triangle-lab.js.

  const T = window.KnowtrailTriangle;
  if (!T) return;
  const { svg, clear } = T;

  // Directions are "maths" degrees: counter-clockwise from +x, y pointing up.
  const mathDir = (from, to) => T.deg(Math.atan2(-(to.y - from.y), to.x - from.x));
  const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  const polar = (c, r, d) => ({ x: c.x + r * Math.cos(T.rad(d)), y: c.y - r * Math.sin(T.rad(d)) });
  // Direction where the interior angle at v starts when sweeping counter-clockwise.
  const spanStart = (v, p, q) => {
    const a = mathDir(v, p);
    const b = mathDir(v, q);
    return wrap180(b - a) > 0 ? a : b;
  };
  const unitBisector = (v, p, q) => {
    const u = { x: (p.x - v.x) / T.dist(v, p), y: (p.y - v.y) / T.dist(v, p) };
    const w = { x: (q.x - v.x) / T.dist(v, q), y: (q.y - v.y) / T.dist(v, q) };
    const len = Math.hypot(u.x + w.x, u.y + w.y) || 1;
    return { x: (u.x + w.x) / len, y: (u.y + w.y) / len };
  };
  const text = (parent, x, y, content, attrs = {}) => {
    const element = svg("text", { x, y, "text-anchor": "middle", "dominant-baseline": "middle", class: "label-halo", ...attrs }, parent);
    element.textContent = content;
    return element;
  };
  const moveStyle = (element, transform, delay = 0) => {
    element.style.transformBox = "view-box";
    element.style.transformOrigin = "0px 0px";
    element.style.transition = T.prefersReducedMotion() ? "none" : `transform 1.1s cubic-bezier(.4, 0, .2, 1) ${delay}s`;
    element.style.transform = transform;
  };

  /* ---------- Lesson 3: tear off the corners ---------- */

  const KIND_NAMES = { acute: "锐角三角形", right: "直角三角形", obtuse: "钝角三角形" };

  const setupAngleLab = (root) => {
    const stage = root.querySelector("[data-angle-svg]");
    const slider = root.querySelector("[data-angle-apex]");
    const kindOut = root.querySelector("[data-angle-kind]");
    const shapeButtons = [...root.querySelectorAll("[data-angle-shape]")];
    const tearButton = root.querySelector("[data-angle-tear]");
    const resetButton = root.querySelector("[data-angle-reset]");
    const readout = root.querySelector("[data-angle-readout]");
    if (!stage || !slider) return;

    const A = { x: 170, y: 230 };
    const B = { x: 430, y: 230 };
    const APEX_Y = 40;
    const P = { x: 300, y: 370 };
    const RW = 64;
    const PRESETS = { acute: 260, right: 170, obtuse: 80 };
    let torn = false;
    let timer = null;
    let state = null;

    const measure = () => {
      const C = { x: Number(slider.value), y: APEX_Y };
      const exact = [T.angleAt(A, B, C), T.angleAt(B, C, A), T.angleAt(C, A, B)];
      const shown = T.roundToTotal(exact, 180);
      const largest = Math.max(exact[0], exact[1]);
      const kind = Math.abs(largest - 90) < 0.5 ? "right" : largest > 90 ? "obtuse" : "acute";
      return { C, exact, shown, kind };
    };

    const describe = () => {
      const [a1, a2, a3] = state.shown;
      const base = `${KIND_NAMES[state.kind]}：∠1 约 ${a1}°，∠2 约 ${a2}°，∠3 约 ${a3}°。`;
      stage.setAttribute("aria-label", torn ? `${base}三个角已经撕下来，拼在下面的直线上，正好成一个平角。` : base);
      if (!readout) return;
      readout.textContent = torn
        ? `${a1}° + ${a2}° + ${a3}° = 180°。三个角拼在一起，正好成一条直线，是一个平角（两个直角）。`
        : `∠1 = ${a1}°，∠2 = ${a2}°，∠3 = ${a3}°。这是${KIND_NAMES[state.kind]}。按“撕下来拼一拼”，看看三个角能拼成什么。`;
    };

    const build = () => {
      window.clearTimeout(timer);
      torn = false;
      state = measure();
      const { C, exact, shown, kind } = state;
      const vertices = [A, B, C];
      const others = [[B, C], [C, A], [A, B]];
      clear(stage);

      // The line the corners are laid on.
      svg("line", { x1: 150, y1: P.y, x2: 450, y2: P.y, stroke: "#172033", "stroke-width": 3, "stroke-dasharray": "10 7", class: "lay-line" }, stage);
      const lineHint = text(stage, P.x, P.y + 26, "把三个角拼到这条直线上", { "font-size": 18, fill: "#536078" });

      svg("polygon", { class: "tri", points: T.pointsAttr(vertices) }, stage);

      // Where the corners were torn from (shown once torn).
      const ghosts = svg("g", { opacity: 0 }, stage);
      ghosts.style.transition = "opacity .4s";
      vertices.forEach((v, i) => {
        svg("path", { d: T.wedgePath(v, others[i][0], others[i][1], RW), fill: "#fff", stroke: "#8a93a6", "stroke-width": 2, "stroke-dasharray": "6 5" }, ghosts);
      });

      const labels = svg("g", {}, stage);
      labels.style.transition = "opacity .3s";
      const target = [180 - exact[0], 0, exact[1]]; // ∠1 on the left, ∠3 in the middle, ∠2 on the right
      const pieces = vertices.map((v, i) => {
        const [p, q] = others[i];
        const piece = svg("g", { class: `tear-piece piece-${i + 1}` }, stage);
        svg("path", { class: `wedge-${i + 1}`, "stroke-width": 2, d: T.wedgePath(v, p, q, RW) }, piece);
        T.angleMarks(piece, v, p, q, i + 1, `angle-${i + 1}`, 24);
        if (Math.abs(exact[i] - 90) < 0.5) T.rightMark(piece, v, p, q, 15);
        const phi = target[i] - spanStart(v, p, q);
        moveStyle(piece, `translate(${v.x}px, ${v.y}px) rotate(0deg) translate(${-v.x}px, ${-v.y}px)`);
        piece.dataset.home = `translate(${v.x}px, ${v.y}px) rotate(0deg) translate(${-v.x}px, ${-v.y}px)`;
        piece.dataset.away = `translate(${P.x}px, ${P.y}px) rotate(${(-phi).toFixed(2)}deg) translate(${-v.x}px, ${-v.y}px)`;

        const dir = unitBisector(v, p, q);
        const distance = Math.min(Math.max(34 / Math.sin(T.rad(exact[i] / 2)), 84), 124);
        text(labels, v.x + dir.x * distance, v.y + dir.y * distance, `∠${i + 1} ${shown[i]}°`, { "font-size": 23 });
        return piece;
      });

      // Labels for the assembled straight angle (shown once torn).
      const result = svg("g", { opacity: 0 }, stage);
      result.style.transition = "opacity .4s";
      const spans = [[180 - exact[0], 180], [0, exact[1]], [exact[1], 180 - exact[0]]]; // by angle
      spans.forEach(([from, to], i) => {
        const mid = polar(P, 92, (from + to) / 2);
        text(result, mid.x, mid.y, `${shown[i]}°`, { "font-size": 23 });
      });
      text(result, P.x, P.y + 30, "平角 180°", { "font-size": 24 });

      stage.dataset.kind = kind;
      kindOut.textContent = KIND_NAMES[kind];
      shapeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.angleShape === kind)));
      tearButton.disabled = false;
      resetButton.disabled = true;
      state.parts = { pieces, ghosts, labels, result, lineHint };
      describe();
    };

    const tear = () => {
      if (torn) return;
      torn = true;
      const { pieces, ghosts, labels, result, lineHint } = state.parts;
      ghosts.setAttribute("opacity", 1);
      labels.setAttribute("opacity", 0);
      lineHint.setAttribute("opacity", 0);
      pieces.forEach((piece, i) => moveStyle(piece, piece.dataset.away, T.prefersReducedMotion() ? 0 : i * 0.25));
      const show = () => {
        result.setAttribute("opacity", 1);
        describe();
        T.markGoal(root, state.kind, "锐角、直角、钝角三角形都拼过了：每一次，三个角都正好拼成一个平角，180°。");
      };
      tearButton.disabled = true;
      resetButton.disabled = false;
      if (T.prefersReducedMotion()) show();
      else timer = window.setTimeout(show, 1700);
    };

    const reset = () => {
      if (!torn) return;
      window.clearTimeout(timer);
      torn = false;
      const { pieces, ghosts, labels, result, lineHint } = state.parts;
      result.setAttribute("opacity", 0);
      pieces.forEach((piece) => moveStyle(piece, piece.dataset.home));
      ghosts.setAttribute("opacity", 0);
      labels.setAttribute("opacity", 1);
      lineHint.setAttribute("opacity", 1);
      tearButton.disabled = false;
      resetButton.disabled = true;
      describe();
    };

    slider.addEventListener("input", build);
    shapeButtons.forEach((button) => button.addEventListener("click", () => {
      slider.value = String(PRESETS[button.dataset.angleShape]);
      build();
    }));
    tearButton.addEventListener("click", tear);
    resetButton.addEventListener("click", reset);
    build();
  };

  /* ---------- Lesson 4: fold an isosceles triangle ---------- */

  const setupFoldLab = (root) => {
    const stage = root.querySelector("[data-fold-svg]");
    const slider = root.querySelector("[data-fold-apex]");
    const apexOut = root.querySelector("[data-fold-apex-label]");
    const foldButton = root.querySelector("[data-fold-toggle]");
    const readout = root.querySelector("[data-fold-readout]");
    if (!stage || !slider) return;

    const LEG = 150;
    const MID_X = 200;
    const BASE_Y = 232;
    let folded = false;
    let parts = null;
    let top = 0;
    let baseAngle = 0;
    let timer = null;

    const describe = () => {
      let line = `顶角 ${top}°，两个底角各 ${baseAngle}°：${baseAngle}° + ${baseAngle}° + ${top}° = 180°。`;
      if (top === 60) line += "三个角都是 60°，三条边也都相等：这是等边三角形，它也是等腰三角形。";
      if (top === 90) line += "顶角是直角，这是等腰直角三角形。";
      if (folded) line = `对折后，右边的底角正好盖住左边的底角：两个底角相等，都是 ${baseAngle}°。` + (top === 60 ? "三条边也都相等，这是等边三角形。" : "");
      if (readout) readout.textContent = line;
      stage.setAttribute("aria-label", `等腰三角形，顶角 ${top}°，两个底角各 ${baseAngle}°。${folded ? "已经沿对称轴对折，左右两半和两个底角都重合。" : "虚线是对称轴。"}`);
    };

    const flipTransform = (on) => `translate(${MID_X}px, 0px) scale(${on ? -1 : 1}, 1) translate(${-MID_X}px, 0px)`;

    const build = () => {
      window.clearTimeout(timer);
      folded = false;
      top = Number(slider.value);
      baseAngle = (180 - top) / 2;
      const half = LEG * Math.sin(T.rad(top / 2));
      const apex = { x: MID_X, y: BASE_Y - LEG * Math.cos(T.rad(top / 2)) };
      const A = { x: MID_X - half, y: BASE_Y };
      const B = { x: MID_X + half, y: BASE_Y };
      const M = { x: MID_X, y: BASE_Y };
      clear(stage);

      svg("polygon", { class: "tri", points: T.pointsAttr([apex, M, A]) }, stage);
      T.tickMarks(stage, A, apex, 1);
      T.angleMarks(stage, A, B, apex, 2, "angle-2", 24);
      T.angleMarks(stage, apex, A, M, 1, "angle-1", 24);
      if (top === 60) T.tickMarks(stage, A, B, 1);

      const flip = svg("g", { class: "fold-half" }, stage);
      svg("polygon", { class: "tri alt", "fill-opacity": 0.85, points: T.pointsAttr([apex, M, B]) }, flip);
      T.tickMarks(flip, B, apex, 1);
      T.angleMarks(flip, B, A, apex, 2, "angle-2", 24);
      T.angleMarks(flip, apex, M, B, 1, "angle-1", 24);
      moveStyle(flip, flipTransform(false));
      flip.style.transition = T.prefersReducedMotion() ? "none" : "transform 1.2s cubic-bezier(.4, 0, .2, 1)";

      svg("line", { class: "height-line", x1: apex.x, y1: apex.y - 18, x2: M.x, y2: M.y + 18 }, stage);
      text(stage, apex.x, apex.y - 34, `顶角 ${top}°`, { "font-size": 22 });
      text(stage, Math.max(A.x + 20, 100), BASE_Y + 28, `底角 ${baseAngle}°`, { "font-size": 22, "text-anchor": "end" });
      const rightLabel = text(stage, Math.min(B.x - 20, 300), BASE_Y + 28, `底角 ${baseAngle}°`, { "font-size": 22, "text-anchor": "start" });
      rightLabel.style.transition = "opacity .4s";

      parts = { flip, rightLabel };
      apexOut.textContent = `${top}°`;
      foldButton.setAttribute("aria-pressed", "false");
      foldButton.textContent = "沿对称轴对折";
      if (top === 60) T.markGoal(root, "equilateral", "三个任务都完成了：对折看到两个底角相等，还找到了等边三角形和底角 45° 的等腰直角三角形。");
      if (top === 90) T.markGoal(root, "right-45", "三个任务都完成了：对折看到两个底角相等，还找到了等边三角形和底角 45° 的等腰直角三角形。");
      describe();
    };

    const toggle = () => {
      folded = !folded;
      parts.flip.style.transform = flipTransform(folded);
      parts.rightLabel.setAttribute("opacity", folded ? 0 : 1);
      foldButton.setAttribute("aria-pressed", String(folded));
      foldButton.textContent = folded ? "展开" : "沿对称轴对折";
      window.clearTimeout(timer);
      const done = () => {
        describe();
        if (folded) T.markGoal(root, "fold", "三个任务都完成了：对折看到两个底角相等，还找到了等边三角形和底角 45° 的等腰直角三角形。");
      };
      if (T.prefersReducedMotion() || !folded) done();
      else timer = window.setTimeout(done, 1250);
    };

    slider.addEventListener("input", build);
    foldButton.addEventListener("click", toggle);
    build();
  };

  document.querySelectorAll("[data-angle-lab]").forEach(setupAngleLab);
  document.querySelectorAll("[data-fold-lab]").forEach(setupFoldLab);
})();
