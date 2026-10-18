(() => {
  // Stick lab for lesson 2 (三角形任意两边之和大于第三边). Load after triangle-lab.js.
  //
  // Markup contract:
  // - [data-stick-lab] root with data-checkpoint / data-checkpoint-id and
  //   optional data-start="4,5,6" (lengths of sticks a, b, c in cm).
  // - svg[data-stick-svg]: drawn here.
  // - For each stick k in a, b, c: [data-stick-dec="k"], output[data-stick-value="k"],
  //   [data-stick-inc="k"] (1–12 cm).
  // - [data-stick-try] assembles the sticks; tbody[data-stick-log] records tries.
  // - [data-lab-feedback] readout, .lab-goals li[data-goal] with ids can, equal,
  //   less, and a disabled [data-complete-checkpoint] button.
  //
  // The longest stick is laid as the base. If the other two add up to more, the
  // triangle is drawn to scale; if exactly equal they lie flat on the base; if
  // shorter they are raised from both ends and cannot meet.

  const T = window.KnowtrailTriangle;
  if (!T) return;

  const S = 26; // px per cm
  const W = 560;
  const BASE_Y = 282;
  const MIN = 1;
  const MAX = 12;
  const STICKS = [
    { key: "a", name: "蓝棒", side: "side-a" },
    { key: "b", name: "橙棒", side: "side-b" },
    { key: "c", name: "绿棒", side: "side-c" },
  ];
  const nameOf = (key) => STICKS.find((stick) => stick.key === key).name;

  const setup = (root) => {
    const svgEl = root.querySelector("[data-stick-svg]");
    const log = root.querySelector("[data-stick-log]");
    const tryButton = root.querySelector("[data-stick-try]");
    const start = (root.dataset.start || "4,5,6").split(",").map(Number);
    const lengths = { a: start[0], b: start[1], c: start[2] };
    let assembled = false;
    let tries = 0;

    const stickLine = (parent, p, q, side) => {
      T.svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: `side ${side}`, "stroke-width": 10 }, parent);
    };
    const joint = (parent, p) => T.svg("circle", { cx: p.x, cy: p.y, r: 5, fill: "#172033" }, parent);
    const text = (parent, x, y, content, attrs = {}) => {
      const element = T.svg("text", { x, y, "text-anchor": "middle", "font-size": 21, class: "label-halo", ...attrs }, parent);
      element.textContent = content;
      return element;
    };

    // Shorter two (x, y) and the longest (z), keeping each stick's identity.
    const sorted = () => {
      const list = STICKS.map((stick) => ({ ...stick, cm: lengths[stick.key] })).sort((p, q) => q.cm - p.cm);
      return { z: list[0], x: list[1], y: list[2] };
    };
    const verdict = () => {
      const { x, y, z } = sorted();
      const sum = x.cm + y.cm;
      if (sum > z.cm) return { kind: "can", sum, x, y, z };
      if (sum === z.cm) return { kind: "equal", sum, x, y, z };
      return { kind: "less", sum, x, y, z };
    };

    const drawTray = () => {
      STICKS.forEach((stick, index) => {
        const yPos = 70 + index * 80;
        stickLine(svgEl, { x: 40, y: yPos }, { x: 40 + lengths[stick.key] * S, y: yPos }, stick.side);
        text(svgEl, 40, yPos - 16, `${stick.name} ${lengths[stick.key]} 厘米`, { "text-anchor": "start" });
      });
    };

    const drawResult = (result) => {
      const { x, y, z } = result;
      const baseLen = z.cm * S;
      const a = { x: (W - baseLen) / 2, y: BASE_Y };
      const b = { x: a.x + baseLen, y: BASE_Y };
      if (result.kind === "can") {
        const left = y.cm * S;
        const right = x.cm * S;
        const px = (left * left - right * right + baseLen * baseLen) / (2 * baseLen);
        const c = { x: a.x + px, y: BASE_Y - Math.sqrt(Math.max(left * left - px * px, 0)) };
        T.svg("polygon", { points: T.pointsAttr([a, b, c]), fill: "#f6e3c8", stroke: "none" }, svgEl);
        stickLine(svgEl, a, b, z.side);
        stickLine(svgEl, a, c, y.side);
        stickLine(svgEl, b, c, x.side);
        [a, b, c].forEach((p) => joint(svgEl, p));
        const centre = T.centroid([a, b, c]);
        const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
        T.vertexLabel(svgEl, mid(a, b), centre, `${z.cm}`, 22, { "font-size": 21 });
        T.vertexLabel(svgEl, mid(a, c), centre, `${y.cm}`, 22, { "font-size": 21 });
        T.vertexLabel(svgEl, mid(b, c), centre, `${x.cm}`, 22, { "font-size": 21 });
        text(svgEl, W / 2, 26, "围成了三角形！");
      } else if (result.kind === "equal") {
        stickLine(svgEl, a, b, z.side);
        const lift = 16;
        const m = { x: a.x + y.cm * S, y: BASE_Y - lift };
        stickLine(svgEl, { x: a.x, y: BASE_Y - lift }, { x: m.x - 2, y: m.y }, y.side);
        stickLine(svgEl, { x: m.x + 2, y: m.y }, { x: b.x, y: BASE_Y - lift }, x.side);
        text(svgEl, (a.x + m.x) / 2, BASE_Y - 34, `${y.cm}`);
        text(svgEl, (m.x + b.x) / 2, BASE_Y - 34, `${x.cm}`);
        text(svgEl, W / 2, BASE_Y + 26, `${z.cm}`);
        text(svgEl, W / 2, 180, `${y.cm} + ${x.cm} = ${z.cm}：竖不起来，平躺成一条线`);
      } else {
        stickLine(svgEl, a, b, z.side);
        const tilt = T.rad(38);
        const endX = { x: a.x + x.cm * S * Math.cos(tilt), y: BASE_Y - x.cm * S * Math.sin(tilt) };
        const endY = { x: b.x - y.cm * S * Math.cos(tilt), y: BASE_Y - y.cm * S * Math.sin(tilt) };
        stickLine(svgEl, a, endX, x.side);
        stickLine(svgEl, b, endY, y.side);
        [a, b].forEach((p) => joint(svgEl, p));
        T.svg("line", { x1: endX.x, y1: endX.y, x2: endY.x, y2: endY.y, stroke: "#c0392b", "stroke-width": 3, "stroke-dasharray": "6 5" }, svgEl);
        text(svgEl, (endX.x + endY.x) / 2, Math.min(endX.y, endY.y) - 18, "够不着", { fill: "#c0392b" });
        text(svgEl, W / 2, BASE_Y + 26, `${z.cm}`);
        text(svgEl, W / 2, 40, `${y.cm} + ${x.cm} = ${result.sum}，比 ${z.cm} 短：两头碰不到一起`);
      }
    };

    const describe = (result) => {
      const list = `蓝棒 ${lengths.a} 厘米、橙棒 ${lengths.b} 厘米、绿棒 ${lengths.c} 厘米`;
      if (!result) return `小棒实验台：${list}，还没有围。`;
      if (result.kind === "can") return `小棒实验台：${list}。较短两根 ${result.y.cm} + ${result.x.cm} = ${result.sum}，比最长的 ${result.z.cm} 厘米长，围成了三角形。`;
      if (result.kind === "equal") return `小棒实验台：${list}。较短两根加起来正好等于最长的 ${result.z.cm} 厘米，平躺在它上面成了一条线，围不成三角形。`;
      return `小棒实验台：${list}。较短两根加起来只有 ${result.sum} 厘米，比最长的 ${result.z.cm} 厘米短，两头够不着，围不成三角形。`;
    };

    const draw = () => {
      T.clear(svgEl);
      const result = assembled ? verdict() : null;
      if (result) drawResult(result);
      else drawTray();
      svgEl.setAttribute("aria-label", describe(result));
      STICKS.forEach(({ key }) => {
        const output = root.querySelector(`[data-stick-value="${key}"]`);
        if (output) output.textContent = `${lengths[key]} 厘米`;
        const dec = root.querySelector(`[data-stick-dec="${key}"]`);
        const inc = root.querySelector(`[data-stick-inc="${key}"]`);
        if (dec) dec.disabled = lengths[key] <= MIN;
        if (inc) inc.disabled = lengths[key] >= MAX;
      });
    };

    const doneMessage = "三种情况都找到了：较短两根加起来大于最长的，能围成；等于或小于，都围不成。按下面的按钮完成实验。";

    const record = (result) => {
      tries += 1;
      if (log) {
        const row = document.createElement("tr");
        const outcome = { can: "能", equal: "不能（平躺）", less: "不能（够不着）" }[result.kind];
        const sign = { can: ">", equal: "=", less: "<" }[result.kind];
        [lengths.a, lengths.b, lengths.c, `${result.y.cm} + ${result.x.cm} = ${result.sum}`, `${result.sum} ${sign} ${result.z.cm}`, outcome].forEach((value) => {
          const cell = document.createElement("td");
          cell.textContent = String(value);
          row.append(cell);
        });
        log.prepend(row);
        while (log.rows.length > 6) log.deleteRow(log.rows.length - 1);
      }
      const wasDone = root.querySelector(`.lab-goals [data-goal="${result.kind}"]`)?.classList.contains("is-done");
      const compare = { can: "大于", equal: "等于", less: "小于" }[result.kind];
      const answer = result.kind === "can" ? "能围成三角形" : "围不成三角形";
      T.setReadout(root, `最长的是${result.z.name} ${result.z.cm} 厘米。较短两根 ${result.y.cm} + ${result.x.cm} = ${result.sum}，${compare} ${result.z.cm} → ${answer}。${result.kind === "less" ? `就算两根都放平，也还差 ${result.z.cm - result.sum} 厘米。` : ""}`, result.kind === "can");
      T.markGoal(root, result.kind, wasDone ? undefined : doneMessage);
    };

    STICKS.forEach(({ key }) => {
      const change = (delta) => {
        const next = Math.min(MAX, Math.max(MIN, lengths[key] + delta));
        if (next === lengths[key]) return;
        lengths[key] = next;
        assembled = false;
        draw();
        T.setReadout(root, `${nameOf(key)}现在是 ${next} 厘米。调好以后，按“围一围”。`);
      };
      root.querySelector(`[data-stick-dec="${key}"]`)?.addEventListener("click", () => change(-1));
      root.querySelector(`[data-stick-inc="${key}"]`)?.addEventListener("click", () => change(1));
    });

    tryButton?.addEventListener("click", () => {
      assembled = true;
      draw();
      record(verdict());
    });

    draw();
    T.setReadout(root, "用 + 和 − 调好三根小棒的长度，再按“围一围”。");
    return { tries: () => tries };
  };

  document.querySelectorAll("[data-stick-lab]").forEach(setup);
})();
