(() => {
  // Frame lab for lesson 1 (三角形的稳定性). Load after triangle-lab.js.
  //
  // Markup contract:
  // - [data-frame-lab] root with data-checkpoint / data-checkpoint-id.
  // - svg[data-frame-svg]: drawn here (a triangle frame of 8, 6, 7 cm sticks and
  //   an 8 cm × 6 cm rectangle frame; the brace is 10 cm).
  // - Buttons: [data-frame-push="triangle"], [data-frame-push="quad"],
  //   [data-frame-brace] (toggle, aria-pressed), [data-frame-reset].
  // - [data-lab-feedback] readout, .lab-goals li[data-goal] with ids
  //   push-triangle, push-quad, push-braced, and a disabled
  //   [data-complete-checkpoint] button enabled when all goals are done.
  //
  // Pushing the rectangle shears it: the four sticks keep their lengths, only
  // the angles change. The triangle and the braced rectangle only shake.

  const T = window.KnowtrailTriangle;
  if (!T) return;

  const S = 20; // px per cm
  const BASE_Y = 250;
  const TRI = (() => {
    const a = { x: 40, y: BASE_Y };
    const b = { x: 40 + 8 * S, y: BASE_Y };
    const left = 6 * S;
    const right = 7 * S;
    const base = 8 * S;
    const px = (left * left - right * right + base * base) / (2 * base);
    const c = { x: a.x + px, y: BASE_Y - Math.sqrt(left * left - px * px) };
    return { a, b, c };
  })();
  const QUAD = { left: 330, width: 8 * S, height: 6 * S };
  const MAX_SHEAR = 60; // horizontal shift of the top stick at full tilt (30°)
  let labCount = 0;

  const setup = (root) => {
    const svgEl = root.querySelector("[data-frame-svg]");
    const braceButton = root.querySelector("[data-frame-brace]");
    const pushButtons = [...root.querySelectorAll("[data-frame-push]")];
    const resetButton = root.querySelector("[data-frame-reset]");
    const markerId = `frame-arrow-${(labCount += 1)}`;

    const state = { dx: 0, braced: false, busy: false, arrow: null, shakeTri: 0, shakeQuad: 0 };

    const stick = (parent, p, q, extraClass = "") => {
      T.svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: "#5c3a1a", "stroke-width": 13, "stroke-linecap": "round", class: extraClass }, parent);
      T.svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: extraClass === "brace" ? "#e8b67a" : "#c98b4a", "stroke-width": 8, "stroke-linecap": "round" }, parent);
    };
    const joint = (parent, p) => T.svg("circle", { cx: p.x, cy: p.y, r: 6, fill: "#5c3a1a" }, parent);
    const label = (parent, x, y, text, anchor = "middle") => {
      const element = T.svg("text", { x, y, "text-anchor": anchor, "font-size": 19, class: "label-halo" }, parent);
      element.textContent = text;
    };

    const quadPoints = () => {
      const { left, width, height } = QUAD;
      const rise = Math.sqrt(height * height - state.dx * state.dx);
      return {
        bl: { x: left, y: BASE_Y },
        br: { x: left + width, y: BASE_Y },
        tr: { x: left + width + state.dx, y: BASE_Y - rise },
        tl: { x: left + state.dx, y: BASE_Y - rise },
      };
    };

    const describe = () => {
      const quad = state.dx === 0 ? "方方正正，四个角都是直角" : "被推歪了，角变了，四根小棒的长度没变";
      return `框架实验台：左边是三角形框，用 8 厘米、6 厘米、7 厘米三根小棒钉成；右边是四边形框，${quad}${state.braced ? "，还斜着加了一根 10 厘米的斜杆，分成了两个三角形" : ""}。`;
    };

    const draw = () => {
      T.clear(svgEl);
      const defs = T.svg("defs", {}, svgEl);
      const marker = T.svg("marker", { id: markerId, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: "auto" }, defs);
      T.svg("path", { d: "M0,0 L10,5 L0,10 Z", fill: "#c0392b" }, marker);
      T.svg("line", { x1: 0, y1: BASE_Y + 8, x2: 600, y2: BASE_Y + 8, stroke: "#c9cfdb", "stroke-width": 2 }, svgEl);

      // Triangle frame.
      const triGroup = T.svg("g", { transform: `translate(${state.shakeTri} 0)` }, svgEl);
      const { a, b, c } = TRI;
      stick(triGroup, a, b);
      stick(triGroup, a, c);
      stick(triGroup, b, c);
      [a, b, c].forEach((p) => joint(triGroup, p));
      label(triGroup, (a.x + b.x) / 2, BASE_Y + 28, "8 厘米");
      label(triGroup, (a.x + c.x) / 2 - 12, (a.y + c.y) / 2, "6 厘米", "end");
      label(triGroup, (b.x + c.x) / 2 + 12, (b.y + c.y) / 2, "7 厘米", "start");
      label(svgEl, (a.x + b.x) / 2, 84, "三角形框");

      // Quadrilateral frame.
      const quadGroup = T.svg("g", { transform: `translate(${state.shakeQuad} 0)` }, svgEl);
      const q = quadPoints();
      if (state.braced) {
        T.svg("polygon", { points: T.pointsAttr([q.bl, q.br, q.tr]), class: "tri alt", "stroke-width": 0, opacity: 0.8 }, quadGroup);
        T.svg("polygon", { points: T.pointsAttr([q.bl, q.tr, q.tl]), class: "tri third", "stroke-width": 0, opacity: 0.8 }, quadGroup);
      }
      stick(quadGroup, q.bl, q.br);
      stick(quadGroup, q.br, q.tr);
      stick(quadGroup, q.tr, q.tl);
      stick(quadGroup, q.tl, q.bl);
      if (state.braced) {
        stick(quadGroup, q.bl, q.tr, "brace");
        label(quadGroup, q.tl.x + 75, q.tl.y + 26, "斜杆 10 厘米", "middle");
      }
      [q.bl, q.br, q.tr, q.tl].forEach((p) => joint(quadGroup, p));
      label(quadGroup, (q.bl.x + q.br.x) / 2, BASE_Y + 28, "8 厘米");
      label(quadGroup, (q.tl.x + q.tr.x) / 2, q.tl.y - 14, "8 厘米");
      label(quadGroup, (q.bl.x + q.tl.x) / 2 + 14, (q.bl.y + q.tl.y) / 2 + 12, "6 厘米", "start");
      label(quadGroup, (q.br.x + q.tr.x) / 2 - 14, (q.br.y + q.tr.y) / 2 + 12, "6 厘米", "end");
      if (Math.abs(state.dx) < 0.5) {
        T.rightMark(quadGroup, q.bl, q.br, q.tl, 16);
      } else {
        T.svg("path", { class: "arc angle-1", d: T.arcPath(q.bl, q.br, q.tl, 26), "stroke-width": 4 }, quadGroup);
        label(quadGroup, q.bl.x + 36, BASE_Y - 12, "角变了", "start");
      }
      label(svgEl, QUAD.left + QUAD.width / 2, 84, "四边形框");

      // Push arrow.
      if (state.arrow === "triangle") {
        T.svg("path", { d: `M2,${c.y + 20} H${c.x - 26}`, stroke: "#c0392b", "stroke-width": 6, "marker-end": `url(#${markerId})` }, svgEl);
      } else if (state.arrow === "quad-right") {
        T.svg("path", { d: `M${QUAD.left - 70},${q.tl.y + 20} H${q.tl.x - 14}`, stroke: "#c0392b", "stroke-width": 6, "marker-end": `url(#${markerId})` }, svgEl);
      } else if (state.arrow === "quad-left") {
        T.svg("path", { d: `M598,${q.tr.y + 20} H${q.tr.x + 14}`, stroke: "#c0392b", "stroke-width": 6, "marker-end": `url(#${markerId})` }, svgEl);
      }
      svgEl.setAttribute("aria-label", describe());
    };

    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

    const animate = (duration, step, done) => {
      if (T.prefersReducedMotion()) {
        step(1);
        draw();
        done?.();
        return;
      }
      state.busy = true;
      const start = performance.now();
      const frame = (now) => {
        const t = Math.min((now - start) / duration, 1);
        step(t);
        draw();
        if (t < 1) requestAnimationFrame(frame);
        else {
          state.busy = false;
          done?.();
        }
      };
      requestAnimationFrame(frame);
    };

    const shearTo = (target, done) => {
      const from = state.dx;
      animate(800, (t) => { state.dx = from + (target - from) * ease(t); }, () => {
        state.dx = target;
        draw();
        done?.();
      });
    };

    const shake = (key, done) => {
      animate(500, (t) => { state[key] = t >= 1 ? 0 : Math.sin(t * Math.PI * 6) * 4; }, () => {
        state[key] = 0;
        draw();
        done?.();
      });
    };

    const doneMessage = "三个实验都做完了：三角形框推不动；四边形框一推就歪；加一根斜杆分成两个三角形，就推不动了。按下面的按钮完成实验。";
    // The summary replaces the readout only when the last goal is first reached.
    const goal = (id) => {
      const wasDone = root.querySelector(`.lab-goals [data-goal="${id}"]`)?.classList.contains("is-done");
      T.markGoal(root, id, wasDone ? undefined : doneMessage);
    };

    const pushTriangle = () => {
      state.arrow = "triangle";
      shake("shakeTri", () => {
        T.setReadout(root, "推了三角形框：纹丝不动！8 厘米、6 厘米、7 厘米这三根小棒，只能围成这一种形状，所以推不歪。");
        goal("push-triangle");
      });
    };

    const pushQuad = () => {
      if (state.braced) {
        state.arrow = "quad-right";
        shake("shakeQuad", () => {
          T.setReadout(root, "加了斜杆的四边形框也推不动了：斜杆把它分成了两个三角形，每个三角形的形状都定了。");
          goal("push-braced");
        });
        return;
      }
      const target = state.dx > 0 ? -MAX_SHEAR : MAX_SHEAR;
      const again = state.dx !== 0;
      state.arrow = target > 0 ? "quad-right" : "quad-left";
      shearTo(target, () => {
        T.setReadout(root, again
          ? "又被推向另一边，还是歪的。同样的四根小棒，能拼出很多种不同的形状。"
          : "四边形框被推歪了！四根小棒还是 8 厘米、6 厘米、8 厘米、6 厘米，长度一点没变，变的是角。");
        goal("push-quad");
      });
    };

    const setBraced = (braced) => {
      const apply = () => {
        state.braced = braced;
        state.arrow = null;
        braceButton.setAttribute("aria-pressed", String(braced));
        braceButton.textContent = braced ? "拿掉斜杆" : "给四边形加斜杆";
        draw();
        T.setReadout(root, braced
          ? "斜着加了一根 10 厘米的斜杆，四边形框被分成了两个三角形。推一推四边形试试。"
          : "拿掉了斜杆，四边形框又能被推歪了。");
      };
      if (braced && state.dx !== 0) {
        T.setReadout(root, "先把歪了的框扶正……");
        shearTo(0, apply);
      } else {
        apply();
      }
    };

    pushButtons.forEach((button) => button.addEventListener("click", () => {
      if (state.busy) return;
      if (button.dataset.framePush === "triangle") pushTriangle();
      else pushQuad();
    }));
    braceButton?.addEventListener("click", () => {
      if (!state.busy) setBraced(!state.braced);
    });
    resetButton?.addEventListener("click", () => {
      if (state.busy) return;
      state.arrow = null;
      shearTo(0, () => T.setReadout(root, "两个框都扶正了。"));
    });

    draw();
    T.setReadout(root, "先推一推三角形框，再推一推四边形框，看看谁会变形。");
  };

  document.querySelectorAll("[data-frame-lab]").forEach(setup);
})();
