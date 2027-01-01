import { useEffect, useState } from "react";

const STEP_MS = 1000;
export const SPEEDS = [0.5, 1, 2, 4];

/** Posisi pada log yang sudah jadi; tidak mengirim permintaan dan tidak menyentuh rakitan. */
export function useReplay(length: number) {
  const last = length - 1;
  // null: kondisi akhir, yaitu yang pertama kali ditampilkan.
  const [position, setPosition] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const index = position ?? last;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setPosition(index + 1);
      if (index + 1 >= last) setPlaying(false);
    }, STEP_MS / speed);
    return () => clearTimeout(timer);
  }, [playing, index, last, speed]);

  return {
    index,
    last,
    playing,
    speed,
    setSpeed,
    play: () => {
      if (index >= last) setPosition(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    /** Berpindah manual selalu menjeda. */
    seek: (target: number) => {
      setPlaying(false);
      setPosition(Math.min(Math.max(target, 0), last));
    },
  };
}
export type ReplayControl = ReturnType<typeof useReplay>;
