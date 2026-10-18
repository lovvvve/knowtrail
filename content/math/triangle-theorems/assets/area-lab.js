(() => {
  // Triangle area lab for lessons 05 and 06: [data-area-lab].
  // Load after triangle-lab.js (needs window.KnowtrailTriangle).
  //
  // Markup contract (see lessons/0005-*.html and lessons/0006-*.html):
  // - Root: [data-area-lab] with data-mode="double" (05: two copies make a
  //   parallelogram, then a rectangle) or data-mode="slide" (06: the apex
  //   slides along a parallel line), plus the shared lab contract
  //   (data-checkpoint, .lab-goals, disabled [data-complete-checkpoint],
  //   [data-lab-feedback]).
  // - svg[data-area-svg]: drawing surface, one grid square = 1 cm.
  // - input[type=range][data-area-input="base|height|apex"], each with an
  //   output[data-area-output="…"]. apex = cm from the left end of the base to
  //   the foot of the height: 0…base in double mode, −3…base+3 in slide mode
  //   (the page never shows a negative number, it says "在底的左端外面 2 厘米").
  //   The canvas width follows the content (at least 12 squares) so labels stay
  //   readable on a phone.
  // - Double mode buttons: [data-area-action="double"], [data-area-action="cut"].
  // - Goals: double mode "double", "cut", "sizes" (3 base/height pairs);
  //   slide mode "positions" (3 apex positions), "outside" (height outside
  //   the triangle), "change-height".
  //
  // Everything runs on the device; nothing is fetched or sent.

  const T = window.KnowtrailTriangle;
  if (!T) return;

  const MIN_COLS = 12;
  const ROWS = 8;
  const SLIDE_REACH = 3;
  const CELL = 30;
  const PAD_X = 22;
  const PAD_TOP = 26;
  const PAD_BOTTOM = 52;
  const HEIGHT = ROWS * CELL + PAD_TOP + PAD_BOTTOM;
  const P = (x, y) => ({ x: PAD_X + x * CELL, y: PAD_TOP + (ROWS - y) * CELL });
  const lerp = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  const rotate = (p, centre, degrees) => {
    const a = T.rad(degrees);
    const dx = p.x - centre.x;
    const dy = p.y - centre.y;
    return { x: centre.x + dx * Math.cos(a) - dy * Math.sin(a), y: centre.y + dx * Math.sin(a) + dy * Math.cos(a) };
  };
  const areaText = (value) => (Number.isInteger(value) ? String(value) : `${value}（${Math.floor(value)} 个半）`);

  const apexPlace = (apex, base) => {
    if (apex < 0) return `在底的左端外面 ${-apex} 厘米`;
    if (apex > base) return `在底的右端外面 ${apex - base} 厘米`;
    if (apex === 0) return "正对底的左端";
    if (apex === base) return "正对底的右端";
    return `正对底上离左端 ${apex} 厘米的地方`;
  };

  const setup = (root) => {
    const mode = root.dataset.mode === "slide" ? "slide" : "double";
    const stage = root.querySelector("[data-area-svg]");
    const input = (name) => root.querySelector(`[data-area-input="${name}"]`);
    const output = (name) => root.querySelector(`[data-area-output="${name}"]`);
    const baseInput = input("base");
    const heightInput = input("height");
    const apexInput = input("apex");
    const doubleButton = root.querySelector('[data-area-action="double"]');
    const cutButton = root.querySelector('[data-area-action="cut"]');
    if (!stage || !baseInput || !heightInput || !apexInput) return;

    const left = mode === "double" ? 0 : SLIDE_REACH;
    const state = {
      base: Number(baseInput.value),
      height: Number(heightInput.value),
      apex: Number(apexInput.value),
      doubled: false,
      turn: 0,
      cut: false,
      shift: 0,
    };
    const sizes = new Set();
    const positions = new Set();
    let lastHeight = state.height;
    let lastArea = null;
    let note = "";
    let frame = 0;

    const apexRange = () => (mode === "double" ? [0, state.base] : [-SLIDE_REACH, state.base + SLIDE_REACH]);
    // Double mode leaves room for the copy; slide mode for every apex position.
    const columns = () => Math.max(MIN_COLS, mode === "double" ? state.base + state.apex : state.base + SLIDE_REACH * 2);

    const syncInputs = () => {
      const [min, max] = apexRange();
      apexInput.min = String(min);
      apexInput.max = String(max);
      state.apex = Math.min(Math.max(state.apex, min), max);
      apexInput.value = String(state.apex);
      output("base").textContent = String(state.base);
      output("height").textContent = String(state.height);
      const place = apexPlace(state.apex, state.base);
      output("apex").textContent = place;
      apexInput.setAttribute("aria-valuetext", `顶点${place}`);
      baseInput.setAttribute("aria-valuetext", `底 ${state.base} 厘米`);
      heightInput.setAttribute("aria-valuetext", `高 ${state.height} 厘米`);
    };

    const line = (parent, p, q, attrs) => T.svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, ...attrs }, parent);
    const text = (parent, x, y, content, attrs = {}) => {
      const label = T.svg("text", { x, y, "text-anchor": "middle", class: "label-halo", "font-size": 21, ...attrs }, parent);
      label.textContent = content;
      return label;
    };

    const draw = () => {
      T.clear(stage);
      const { base, height, apex } = state;
      const cols = columns();
      stage.setAttribute("viewBox", `0 0 ${cols * CELL + PAD_X * 2} ${HEIGHT}`);
      const grid = T.svg("g", { "aria-hidden": "true" }, stage);
      for (let x = 0; x <= cols; x += 1) line(grid, P(x, 0), P(x, ROWS), { class: "grid-line" });
      for (let y = 0; y <= ROWS; y += 1) line(grid, P(0, y), P(cols, y), { class: "grid-line" });

      const A = P(left, 0);
      const B = P(left + base, 0);
      const C = P(left + apex, height);
      const F = P(left + apex, 0);
      const D = P(left + base + apex, height);

      if (mode === "slide") {
        const lineAttrs = { stroke: "#172033", "stroke-width": 2.5, "stroke-dasharray": "10 6" };
        line(stage, P(0, 0), P(cols, 0), lineAttrs);
        line(stage, P(0, height), P(cols, height), lineAttrs);
        text(stage, P(cols, height).x - 6, P(0, height).y - 8, "顶点只在这条线上滑", { "text-anchor": "end", "font-size": 18 });
      }

      if (mode === "double" && state.doubled) {
        const M = lerp(B, C, 0.5);
        const copy = [A, B, C].map((p) => rotate(p, M, 180 * state.turn));
        if (state.cut && apex > 0) {
          // Rectangle: right part of the original, the copy, and the left piece moved by one base length.
          const offset = state.shift * base * CELL;
          T.svg("polygon", { class: "tri", points: T.pointsAttr([F, B, C]) }, stage);
          T.svg("polygon", { class: "tri alt", points: T.pointsAttr(copy) }, stage);
          T.svg("polygon", { class: "tri ghost", points: T.pointsAttr([A, F, C]) }, stage);
          const piece = [A, F, C].map((p) => ({ x: p.x + offset, y: p.y }));
          T.svg("polygon", { class: "tri", points: T.pointsAttr(piece), "stroke-dasharray": "4 0" }, stage);
          if (state.shift === 1) {
            T.svg("polygon", { points: T.pointsAttr([F, P(left + apex + base, 0), D, C]), fill: "none", stroke: "#5b3a8c", "stroke-width": 5 }, stage);
          }
        } else {
          T.svg("polygon", { class: "tri", points: T.pointsAttr([A, B, C]) }, stage);
          T.svg("polygon", { class: "tri alt", points: T.pointsAttr(copy), "fill-opacity": 0.85 }, stage);
        }
      } else {
        T.svg("polygon", { class: "tri", points: T.pointsAttr([A, B, C]) }, stage);
      }

      // Base: thick, labelled underneath.
      line(stage, A, B, { class: "side side-a" });
      text(stage, (A.x + B.x) / 2, A.y + 30, `底 ${base} 厘米`, { fill: "#1f5fa8" });

      // Height: dashed from the apex straight down; extend the base when the foot is outside.
      const outside = apex < 0 || apex > base;
      if (outside) {
        line(stage, apex < 0 ? F : B, apex < 0 ? A : F, { class: "height-line", "stroke-width": 3 });
        text(stage, (F.x + (apex < 0 ? A.x : B.x)) / 2, F.y + 30, "底延长", { "font-size": 16 });
      }
      line(stage, C, F, { class: "height-line", "stroke-width": 3 });
      const towards = outside ? (apex < 0 ? A : B) : (apex < base ? B : A);
      T.rightMark(stage, F, towards, C, 12);
      // Keep the label on the side facing the base so it never leaves the canvas.
      const heightLabelLeft = apex > base || (apex >= 0 && apex >= base / 2);
      text(stage, F.x + (heightLabelLeft ? -10 : 10), (C.y + F.y) / 2 + 6, `高 ${height} 厘米`, { "text-anchor": heightLabelLeft ? "end" : "start" });
      T.svg("circle", { class: "dot", cx: C.x, cy: C.y, r: 6 }, stage);
    };

    const kindOf = () => {
      const A = { x: 0, y: 0 };
      const B = { x: state.base, y: 0 };
      const C = { x: state.apex, y: state.height };
      return T.triangleKind([T.angleAt(A, B, C), T.angleAt(B, C, A), T.angleAt(C, A, B)]);
    };

    const describe = () => {
      const { base, height, apex } = state;
      const area = (base * height) / 2;
      const kind = kindOf();
      let readout;
      let label;
      if (mode === "double") {
        const product = base * height;
        if (!state.doubled) {
          readout = `这是一个${kind}，底 ${base} 厘米，高 ${height} 厘米。点“再拿一个一样的三角形拼一拼”。`;
          label = `方格图上一个${kind}，底 ${base} 厘米，高 ${height} 厘米。`;
        } else if (state.cut && apex > 0) {
          readout = `剪下左边的小三角形移到右边，变成长方形：长 = 底 = ${base} 厘米，宽 = 高 = ${height} 厘米。平行四边形面积 = 底 × 高 = ${base} × ${height} = ${product} 平方厘米，三角形面积 = ${product} ÷ 2 = ${areaText(area)} 平方厘米。`;
          label = `平行四边形沿高剪开，左边的小三角形移到右边，拼成长 ${base} 厘米、宽 ${height} 厘米的长方形。`;
        } else if (apex === 0) {
          readout = `两个完全一样的直角三角形拼成了长方形：长 ${base} 厘米，宽 ${height} 厘米。长方形面积 = ${base} × ${height} = ${product} 平方厘米，三角形面积 = ${product} ÷ 2 = ${areaText(area)} 平方厘米。`;
          label = `两个完全一样的直角三角形拼成长 ${base} 厘米、宽 ${height} 厘米的长方形。`;
        } else {
          readout = `两个完全一样的三角形拼成了平行四边形，底 ${base} 厘米，高 ${height} 厘米。平行四边形面积 = 底 × 高 = ${base} × ${height} = ${product} 平方厘米，三角形面积 = ${product} ÷ 2 = ${areaText(area)} 平方厘米。点“剪一剪变长方形”，看看为什么是底 × 高。`;
          label = `两个完全一样的三角形拼成底 ${base} 厘米、高 ${height} 厘米的平行四边形。`;
        }
      } else {
        const outside = apex < 0 || apex > base;
        readout = `${note}这是一个${kind}，顶点${apexPlace(apex, base)}。${outside ? "高落在三角形外面，要把底延长（虚线）才能画出高。" : ""}底 ${base} 厘米，高 ${height} 厘米，面积 = ${base} × ${height} ÷ 2 = ${areaText(area)} 平方厘米。`;
        label = `两条平行线之间的${kind}，底 ${base} 厘米，高 ${height} 厘米，顶点${apexPlace(apex, base)}${outside ? "，高画在三角形外面" : ""}。`;
      }
      T.setReadout(root, readout);
      stage.setAttribute("aria-label", label);
    };

    const render = () => {
      syncInputs();
      draw();
      describe();
      if (cutButton) {
        cutButton.disabled = !state.doubled || state.turn < 1;
        cutButton.setAttribute("aria-pressed", String(state.cut));
        cutButton.textContent = state.cut ? "移回去，变回平行四边形" : "剪一剪变长方形";
      }
      if (doubleButton) {
        doubleButton.setAttribute("aria-pressed", String(state.doubled));
        doubleButton.textContent = state.doubled ? "拿走拼上的三角形" : "再拿一个一样的三角形拼一拼";
      }
    };

    // Animate state[key] from its current value to `target` (0 or 1).
    const animate = (key, target, done) => {
      cancelAnimationFrame(frame);
      if (T.prefersReducedMotion()) {
        state[key] = target;
        render();
        done?.();
        return;
      }
      const from = state[key];
      const start = performance.now();
      const duration = 900;
      const step = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
        state[key] = from + (target - from) * eased;
        render();
        if (t < 1) frame = requestAnimationFrame(step);
        else done?.();
      };
      frame = requestAnimationFrame(step);
    };

    doubleButton?.addEventListener("click", () => {
      if (state.doubled) {
        cancelAnimationFrame(frame);
        Object.assign(state, { doubled: false, turn: 0, cut: false, shift: 0 });
        render();
        return;
      }
      state.doubled = true;
      state.turn = 0;
      animate("turn", 1, () => T.markGoal(root, "double"));
    });

    cutButton?.addEventListener("click", () => {
      if (!state.doubled) return;
      if (state.apex === 0) {
        T.setReadout(root, "两个直角三角形已经拼成长方形了，不用剪。把顶点往右移一移，再试试。");
        return;
      }
      if (state.cut) {
        animate("shift", 0, () => {
          state.cut = false;
          render();
        });
        return;
      }
      state.cut = true;
      state.shift = 0;
      animate("shift", 1, () => T.markGoal(root, "cut"));
    });

    const onInput = () => {
      const nextBase = Number(baseInput.value);
      const nextHeight = Number(heightInput.value);
      state.base = nextBase;
      state.height = nextHeight;
      state.apex = Number(apexInput.value);
      if (mode === "double" && state.apex === 0 && state.cut) Object.assign(state, { cut: false, shift: 0 });
      note = "";
      render();
    };

    const onChange = (event) => {
      if (mode === "double") {
        sizes.add(`${state.base}×${state.height}`);
        if (sizes.size >= 3) T.markGoal(root, "sizes");
        return;
      }
      const area = (state.base * state.height) / 2;
      if (event.target === apexInput) {
        positions.add(state.apex);
        if (positions.size >= 3) T.markGoal(root, "positions");
        if (state.apex < 0 || state.apex > state.base) T.markGoal(root, "outside");
        note = area === lastArea ? `顶点移动了，底和高没变，面积还是 ${areaText(area)} 平方厘米。` : "";
      } else if (event.target === heightInput && state.height !== lastHeight) {
        note = `高变了，面积也跟着变了：从 ${areaText(lastArea)} 平方厘米变成 ${areaText(area)} 平方厘米。`;
        T.markGoal(root, "change-height");
      } else {
        note = area === lastArea ? "" : `底变了，面积也跟着变了：现在是 ${areaText(area)} 平方厘米。`;
      }
      lastHeight = state.height;
      lastArea = area;
      describe();
    };

    [baseInput, heightInput, apexInput].forEach((element) => {
      element.addEventListener("input", onInput);
      element.addEventListener("change", onChange);
    });

    syncInputs();
    sizes.add(`${state.base}×${state.height}`);
    positions.add(state.apex);
    lastArea = (state.base * state.height) / 2;
    render();
  };

  document.querySelectorAll("[data-area-lab]").forEach(setup);
})();
