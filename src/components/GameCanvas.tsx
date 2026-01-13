"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type StagePalette = {
  sky: string;
  haze: string;
  ground: string;
  glow: string;
};

type Stage = {
  id: string;
  name: string;
  mood: string;
  palette: StagePalette;
};

type ItemTemplate = {
  name: string;
  description: string;
  tags: string[];
};

type ItemEntry = {
  id: number;
  name: string;
  description: string;
  stage: string;
  acquiredAt: number;
};

const STAGES: Stage[] = [
  {
    id: "mist",
    name: "ミストの草原",
    mood: "淡い霧とやわらかな草の匂い",
    palette: {
      sky: "#dff4f2",
      haze: "#fff4e4",
      ground: "#8bb89f",
      glow: "#f5d5a1"
    }
  },
  {
    id: "forest",
    name: "灯る森の小径",
    mood: "苔と木漏れ日が揺れる",
    palette: {
      sky: "#dbe6f5",
      haze: "#f8efe2",
      ground: "#7f9a74",
      glow: "#e1b37d"
    }
  },
  {
    id: "ruins",
    name: "砂眠る遺跡",
    mood: "乾いた空気と静かな石畳",
    palette: {
      sky: "#f2e2c8",
      haze: "#f7efe3",
      ground: "#c7a27e",
      glow: "#efc08b"
    }
  },
  {
    id: "coast",
    name: "潮の休息地",
    mood: "水面の反射がきらめく",
    palette: {
      sky: "#cfe7f2",
      haze: "#e9f3f1",
      ground: "#7fb1b6",
      glow: "#f3d5a7"
    }
  }
];

const ITEM_POOL: ItemTemplate[] = [
  {
    name: "癒しのハーブ",
    description: "ほんのり温かい香りがして、緊張をほどく。",
    tags: ["mist", "forest"]
  },
  {
    name: "砂の護符",
    description: "旅人の呼吸を整える淡い護符。",
    tags: ["ruins"]
  },
  {
    name: "星霜の羽根",
    description: "夜露を帯びた羽根。遠くの空を思い出させる。",
    tags: ["mist", "coast"]
  },
  {
    name: "木漏れの欠片",
    description: "森の音色が閉じ込められた小さな結晶。",
    tags: ["forest"]
  },
  {
    name: "潮彩の小瓶",
    description: "潮風の匂いが残るガラス瓶。",
    tags: ["coast"]
  },
  {
    name: "石畳の記憶",
    description: "歩幅を一定に保つ静かなリズムが宿る。",
    tags: ["ruins", "forest"]
  },
  {
    name: "薄明の灯",
    description: "暗い場所でも心を落ち着かせる柔らかな灯り。",
    tags: ["mist", "ruins"]
  },
  {
    name: "蒼い波紋",
    description: "揺れる水面が旅の疲れを洗い流す。",
    tags: ["coast"]
  },
  {
    name: "森の砂時計",
    description: "ゆっくり時間を進める不思議な砂時計。",
    tags: ["forest", "ruins"]
  }
];

const STAGE_DURATION = 20000;
const TRANSITION_DURATION = 5000;
const ITEM_INTERVAL = 10000;
const BGM_INTERVAL = 6000;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const hexToRgb = (hex: string) => {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
};

const mixColor = (a: string, b: string, t: number) => {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(lerp(ca.r, cb.r, t));
  const g = Math.round(lerp(ca.g, cb.g, t));
  const bVal = Math.round(lerp(ca.b, cb.b, t));
  return `rgb(${r}, ${g}, ${bVal})`;
};

