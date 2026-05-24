import { useEffect, useRef, useState, useCallback } from "react";
import { createGameAudio, type GameAudio } from "@/lib/game-audio";

type Obstacle = { x: number; type: "yurt" | "rock"; w: number; h: number };

const GROUND_Y_RATIO = 0.9;
const GRAVITY = 2200;
const JUMP_V = -860;
const HORSE_X_RATIO = 0.12;
const SPAWN_GAP_MIN = 2.0;
const SPAWN_GAP_RANDOM = 1.2;

function scaleSize(base: number, h: number) {
  return base * Math.max(0.75, Math.min(1.35, h / 720));
}

function horseDimensions(w: number, h: number) {
  const horseW = scaleSize(Math.min(w * 0.155, 195), h);
  const horseH = horseW * 0.68;
  return { horseW, horseH };
}

export default function SteppeRunner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const horseImgRef = useRef<HTMLImageElement>(null);
  const yurtImgRef = useRef<HTMLImageElement>(null);
  const horseSizeRef = useRef({ w: 100, h: 60 });
  const audioRef = useRef<GameAudio | null>(null);
  const stateRef = useRef({
    running: false,
    over: false,
    speed: 320,
    distance: 0,
    score: 0,
    best: 0,
    horseY: 0,
    horseV: 0,
    onGround: true,
    obstacles: [] as Obstacle[],
    spawnTimer: 0,
    bgX: 0,
    hillX: 0,
    last: 0,
    started: false,
  });
  const [scoreUI, setScoreUI] = useState(0);
  const [bestUI, setBestUI] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    audioRef.current = createGameAudio();
  }, []);

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (s.over) return;
    try {
      audioRef.current?.unlock();
    } catch {}
    if (!s.started) {
      s.started = true;
      s.running = true;
      setStarted(true);
    }
    if (s.onGround) {
      s.horseV = JUMP_V;
      s.onGround = false;
      try {
        audioRef.current?.playJump();
      } catch {}
    }
  }, []);

  const restart = useCallback(() => {
    try {
      audioRef.current?.unlock();
    } catch {}
    const s = stateRef.current;
    s.over = false;
    s.running = true;
    s.started = true;
    s.speed = 320;
    s.distance = 0;
    s.score = 0;
    s.obstacles = [];
    s.spawnTimer = 1.8;
    s.horseV = 0;
    s.horseY = 0;
    s.onGround = true;
    setGameOver(false);
    setScoreUI(0);
    setStarted(true);
  }, []);

  useEffect(() => {
    try {
      const b = Number(localStorage.getItem("steppe-best") || "0");
      stateRef.current.best = b;
      setBestUI(b);
    } catch {}
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (stateRef.current.over) restart();
        else jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump, restart]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;

    const css = getComputedStyle(document.documentElement);
    const c = (k: string) => css.getPropertyValue(k).trim();
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawHorse = (x: number, groundY: number, yOff: number, horseW: number, horseH: number) => {
      const img = horseImgRef.current;
      if (!img?.complete || img.naturalWidth === 0) return;
      ctx.drawImage(img, x, groundY - horseH + yOff, horseW, horseH);
    };

    const drawYurt = (x: number, groundY: number, w: number, h: number) => {
      const img = yurtImgRef.current;
      if (!img?.complete || img.naturalWidth === 0) return;
      ctx.drawImage(img, x, groundY - h, w, h);
    };

    const drawRock = (x: number, groundY: number, w: number, h: number) => {
      ctx.fillStyle = c("--silhouette") || "rgba(22, 14, 32, 0.88)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, groundY - h * 0.4, w / 2, h * 0.5, 0, Math.PI, 0);
      ctx.lineTo(x + w, groundY);
      ctx.lineTo(x, groundY);
      ctx.closePath();
      ctx.fill();
    };

    const drawBackground = (w: number, h: number, s: typeof stateRef.current) => {
      const groundY = h * GROUND_Y_RATIO;

      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, c("--sky-top") || "#3b2a5a");
      g.addColorStop(0.5, c("--sky-mid") || "#d97a3a");
      g.addColorStop(0.92, c("--sky-low") || "#f4c27a");
      g.addColorStop(1, c("--sky-low") || "#f4c27a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const sunX = w * 0.68;
      const sunY = h * 0.38;
      const sunR = Math.min(w, h) * 0.11;
      const sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.2);
      sg.addColorStop(0, "rgba(255,220,160,0.85)");
      sg.addColorStop(0.35, "rgba(255,180,120,0.45)");
      sg.addColorStop(1, "rgba(255,180,120,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c("--sun") || "#ffd98a";
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c("--hill-far") || "#5a3a6a";
      const farOff = (s.bgX * 0.12) % w;
      for (let i = -1; i < 3; i++) {
        const baseX = i * w - farOff;
        ctx.beginPath();
        ctx.moveTo(baseX, groundY);
        ctx.quadraticCurveTo(baseX + w * 0.22, groundY - h * 0.22, baseX + w * 0.5, groundY - h * 0.08);
        ctx.quadraticCurveTo(baseX + w * 0.78, groundY - h * 0.26, baseX + w, groundY);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = c("--hill-near") || "#3a2a4a";
      const nearOff = (s.hillX * 0.38) % w;
      for (let i = -1; i < 3; i++) {
        const baseX = i * w - nearOff;
        ctx.beginPath();
        ctx.moveTo(baseX, groundY);
        ctx.quadraticCurveTo(baseX + w * 0.28, groundY - h * 0.12, baseX + w * 0.55, groundY - h * 0.04);
        ctx.quadraticCurveTo(baseX + w * 0.82, groundY - h * 0.14, baseX + w, groundY);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = c("--ground") || "#2a1f3a";
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 0.5);
      ctx.lineTo(w, groundY + 0.5);
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      const speckOff = s.bgX % 48;
      for (let i = 0; i < w / 48 + 2; i++) {
        ctx.fillRect(i * 48 - speckOff, groundY + 10 + ((i * 11) % 12), 4, 2);
      }
    };

    const loop = (t: number) => {
      const s = stateRef.current;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const dt = s.last ? Math.min(0.033, (t - s.last) / 1000) : 0;
      s.last = t;

      const groundY = h * GROUND_Y_RATIO;
      const { horseW, horseH } = horseDimensions(w, h);
      horseSizeRef.current = { w: horseW, h: horseH };

      if (s.running && !s.over) {
        s.speed += dt * 6;
        s.distance += s.speed * dt;
        const newScore = Math.floor(s.distance / 10);
        if (newScore !== s.score) {
          s.score = newScore;
          setScoreUI(newScore);
        }
        s.bgX += s.speed * dt;
        s.hillX += s.speed * dt;

        s.horseV += GRAVITY * dt;
        s.horseY += s.horseV * dt;
        if (s.horseY >= 0) {
          s.horseY = 0;
          s.horseV = 0;
          s.onGround = true;
        }

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const last = s.obstacles[s.obstacles.length - 1];
          const minGapPx = scaleSize(300, h);
          const gapOk = !last || w + 40 - last.x >= minGapPx;

          if (gapOk) {
            const type: "yurt" | "rock" = Math.random() < 0.55 ? "yurt" : "rock";
            const size =
              type === "yurt"
                ? { w: scaleSize(84, h), h: scaleSize(66, h) }
                : { w: scaleSize(50, h), h: scaleSize(34, h) };
            s.obstacles.push({ x: w + 40, type, ...size });
          }
          const base = Math.max(SPAWN_GAP_MIN, 2.5 - s.speed / 550);
          s.spawnTimer = base + Math.random() * SPAWN_GAP_RANDOM;
        }

        for (const o of s.obstacles) o.x -= s.speed * dt;
        s.obstacles = s.obstacles.filter((o) => o.x + o.w > -10);

        const horseX = w * HORSE_X_RATIO;
        const padX = horseW * 0.18;
        const padY = horseH * 0.16;
        const hx = horseX + padX;
        const hy = groundY - horseH + s.horseY + padY;
        const hw = horseW - padX * 2;
        const hh = horseH - padY * 2;

        for (const o of s.obstacles) {
          const inset = o.w * 0.16;
          const ox = o.x + inset;
          const oy = groundY - o.h + inset * 0.6;
          const ow = o.w - inset * 2;
          const oh = o.h - inset * 1.8;
          if (hx < ox + ow && hx + hw > ox && hy < oy + oh && hy + hh > oy) {
            s.over = true;
            s.running = false;
            if (s.score > s.best) {
              s.best = s.score;
              setBestUI(s.score);
              try {
                localStorage.setItem("steppe-best", String(s.score));
              } catch {}
            }
            setGameOver(true);
            try {
              audioRef.current?.playGameOver();
            } catch {}
            break;
          }
        }
      }

      drawBackground(w, h, s);
      for (const o of s.obstacles) {
        if (o.type === "yurt") drawYurt(o.x, groundY, o.w, o.h);
        else drawRock(o.x, groundY, o.w, o.h);
      }
      drawHorse(w * HORSE_X_RATIO, groundY, s.horseY, horseW, horseH);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      <img
        ref={horseImgRef}
        src="/horse.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute opacity-0"
        style={{ left: -9999, width: "auto", height: "auto" }}
      />
      <img
        ref={yurtImgRef}
        src="/yurt.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute opacity-0"
        style={{ left: -9999, width: "auto", height: "auto" }}
      />
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          e.preventDefault();
          if (stateRef.current.over) restart();
          else jump();
        }}
        className="block w-full h-full touch-none select-none cursor-pointer"
        aria-label="Steppe Runner game canvas"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-[clamp(1rem,3vw,2rem)] font-display">
        <div className="drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
          <div className="text-[clamp(0.65rem,1.5vw,0.8rem)] uppercase tracking-[0.28em] text-white/75">
            Steppe Runner
          </div>
        </div>
        <div className="text-right drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
          <div className="text-[clamp(0.55rem,1.2vw,0.7rem)] uppercase tracking-[0.22em] text-white/70">
            Score
          </div>
          <div className="text-[clamp(1.75rem,5vw,2.75rem)] tabular-nums text-white leading-none font-semibold">
            {scoreUI.toString().padStart(5, "0")}
          </div>
          <div className="text-[clamp(0.55rem,1.2vw,0.7rem)] uppercase tracking-[0.2em] text-white/60 mt-1">
            Best {bestUI.toString().padStart(5, "0")}
          </div>
        </div>
      </div>

      {!started && !gameOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-6">
          <div className="text-center animate-fade-in drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
            <div className="font-display text-[clamp(2rem,6vw,3.5rem)] text-white font-semibold mb-2 tracking-tight">
              Ride the steppe
            </div>
            <div className="text-[clamp(0.9rem,2.5vw,1.125rem)] text-white/75 tracking-wide">
              Press space or tap to jump
            </div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="absolute inset-0 flex items-center justify-center px-[clamp(1rem,4vw,2rem)] bg-black/25 backdrop-blur-[2px]">
          <div className="text-center animate-scale-in max-w-md w-full drop-shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
            <div className="font-display text-[clamp(2.25rem,7vw,4rem)] text-white font-semibold mb-2">
              Game Over
            </div>
            <div className="text-[clamp(0.8rem,2vw,1rem)] text-white/70 mb-1 uppercase tracking-widest">
              Score
            </div>
            <div className="font-display text-[clamp(2rem,6vw,3.25rem)] text-[var(--sun)] tabular-nums mb-8 font-semibold">
              {scoreUI.toString().padStart(5, "0")}
            </div>
            <button
              type="button"
              onClick={restart}
              className="pointer-events-auto inline-flex items-center justify-center rounded-full bg-white/95 text-[oklch(0.22_0.04_285)] px-[clamp(1.75rem,5vw,2.5rem)] py-[clamp(0.75rem,2vw,1rem)] text-[clamp(0.875rem,2vw,1rem)] font-medium tracking-wide shadow-xl hover:bg-white transition-all hover:scale-[1.03] active:scale-[0.98]"
            >
              Restart
            </button>
            <div className="text-[clamp(0.7rem,1.8vw,0.85rem)] text-white/55 mt-4 tracking-wide">
              or press space
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
