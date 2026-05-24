const BGM_URL = "/bg-music.mp3";

export type GameAudio = {
  unlock: () => void;
  playJump: () => void;
  playGameOver: () => void;
};

export function createGameAudio(): GameAudio {
  let ctx: AudioContext | null = null;
  let bgm: HTMLAudioElement | null = null;
  let musicPlaying = false;

  const getContext = (): AudioContext | null => {
    try {
      if (!ctx) {
        const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        ctx = new Ctx();
      }
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const playSweep = (
    fromHz: number,
    toHz: number,
    durationSec: number,
    type: OscillatorType,
    volume: number
  ) => {
    const ac = getContext();
    if (!ac) return;

    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(toHz, 1), t + durationSec);

      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + durationSec + 0.05);
    } catch {
      // Audio blocked or unsupported — ignore
    }
  };

  const startMusic = () => {
    try {
      if (!bgm) {
        bgm = new Audio(BGM_URL);
        bgm.loop = true;
        bgm.volume = 0.32;
        bgm.preload = "auto";
      }
      if (musicPlaying) return;
      const playPromise = bgm.play();
      if (playPromise) {
        void playPromise
          .then(() => {
            musicPlaying = true;
          })
          .catch(() => {
            musicPlaying = false;
          });
      }
    } catch {
      musicPlaying = false;
    }
  };

  const unlock = () => {
    getContext();
    startMusic();
  };

  const playJump = () => {
    getContext();
    playSweep(220, 680, 0.11, "square", 0.07);
    playSweep(330, 920, 0.08, "triangle", 0.04);
  };

  const playGameOver = () => {
    getContext();
    playSweep(180, 48, 0.5, "sawtooth", 0.1);
    playSweep(90, 32, 0.55, "triangle", 0.08);
  };

  return { unlock, playJump, playGameOver };
}