type AudioEngine = {
  ctx: AudioContext;
  master: GainNode;
};

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const lastFrameRef = useRef(0);
  const bgmEnabledRef = useRef(true);
  const sfxEnabledRef = useRef(true);

  const stateRef = useRef({
    stageIndex: 0,
    fromStage: 0,
    toStage: 0,
    transitionStart: 0,
    lastStageAt: 0,
    lastItemAt: 0,
    lastBgmAt: 0,
    travelPhase: 0,
    chapter: 1,
    lastTimerUpdate: 0
  });

  const [gameStarted, setGameStarted] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [hud, setHud] = useState({
    stage: STAGES[0].name,
    mood: STAGES[0].mood,
    chapter: 1,
    items: 0,
    nextStageIn: Math.ceil(STAGE_DURATION / 1000),
    nextItemIn: Math.ceil(ITEM_INTERVAL / 1000)
  });
  const [items, setItems] = useState<ItemEntry[]>([]);
  const [toast, setToast] = useState<ItemEntry | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [isLoadingItems, setIsLoadingItems] = useState(true);

  const availableItems = useMemo(() => ITEM_POOL, []);

  const ensureAudio = () => {
    if (!audioRef.current) {
      const AudioContextClass =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("AudioContext is not supported");
      }
      const ctx = new AudioContextClass();
      const master = ctx.createGain();
      master.gain.value = 0.12;
      master.connect(ctx.destination);
      audioRef.current = { ctx, master };
    }
    return audioRef.current;
  };

  const playTone = useCallback(
    (frequency: number, duration: number, type: OscillatorType, volume: number) => {
      const engine = ensureAudio();
      const now = engine.ctx.currentTime;
      const osc = engine.ctx.createOscillator();
      const gain = engine.ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(engine.master);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    },
    []
  );

  const playChord = useCallback(() => {
    if (!bgmEnabledRef.current) {
      return;
    }
    const base = 196 + Math.random() * 40;
    playTone(base, 2.8, "sine", 0.08);
    playTone(base * 1.25, 2.4, "triangle", 0.06);
    playTone(base * 1.5, 2.2, "sine", 0.05);
  }, [playTone]);

  const playItemSfx = useCallback(() => {
    if (!sfxEnabledRef.current) {
      return;
    }
    playTone(523.25, 0.5, "triangle", 0.12);
    playTone(659.25, 0.3, "sine", 0.08);
  }, [playTone]);

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch("/api/items");
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as { items?: ItemEntry[] };
      if (data.items) {
        setItems((prev) => (prev.length > 0 ? prev : data.items));
        setHud((prev) => ({ ...prev, items: prev.items || data.items.length }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingItems(false);
    }
  }, []);

  const persistItem = useCallback(async (entry: Omit<ItemEntry, "id">) => {
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry)
      });
      if (!res.ok) {
        return null;
      }
      const data = (await res.json()) as { item?: ItemEntry };
      return data.item ?? null;
    } catch (error) {
      console.error(error);
      return null;
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    bgmEnabledRef.current = bgmEnabled;
  }, [bgmEnabled]);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    if (!gameStarted) {
      return;
    }

    const canvas = canvasRef.current;
    const wrapper = canvasWrapRef.current;
    if (!canvas || !wrapper) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const resizeCanvas = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(wrapper);

    const drawScene = (time: number) => {
      const width = wrapper.clientWidth;
      const height = wrapper.clientHeight;
      const state = stateRef.current;
      const transitionProgress = state.transitionStart
        ? Math.min((time - state.transitionStart) / TRANSITION_DURATION, 1)
        : 1;

      const fromStage = STAGES[state.fromStage];
      const toStage = STAGES[state.toStage];

      const palette: StagePalette = {
        sky: mixColor(fromStage.palette.sky, toStage.palette.sky, transitionProgress),
        haze: mixColor(fromStage.palette.haze, toStage.palette.haze, transitionProgress),
        ground: mixColor(fromStage.palette.ground, toStage.palette.ground, transitionProgress),
        glow: mixColor(fromStage.palette.glow, toStage.palette.glow, transitionProgress)
      };

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = palette.sky;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.6,
        height * 0.2,
        width * 0.1,
        width * 0.6,
        height * 0.2,
        width * 0.8
      );
      glow.addColorStop(0, palette.glow);
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.globalAlpha = 0.8;
      ctx.fillStyle = palette.haze;
      for (let i = 0; i < 4; i += 1) {
        const offset = (time / 1000 + i * 2) % 6;
        ctx.beginPath();
        ctx.ellipse(
          width * (0.2 + i * 0.2),
          height * (0.2 + 0.05 * Math.sin(offset)),
          width * 0.18,
          height * 0.07,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = palette.ground;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.6);
      for (let x = 0; x <= width; x += width / 5) {
        const y = height * 0.6 + Math.sin((x / width) * Math.PI * 2 + time / 1600) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      const pathY = height * 0.72 + Math.sin(time / 1200) * 4;
      ctx.moveTo(width * 0.12, pathY);
      ctx.quadraticCurveTo(width * 0.5, pathY + 18, width * 0.88, pathY - 8);
      ctx.stroke();

      const travelX = width * 0.16 + state.travelPhase * width * 0.64;
      const travelY = pathY - 12 + Math.sin(state.travelPhase * Math.PI * 2) * 4;
      ctx.fillStyle = "rgba(27, 26, 23, 0.8)";
      ctx.beginPath();
      ctx.arc(travelX, travelY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(travelX, travelY - 10, 4, 0, Math.PI * 2);
      ctx.stroke();
    };

    const tick = (time: number) => {
      const state = stateRef.current;
      if (!state.lastStageAt) {
        state.lastStageAt = time;
        state.lastItemAt = time;
        state.lastBgmAt = time;
        state.fromStage = state.stageIndex;
        state.toStage = state.stageIndex;
      }

      if (!lastFrameRef.current) {
        lastFrameRef.current = time;
      }
      const delta = (time - lastFrameRef.current) / 1000;
      lastFrameRef.current = time;

      state.travelPhase = (state.travelPhase + delta * 0.08) % 1;

      if (time - state.lastStageAt > STAGE_DURATION) {
        state.lastStageAt = time;
        state.fromStage = state.stageIndex;
        state.toStage = (state.stageIndex + 1) % STAGES.length;
        state.stageIndex = state.toStage;
        state.transitionStart = time;
        state.chapter += 1;
        const stage = STAGES[state.stageIndex];
        setHud((prev) => ({
          ...prev,
          stage: stage.name,
          mood: stage.mood,
          chapter: state.chapter
        }));
      }

      if (time - state.lastItemAt > ITEM_INTERVAL) {
        state.lastItemAt = time;
        const stage = STAGES[state.stageIndex];
        const candidates = availableItems.filter((item) => item.tags.includes(stage.id));
        const pool = candidates.length > 0 ? candidates : availableItems;
        const nextItem = pool[Math.floor(Math.random() * pool.length)];
        const entry = {
          name: nextItem.name,
          description: nextItem.description,
          stage: stage.name,
          acquiredAt: Date.now()
        };

        persistItem(entry).then((stored) => {
          const item =
            stored ??
            ({
              id: Date.now(),
              ...entry
            } satisfies ItemEntry);
          setItems((prev) => [item, ...prev]);
          setHud((prev) => ({ ...prev, items: prev.items + 1 }));
          setToast(item);
          playItemSfx();
          setTimeout(() => setToast((current) => (current?.id === item.id ? null : current)), 4000);
        });
      }

      if (time - state.lastBgmAt > BGM_INTERVAL) {
        state.lastBgmAt = time;
        playChord();
      }

      if (time - state.lastTimerUpdate > 500) {
        state.lastTimerUpdate = time;
        const nextStageIn = Math.max(0, Math.ceil((state.lastStageAt + STAGE_DURATION - time) / 1000));
        const nextItemIn = Math.max(0, Math.ceil((state.lastItemAt + ITEM_INTERVAL - time) / 1000));
        setHud((prev) => ({ ...prev, nextStageIn, nextItemIn }));
      }

      drawScene(time);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      observer.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [availableItems, gameStarted, persistItem, playChord, playItemSfx]);

  const handleStart = () => {
    setGameStarted(true);
    const engine = ensureAudio();
    if (engine.ctx.state === "suspended") {
      engine.ctx.resume();
    }
    playChord();
  };

  const toggleBgm = () => {
    setBgmEnabled((prev) => !prev);
    const engine = ensureAudio();
    if (engine.ctx.state === "suspended") {
      engine.ctx.resume();
    }
  };

  const toggleSfx = () => {
    setSfxEnabled((prev) => !prev);
    const engine = ensureAudio();
    if (engine.ctx.state === "suspended") {
      engine.ctx.resume();
    }
  };

  return (
    <div className="glass-panel p-6">
      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-ink/60">Adventure Window</p>
              <h2 className="font-display text-2xl">{hud.stage}</h2>
              <p className="text-sm text-ink/70">{hud.mood}</p>
            </div>
            <div className="rounded-full border border-white/70 bg-white/70 px-4 py-2 text-xs text-ink/70 shadow-insetGlow">
              Chapter {hud.chapter.toString().padStart(2, "0")}
            </div>
          </div>

          <div className="window-frame p-4">
            <div className="relative">
              <div className="mb-3 flex items-center gap-2 px-1">
                <span className="h-2.5 w-2.5 rounded-full bg-ember/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-moss/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-clay/80" />
                <span className="ml-2 text-[10px] uppercase tracking-[0.3em] text-ink/50">
                  tiny browser
                </span>
              </div>
              <div
                ref={canvasWrapRef}
                className="relative mx-auto aspect-[16/10] w-full max-w-[520px] overflow-hidden rounded-[20px] border border-white/60"
              >
                <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
                {!gameStarted && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-white/70 text-center">
                    <p className="text-sm text-ink/70">タップして旅を開始</p>
                    <button
                      type="button"
                      onClick={handleStart}
                      className="rounded-full bg-ember px-5 py-2 text-sm font-semibold text-white shadow-glow transition hover:translate-y-[-2px]"
                    >
                      旅を開始
                    </button>
                  </div>
                )}
                {toast && (
                  <div className="absolute left-4 top-4 rounded-2xl border border-white/70 bg-white/80 px-4 py-3 text-xs text-ink shadow-glow">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-ink/60">New Item</p>
                    <p className="font-display text-base">{toast.name}</p>
                    <p className="mt-1 text-ink/70">{toast.description}</p>
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-3 text-sm text-ink/70 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/60 bg-white/70 px-3 py-2 shadow-insetGlow">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ink/60">Next Stage</p>
                  <p className="font-display text-lg">{hud.nextStageIn}s</p>
                </div>
                <div className="rounded-2xl border border-white/60 bg-white/70 px-3 py-2 shadow-insetGlow">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ink/60">Next Item</p>
                  <p className="font-display text-lg">{hud.nextItemIn}s</p>
                </div>
                <div className="rounded-2xl border border-white/60 bg-white/70 px-3 py-2 shadow-insetGlow">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-ink/60">Collected</p>
                  <p className="font-display text-lg">{hud.items}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-4 xl:w-[360px]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl">旅の記録</h3>
            <button
              type="button"
              onClick={() => setLogOpen((prev) => !prev)}
              className="rounded-full border border-ember/40 bg-white/70 px-3 py-1 text-xs text-ink/70 transition hover:bg-white"
            >
              {logOpen ? "閉じる" : "開く"}
            </button>
          </div>

          <div className="rounded-3xl border border-white/70 bg-white/80 p-4 shadow-insetGlow">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-[0.3em] text-ink/60">Journal</p>
              <p className="text-xs text-ink/60">{isLoadingItems ? "読み込み中" : `${items.length} 件`}</p>
            </div>

            <div className="mt-3 max-h-[360px] space-y-3 overflow-auto pr-1">
              {items.length === 0 && !isLoadingItems && (
                <p className="text-sm text-ink/60">まだ記録がありません。</p>
              )}
              {items.map((item) => (
                <div
                  key={`${item.id}-${item.acquiredAt}`}
                  className="rounded-2xl border border-white/80 bg-white/70 px-3 py-3 text-sm text-ink/70"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-base text-ink">{item.name}</p>
                    <span className="text-xs text-ink/50">{formatTime(item.acquiredAt)}</span>
                  </div>
                  <p className="text-xs text-ink/50">{item.stage}</p>
                  {logOpen ? (
                    <p className="mt-2 text-sm text-ink/70">{item.description}</p>
                  ) : (
                    <p className="mt-2 text-xs text-ink/50">説明はあとで読む</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/70 bg-white/80 p-4 text-sm text-ink/70 shadow-insetGlow">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/60">Sound</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleBgm}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  bgmEnabled ? "bg-ember text-white" : "bg-white/70 text-ink/60"
                }`}
              >
                BGM {bgmEnabled ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  sfxEnabled ? "bg-ember text-white" : "bg-white/70 text-ink/60"
                }`}
              >
                効果音 {sfxEnabled ? "ON" : "OFF"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
