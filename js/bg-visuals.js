// ===== 섹션 배경 그래픽 =====
// <canvas class="bg-viz" data-viz="fingerprint|gitgraph|scoreboard|signal">
// 모든 그림은 계속 움직이되, 화면에 보일 때만 돈다. 밝기는 CSS의 .bg-viz opacity로 낮춘다.
// 색은 섹션의 --sec. '동작 줄이기' 설정이면 완성된 그림을 바로 보여준다.
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NEUTRAL = "238, 240, 245";

  const hexToRgb = (hex) => {
    const m = hex.trim().replace("#", "");
    const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  };
  // 시드 고정 난수: 새로고침해도 같은 그림
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // 컨테이너(1120px) 오른쪽 바깥 여백: 글과 겹치지 않는 자리
  const edgeX = (w) => (w > 960 ? Math.max(w * 0.86, (w + 1120) / 2 + 40) : w * 0.5);
  const box1120 = (w) => { const cw = Math.min(1120, w) - 64; return { x: (w - cw) / 2, w: cw }; };

  // ---------- 1. 지문 (About): 스캔 라인이 위에서 아래로 한 번 지나가고 멈춤 ----------
  function fingerprint(ctx, w, h, sec) {
    const DUR = 2.6;
    let ridges, cx, cy, R;

    function build() {
      const rand = rng(11);
      cx = edgeX(w); cy = h * 0.5;
      R = Math.min(h * 0.4, w > 960 ? 190 : w * 0.42);
      ridges = [];
      const phase = rand() * 10;
      for (let r = 10; r < R; r += 7) {
        const pts = [];
        const steps = Math.max(40, Math.floor(r * 0.9));
        const gapAt = rand() * Math.PI * 2;
        const gapLen = (0.25 + rand() * 0.45) * (r < 40 ? 0.4 : 1);
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const d = Math.abs(((a - gapAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (d < gapLen / 2) { pts.push(null); continue; }
          const rr = r + Math.sin(a * 3 + r * 0.08 + phase) * 2.2 + Math.sin(a * 7 + phase) * 1.1;
          const squash = Math.sin(a) > 0 ? 0.92 : 1.08;
          pts.push([cx + Math.cos(a) * rr * 0.78, cy + Math.sin(a) * rr * squash]);
        }
        ridges.push(pts);
      }
    }

    function stroke(color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ridges.forEach((pts) => {
        let pen = false;
        pts.forEach((p) => {
          if (!p) { pen = false; return; }
          if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; }
        });
      });
      ctx.stroke();
    }

    function brackets() {
      const bx = R * 0.95, by = R * 1.12, bl = 16;
      ctx.strokeStyle = `rgba(${NEUTRAL}, 0.2)`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        const x = cx + sx * bx, y = cy + sy * by;
        ctx.moveTo(x, y - sy * bl); ctx.lineTo(x, y); ctx.lineTo(x - sx * bl, y);
      });
      ctx.stroke();
    }

    build();
    return {
      resize(nw, nh) { w = nw; h = nh; build(); },
      loop: true, // 지문만은 스캔이 계속 오간다 (화면 밖이면 멈춤)
      render(t) {
        ctx.clearRect(0, 0, w, h);
        // 지문 본체는 아주 흐리게
        stroke(`rgba(${NEUTRAL}, 0.05)`);
        brackets();

        // 위→아래→위 왕복, 한 번에 3.5초
        const period = DUR * 2.7;
        const p = (t % period) / period;
        const e = 0.5 - Math.cos(p * Math.PI * 2) / 2;
        const top = cy - R * 1.1, bottom = cy + R * 1.1;
        const scanY = top + e * (bottom - top);

        // 스캔 띠 안쪽의 융선만 섹션색으로 빛남
        const band = 30;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, scanY - band, w, band * 2); ctx.clip();
        const g = ctx.createLinearGradient(0, scanY - band, 0, scanY + band);
        g.addColorStop(0, `rgba(${sec}, 0)`);
        g.addColorStop(0.5, `rgba(${sec}, 0.75)`);
        g.addColorStop(1, `rgba(${sec}, 0)`);
        stroke(g);
        ctx.restore();

        // 스캔 라인 + 은은한 번짐
        const lw = R * 1.05;
        const lg = ctx.createLinearGradient(cx - lw, 0, cx + lw, 0);
        lg.addColorStop(0, `rgba(${sec}, 0)`);
        lg.addColorStop(0.5, `rgba(${sec}, 0.85)`);
        lg.addColorStop(1, `rgba(${sec}, 0)`);
        ctx.save();
        ctx.shadowColor = `rgba(${sec}, 0.8)`;
        ctx.shadowBlur = 10;
        ctx.fillStyle = lg;
        ctx.fillRect(cx - lw, scanY - 0.75, lw * 2, 1.5);
        ctx.restore();
        return true;
      },
    };
  }

  // ---------- 2. Git 브랜치 그래프 (Projects): 오른쪽에서 새 커밋이 생기며 왼쪽으로 계속 흐름 ----------
  function gitgraph(ctx, w, h, sec) {
    const LANE = 32, SPEED = 26;
    let commits, lanesY, active, lastT = 0, spawnIn = 0, rand;

    function layout() {
      const top = h - 56 - 3 * LANE;
      lanesY = [0, 1, 2, 3].map((i) => top + i * LANE);
    }

    function addCommit(x) {
      const lanes = [...active.keys()];
      const free = [1, 2, 3].filter((l) => !active.has(l));
      const roll = rand();
      let c;
      if (free.length && roll < 0.2) {
        c = { x, lane: free[0], parents: [active.get(0)] };
        active.set(c.lane, c);
      } else if (lanes.length > 1 && roll < 0.38) {
        const side = lanes.filter((l) => l !== 0);
        const lane = side[Math.floor(rand() * side.length)];
        c = { x, lane: 0, parents: [active.get(0), active.get(lane)], merge: true };
        active.delete(lane); active.set(0, c);
      } else {
        const lane = lanes[Math.floor(rand() * lanes.length)];
        c = { x, lane, parents: [active.get(lane)] };
        active.set(lane, c);
      }
      commits.push(c);
    }

    function seed() {
      rand = rng(23);
      commits = []; active = new Map();
      const root = { x: -20, lane: 0, parents: [] };
      commits.push(root); active.set(0, root);
      for (let x = 20; x < w + 20; x += 52 + rand() * 22) addCommit(x);
    }

    function edge(a, b) {
      const ya = lanesY[a.lane], yb = lanesY[b.lane];
      ctx.moveTo(a.x, ya);
      if (ya === yb) ctx.lineTo(b.x, yb);
      else { const mx = (a.x + b.x) / 2; ctx.bezierCurveTo(mx, ya, mx, yb, b.x, yb); }
    }

    layout(); seed();
    return {
      loop: true,
      resize(nw, nh) { w = nw; h = nh; layout(); seed(); },
      render(t) {
        const dt = Math.max(0, Math.min(0.05, t - lastT));
        lastT = t;
        commits.forEach((c) => (c.x -= SPEED * dt));
        spawnIn -= dt;
        if (spawnIn <= 0 && commits[commits.length - 1].x < w - 40) {
          addCommit(w + 20);
          spawnIn = 1.2 + rand() * 1.2;
        }
        const live = new Set(active.values());
        commits = commits.filter((c) => c.x > -80 || live.has(c));

        ctx.clearRect(0, 0, w, h);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(${NEUTRAL}, 0.12)`;
        ctx.beginPath();
        commits.forEach((c) => c.parents.forEach((pa) => pa && edge(pa, c)));
        ctx.stroke();

        const head = [...commits].reverse().find((c) => c.x < w);
        commits.forEach((c) => {
          const y = lanesY[c.lane];
          ctx.beginPath();
          ctx.arc(c.x, y, c.merge ? 4.5 : 3.5, 0, Math.PI * 2);
          if (c === head) { ctx.fillStyle = `rgba(${sec}, 0.9)`; ctx.fill(); }
          else {
            ctx.fillStyle = "#0b0d14"; ctx.fill();
            ctx.lineWidth = 1.25;
            ctx.strokeStyle = c.lane === 0 ? `rgba(${sec}, 0.4)` : `rgba(${NEUTRAL}, 0.22)`;
            ctx.stroke();
          }
        });
        return true;
      },
    };
  }

  // ---------- 3. 스코어보드 (Competitions): 점수선이 올라가고, 잠시 머문 뒤 새 대회로 반복 ----------
  function scoreboard(ctx, w, h, sec) {
    const RUN = 18, HOLD = 3, FADE = 1.2, CYCLE = RUN + HOLD + FADE;
    let teams, box, genIdx = -1;

    function layout() {
      const c = box1120(w);
      box = { x: c.x, y: h * 0.2, w: c.w, h: h * 0.66 };
    }
    function gen(idx) {
      const rand = rng(37 + idx * 101);
      teams = Array.from({ length: 6 }, (_, i) => {
        const solves = [];
        let s = 0, f = 0.03 + rand() * 0.12;
        while (f < 0.97) {
          s += [100, 100, 200, 300, 500][Math.floor(rand() * 5)];
          solves.push([f, s]);
          f += 0.07 + rand() * 0.16;
        }
        return { solves, mine: i === 0 };
      });
      const max = Math.max(...teams.map((tm) => (tm.solves.length ? tm.solves[tm.solves.length - 1][1] : 1)));
      teams.forEach((tm) => (tm.max = max));
      genIdx = idx;
    }

    layout();
    return {
      loop: true,
      resize(nw, nh) { w = nw; h = nh; layout(); },
      render(t) {
        const idx = Math.floor(t / CYCLE);
        if (idx !== genIdx) gen(idx);
        const local = t - idx * CYCLE;
        const prog = Math.min(1, local / RUN);
        const alpha = local > RUN + HOLD ? 1 - (local - RUN - HOLD) / FADE : Math.min(1, local * 2);

        ctx.clearRect(0, 0, w, h);
        ctx.globalAlpha = Math.max(0, alpha);

        ctx.strokeStyle = `rgba(${NEUTRAL}, 0.05)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const y = box.y + (box.h * i) / 4;
          ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y);
        }
        ctx.stroke();

        [...teams].reverse().forEach((tm) => {
          const X = (f) => box.x + f * box.w;
          const Y = (s) => box.y + box.h - (s / tm.max) * box.h;
          let y = Y(0);
          ctx.beginPath();
          ctx.moveTo(X(0), y);
          for (const [f, s] of tm.solves) {
            if (f > prog) break;
            ctx.lineTo(X(f), y); y = Y(s); ctx.lineTo(X(f), y);
          }
          ctx.lineTo(X(prog), y);
          ctx.strokeStyle = tm.mine ? `rgba(${sec}, 0.75)` : `rgba(${NEUTRAL}, 0.12)`;
          ctx.lineWidth = tm.mine ? 1.75 : 1;
          ctx.stroke();
          if (tm.mine) {
            ctx.fillStyle = `rgba(${sec}, 0.9)`;
            ctx.beginPath(); ctx.arc(X(prog), y, 3, 0, Math.PI * 2); ctx.fill();
            // 방금 문제를 푼 순간엔 작은 링
            const hit = tm.solves.find(([f]) => f <= prog && prog - f < 0.025);
            if (hit) {
              const k = (prog - hit[0]) / 0.025;
              ctx.strokeStyle = `rgba(${sec}, ${0.5 * (1 - k)})`;
              ctx.lineWidth = 1.25;
              ctx.beginPath(); ctx.arc(X(hit[0]), y, 4 + k * 12, 0, Math.PI * 2); ctx.stroke();
            }
          }
        });
        ctx.globalAlpha = 1;
        return true;
      },
    };
  }

  // ---------- 4. 신호 (Contact): 파동이 1.8초마다 퍼져 나감 ----------
  function signal(ctx, w, h, sec) {
    const EVERY = 1.8, SPEED = 50;
    let cx, cy, maxR;
    const layout = () => { cx = edgeX(w); cy = h * 0.5; maxR = Math.max(w, h) * 0.6; };
    layout();
    return {
      loop: true,
      resize(nw, nh) { w = nw; h = nh; layout(); },
      render(t) {
        // 처음부터 화면에 파동이 차 있도록 시간을 앞당겨 계산
        const T = t + maxR / SPEED;
        ctx.clearRect(0, 0, w, h);

        ctx.strokeStyle = `rgba(${NEUTRAL}, 0.05)`;
        ctx.lineWidth = 1;
        [80, 160, 240, 320].forEach((r) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });

        ctx.lineWidth = 1.5;
        const kMin = Math.ceil((T - maxR / SPEED) / EVERY), kMax = Math.floor(T / EVERY);
        for (let k = kMin; k <= kMax; k++) {
          const r = (T - k * EVERY) * SPEED;
          if (r < 0 || r >= maxR) continue;
          const f = r / maxR;
          ctx.strokeStyle = `rgba(${sec}, ${0.4 * Math.pow(1 - f, 1.6)})`;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        }

        ctx.fillStyle = `rgba(${sec}, 0.9)`;
        ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(${sec}, 0.35)`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke();
        return true;
      },
    };
  }

  const MAKERS = { fingerprint, gitgraph, scoreboard, signal };

  document.querySelectorAll(".bg-viz").forEach((canvas) => {
    const make = MAKERS[canvas.dataset.viz];
    if (!make) return;
    const ctx = canvas.getContext("2d");
    const sec = hexToRgb(getComputedStyle(canvas).getPropertyValue("--sec") || "#e8a44a");
    let w = 0, h = 0, scene, t = 0, played = false;

    function size() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    size();
    scene = make(ctx, w, h, sec);
    scene.render(0);

    let running = false, visible = false;

    function play() {
      if (running) return;
      if (reduced.matches) { t = scene.loop ? 1.2 : 99; scene.render(t); played = true; return; }
      if (played && !scene.loop) return;
      played = true;
      running = true;
      let last = performance.now();
      const frame = (now) => {
        if (scene.loop && (!visible || document.hidden)) { running = false; return; }
        t += Math.min((now - last) / 1000, 0.05);
        last = now;
        if (scene.render(t)) requestAnimationFrame(frame);
        else running = false;
      };
      requestAnimationFrame(frame);
    }

    // 한 번 재생하는 그림: 30% 보이면 시작. 반복하는 그림(지문): 보일 때만 돈다
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
    }, { threshold: 0.3 }).observe(canvas);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) play(); });

    let rt;
    // 섹션 높이가 바뀌어도(프로젝트 카드가 나중에 그려지는 경우 등) 다시 맞춘다
    new ResizeObserver(() => {
      clearTimeout(rt);
      rt = setTimeout(() => { size(); scene.resize(w, h); scene.render(t); }, 150);
    }).observe(canvas);
  });
})();
