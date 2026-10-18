(() => {
  // Polygon lab for lesson 7: cut a convex polygon into triangles from one
  // vertex and read off its interior angle sum. Load after triangle-lab.js.
  //
  // Markup (lessons/0007-polygon-angle-sum.html):
  // - [data-polygon-lab] root, also data-checkpoint / data-checkpoint-id.
  // - svg[data-polygon-svg]; output[data-polygon-sides].
  // - Buttons: [data-polygon-fewer] [data-polygon-more] (3–8 sides),
  //   [data-polygon-cut] (one more diagonal from vertex A), [data-polygon-reset],
  //   optional [data-polygon-centre] (aria-pressed toggle: split from a centre
  //   point into n triangles, then take away the full turn of 360°).
  // - ul.lab-goals li[data-goal="quad" | "five-six" | "seven-eight"]: ticked
  //   when that polygon is cut all the way from A.
  // - [data-lab-feedback] readout; [data-complete-checkpoint] starts disabled.
  //
  // Vertices sit on an ellipse in angular order, so every polygon is convex.

  const T = window.KnowtrailTriangle;
  if (!T) return;

  const NAMES = { 3: "三角形", 4: "四边形", 5: "五边形", 6: "六边形", 7: "七边形", 8: "八边形" };
  const FILLS = ["#f6c89f", "#bcd8f2", "#c6e6c3", "#f3b9c9", "#e2d1f2", "#f4e3a1", "#cde7e7", "#f2d0b4"];
  const JITTER = [0, 7, -6, 5, -7, 6, -4, 3];
  const CENTRE = { x: 200, y: 174 };
  const MIN = 3;
  const MAX = 8;

  const vertices = (n) => {
    const step = 360 / n;
    return Array.from({ length: n }, (_, i) => {
      const a = T.rad(-90 + i * step + JITTER[i] * (step / 45));
      return { x: CENTRE.x + 160 * Math.cos(a), y: CENTRE.y + 138 * Math.sin(a) };
    });
  };

  const goalFor = (n) => {
    if (n === 4) return "quad";
    if (n === 5 || n === 6) return "five-six";
    if (n === 7 || n === 8) return "seven-eight";
    return null;
  };

  const setup = (root) => {
    const board = root.querySelector("[data-polygon-svg]");
    const sidesOut = root.querySelector("[data-polygon-sides]");
    const fewer = root.querySelector("[data-polygon-fewer]");
    const more = root.querySelector("[data-polygon-more]");
    const cut = root.querySelector("[data-polygon-cut]");
    const reset = root.querySelector("[data-polygon-reset]");
    const centreButton = root.querySelector("[data-polygon-centre]");
    const reduced = T.prefersReducedMotion();

    let n = 4;
    let cuts = 0;
    let centre = false;
    let lastDrawn = -1;
    let celebrated = false;

    const numberBadge = (parent, at, label) => {
      const group = T.svg("g", { class: "pl-badge" }, parent);
      T.svg("circle", { cx: at.x, cy: at.y, r: 13, fill: "#fff", stroke: "#172033", "stroke-width": 2.5 }, group);
      const text = T.svg("text", { x: at.x, y: at.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 15 }, group);
      text.textContent = label;
    };

    const readout = () => {
      const name = NAMES[n];
      const pieces = n - 2;
      const sum = pieces * 180;
      if (centre) {
        const raw = n * 180;
        return `从中间一点连到 ${n} 个顶点，分成 ${n} 个三角形：${n} × 180° = ${raw}°。中间围着的角拼成一整圈 360°，它们不是${name}的角，要减掉：${raw}° − 360° = ${raw - 360}°，和（${n} − 2）× 180° 一样。`;
      }
      if (n === 3) return "三角形不用切，它本身就是 1 个三角形：（3 − 2）× 180° = 180°。";
      if (cuts === 0) return `${name}：从顶点 A 出发，连到一个不挨着 A 的顶点，画第一条对角线。`;
      if (cuts < n - 3) return `${name}：已经画了 ${cuts} 条对角线，切成 ${cuts + 1} 块。从 A 还能再画吗？`;
      return `${name}：从 A 画了 ${n} − 3 = ${cuts} 条对角线，分成 ${n} − 2 = ${pieces} 个三角形，内角和 = ${pieces} × 180° = ${sum}°。`;
    };

    const describe = () => {
      const name = NAMES[n];
      if (centre) return `${name}，从中间一点连向 ${n} 个顶点，分成 ${n} 个三角形，中间一圈角用虚线圈出。`;
      if (n === 3) return "三角形，不需要画对角线。";
      if (cuts === 0) return `${name}，顶点 A 在最上面，还没有画对角线。`;
      const done = cuts === n - 3 ? `，分成 ${n - 2} 个三角形并标了号` : `，切成 ${cuts + 1} 块`;
      return `${name}，从顶点 A 画了 ${cuts} 条对角线${done}。`;
    };

    const render = () => {
      const points = vertices(n);
      T.clear(board);
      const finished = !centre && (n === 3 || cuts === n - 3);

      if (centre) {
        points.forEach((p, i) => {
          const q = points[(i + 1) % n];
          T.svg("polygon", { points: T.pointsAttr([CENTRE, p, q]), fill: FILLS[i % FILLS.length], stroke: "#172033", "stroke-width": 2 }, board);
        });
        points.forEach((p, i) => numberBadge(board, T.centroid([CENTRE, p, points[(i + 1) % n]]), String(i + 1)));
        T.svg("circle", { cx: CENTRE.x, cy: CENTRE.y, r: 22, fill: "none", stroke: "#c62828", "stroke-width": 3, "stroke-dasharray": "5 4" }, board);
        T.svg("circle", { cx: CENTRE.x, cy: CENTRE.y, r: 5, fill: "#c62828" }, board);
        const label = T.svg("text", { x: CENTRE.x, y: CENTRE.y + 44, "text-anchor": "middle", class: "label-halo", fill: "#c62828", "font-size": 18 }, board);
        label.textContent = "360°";
      } else {
        // Finished triangles (A, i, i+1) for i = 1..cuts, then the uncut rest.
        const triangles = Math.min(cuts, n - 3) + (finished ? 1 : 0);
        for (let i = 1; i <= triangles; i += 1) {
          T.svg("polygon", { points: T.pointsAttr([points[0], points[i], points[i + 1]]), fill: FILLS[(i - 1) % FILLS.length], stroke: "none" }, board);
        }
        if (!finished) {
          const rest = [points[0], ...points.slice(cuts + 1)];
          T.svg("polygon", { points: T.pointsAttr(rest), fill: "#fffaf0", stroke: "none" }, board);
        }
        for (let k = 1; k <= Math.min(cuts, n - 3); k += 1) {
          const target = points[k + 1];
          const isNew = k === cuts && cuts !== lastDrawn && !reduced;
          T.svg("line", {
            x1: points[0].x, y1: points[0].y, x2: target.x, y2: target.y,
            stroke: "#1f5fa8", "stroke-width": 4, "stroke-linecap": "round",
            class: isNew ? "pl-diagonal pl-new" : "pl-diagonal",
          }, board);
        }
        for (let i = 1; i <= triangles; i += 1) numberBadge(board, T.centroid([points[0], points[i], points[i + 1]]), String(i));
      }

      T.svg("polygon", { points: T.pointsAttr(points), fill: "none", stroke: "#172033", "stroke-width": 4, "stroke-linejoin": "round" }, board);
      points.forEach((p, i) => T.svg("circle", { cx: p.x, cy: p.y, r: i === 0 ? 7 : 5, class: "dot" }, board));
      if (!centre) {
        T.svg("circle", { cx: points[0].x, cy: points[0].y, r: 14, fill: "none", stroke: "#a35400", "stroke-width": 3 }, board);
        const a = T.svg("text", { x: points[0].x + 22, y: points[0].y - 4, class: "label-halo", "font-size": 20 }, board);
        a.textContent = "A";
      }

      lastDrawn = cuts;
      board.setAttribute("aria-label", describe());
      sidesOut.textContent = `${n} 条边（${NAMES[n]}）`;
      fewer.disabled = n <= MIN;
      more.disabled = n >= MAX;
      cut.disabled = centre || n === 3 || cuts >= n - 3;
      reset.disabled = centre || cuts === 0;
      cut.textContent = cuts >= n - 3 && n > 3 ? "已经切完了" : "从 A 画一条对角线";

      let text = readout();
      const goal = finished && n > 3 ? goalFor(n) : null;
      if (goal && T.markGoal(root, goal) && !celebrated) {
        celebrated = true;
        text += "三个目标都完成了：三角形的个数总是边数 − 2。点下面的按钮记录。";
      }
      T.setReadout(root, text, finished || centre ? true : null);
    };

    const changeSides = (delta) => {
      n = Math.min(MAX, Math.max(MIN, n + delta));
      cuts = 0;
      lastDrawn = -1;
      render();
    };

    fewer.addEventListener("click", () => changeSides(-1));
    more.addEventListener("click", () => changeSides(1));
    cut.addEventListener("click", () => {
      if (cuts < n - 3) cuts += 1;
      render();
    });
    reset.addEventListener("click", () => {
      cuts = 0;
      lastDrawn = -1;
      render();
    });
    centreButton?.addEventListener("click", () => {
      centre = !centre;
      centreButton.setAttribute("aria-pressed", String(centre));
      centreButton.textContent = centre ? "回到从 A 切" : "拓展：从中间一点分";
      render();
    });

    render();
  };

  document.querySelectorAll("[data-polygon-lab]").forEach(setup);
})();
