"use client";

import type { ReactNode } from "react";
import { useNow } from "@/hooks/useClient";
import { stageStyle, useArtPalette } from "@/hooks/useSong";
import { formatClock, isStalePlayback, playbackProgress } from "@/lib/song/progress";
import type { SongRequest } from "@/lib/song/types";
import Cover from "../ui/Cover";

/**
 * เวที — เพลงที่กำลังเล่น
 *
 * ของชิ้นเดียวในเว็บที่มีสี: พื้นย้อมจากปกเพลง (docs/DESIGN.md ข้อ 1)
 * ปกใหญ่ ชื่อเพลงหนา คนขอ และแถบเวลาที่เดินจริง
 * ไม่มีเพลง = พื้นเทาเรียบ พร้อมข้อความที่บอกว่าต้องทำอะไร (`empty`)
 */
export default function Stage({
  song,
  empty,
  layout = "stack",
  footer,
}: {
  song: SongRequest | null;
  empty?: ReactNode;
  /** stack = ปกอยู่บน (มือถือ/คอลัมน์แคบ) · side = ปกอยู่ซ้าย (จอกว้าง) */
  layout?: "stack" | "side";
  footer?: ReactNode;
}) {
  const palette = useArtPalette(song?.videoId);

  return (
    <section
      aria-label="เพลงที่กำลังเล่น"
      className="rounded-stage p-4 shadow-raise sm:p-5"
      style={stageStyle(palette, !!song)}
    >
      {song ? (
        <div
          key={song.id}
          className={`rise-in ${layout === "side" ? "flex flex-col gap-5 sm:flex-row sm:items-center" : ""}`}
        >
          <Cover
            videoId={song.videoId}
            size="lg"
            priority
            className={layout === "side" ? "w-full sm:w-64" : "w-full"}
          />
          <div className={`min-w-0 ${layout === "side" ? "flex-1" : "mt-4 px-1"}`}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <EqBars />
              กำลังเล่น
            </p>
            <p className="mt-1.5 line-clamp-2 text-title font-bold">{song.title}</p>
            {song.author && <p className="mt-0.5 truncate text-muted">{song.author}</p>}
            <p className="mt-2 truncate text-sm text-muted">
              {song.source === "filler" ? (
                "เพลงสำรองของช่อง"
              ) : (
                <>
                  ขอโดย <span className="font-medium text-ink">{song.byName}</span>
                </>
              )}
            </p>
            <PlaybackBar song={song} />
          </div>
        </div>
      ) : (
        <div className="px-1 py-6">{empty ?? <p className="text-muted">ยังไม่มีเพลงที่กำลังเล่น</p>}</div>
      )}
      {footer}
    </section>
  );
}

/**
 * แถบเวลาของเพลง — เส้นกับตัวเลขคิดจาก `now` ตัวเดียวกัน จึงตรงกันเสมอ (ดู .bar-fill ใน globals.css)
 *
 * เคยให้เส้นวิ่งเองด้วย keyframes แล้วเครื่องที่ตั้งลดการเคลื่อนไหวเห็นเส้นค้างขณะตัวเลขเดิน
 * key ผูกกับเพลง เวลาเริ่ม และความยาว — เปลี่ยนเพลงแล้วเส้นเริ่มใหม่ที่ตำแหน่งจริง ไม่ไหลถอยหลังจากปลายเส้น
 */
export function PlaybackBar({ song }: { song: SongRequest }) {
  const now = useNow(1000);
  const p = playbackProgress(song, now);
  if (!p) return null;
  if (isStalePlayback(song, now)) return null;

  return (
    <div className="mt-4">
      <span className="relative block h-1 overflow-hidden rounded-full bg-ink/12">
        <span
          key={`${song.id}:${song.playedAt}:${song.duration}`}
          className="bar-fill absolute inset-0 rounded-full bg-ink"
          style={{ transform: `scaleX(${p.ratio.toFixed(4)})` }}
        />
      </span>
      <div className="num mt-1.5 flex justify-between text-xs text-muted">
        <span>{formatClock(p.elapsed)}</span>
        <span>-{formatClock(p.duration - p.elapsed)}</span>
      </div>
    </div>
  );
}

/** แถบเสียงเต้นสามแท่ง — บอกว่า "กำลังเล่นอยู่จริง" */
export function EqBars({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex h-3.5 items-end gap-[2px] ${className}`} aria-hidden>
      {[0, 0.25, 0.5].map((d) => (
        <span
          key={d}
          className="eq-bar h-full w-[3px] rounded-full bg-current"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  );
}
