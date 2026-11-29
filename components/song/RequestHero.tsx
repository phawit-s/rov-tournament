"use client";

import type { CSSProperties, ReactNode } from "react";
import { useArtPalette } from "@/hooks/useSong";
import { safeImageSrc } from "@/lib/safe";
import type { SongRequest } from "@/lib/song/types";
import { thumbUrl } from "@/lib/song/youtube";
import Cover from "../ui/Cover";
import { EqBars, PlaybackBar } from "./Stage";

/**
 * ฉากเพลงบนหัวหน้าขอเพลง — เพลงที่กำลังเล่นบนไลฟ์ตอนนี้
 *
 * หน้าทั้งหน้า "ใส่สีของเพลง" ที่สตรีมเมอร์เปิดอยู่ เพลงเปลี่ยน ฉากเปลี่ยนตาม (docs/DESIGN.md ข้อ 1)
 * พื้นคือสีเข้มที่ดูดจากปก (palette.base ตรึงความสว่างไว้ 24–31% ให้ตัวหนังสือขาวอ่านออกเสมอ
 * — ค่าเดียวกับที่ widget บนจอไลฟ์ใช้) ทับด้วยปกเดียวกันเบลอจัดให้มีผิวของรูป
 *
 * data-theme="dark" เฉพาะกล่องนี้ — ตัวแปรสีทั้งหมดข้างในพลิกเป็นชุดมืด ink เป็นขาว
 * คอมโพเนนต์ข้างใน (ป้าย แถบเวลา โครงโหลด) จึงใช้ได้โดยไม่ต้องรู้ว่าอยู่บนพื้นเข้ม
 * muted ของชุดมืด (#A3A3AD) บนพื้นที่มีสีอ่อนกว่าดำ คอนทราสต์ไม่ถึง จึงตั้งเป็นขาวโปร่งแทน
 *
 * เบา: ปกเบลอคือรูป mq ใบเดียวกับที่ใช้ดูดสี (โหลดแล้วอยู่ในแคช) ไม่โหลดอะไรเพิ่ม
 * เบลอด้วย filter บนรูปนิ่งใบเดียว วาดครั้งเดียวต่อเพลง — ไม่ใช่ backdrop-filter ที่ต้องวาดใหม่ทุกเฟรม
 *
 * มือถือ: เต็มขอบจอ ติดใต้แถบบน (ดึงออกจากขอบของ main ด้วยระยะติดลบ) แผ่นฟอร์มเลื่อนขึ้นมาทับขอบล่าง
 * จอกว้าง: เป็นแผ่นมนในคอลัมน์ซ้าย
 */
export default function RequestHero({
  song,
  top,
  empty,
}: {
  song: SongRequest | null;
  /** ลิงก์กลับ + ชื่อช่อง */
  top: ReactNode;
  /** ไม่มีเพลง (หรือคิวยังโหลดไม่เสร็จ) */
  empty: ReactNode;
}) {
  const palette = useArtPalette(song?.videoId);
  const wash = song ? safeImageSrc(thumbUrl(song.videoId, "mq")) : null;

  const style: CSSProperties & Record<`--${string}`, string> = {
    backgroundColor: palette.base,
    transition: "background-color 600ms ease",
    "--c-muted": "rgb(255 255 255 / 0.74)",
  };

  return (
    <section
      data-theme="dark"
      aria-label="เพลงที่กำลังเล่น"
      className="relative isolate -mx-5 -mt-6 overflow-hidden px-5 pt-3 pb-14 text-ink sm:-mx-8 sm:-mt-10 sm:px-8 sm:pt-6 sm:pb-16 lg:m-0 lg:rounded-stage lg:p-7 lg:shadow-raise"
      style={style}
    >
      {wash && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={wash}
          src={wash}
          alt=""
          aria-hidden
          decoding="async"
          className="fade-in pointer-events-none absolute inset-0 -z-10 h-full w-full scale-125 object-cover opacity-50 blur-3xl"
        />
      )}
      {/* ไล่เข้มลงล่าง — ส่วนที่มีตัวหนังสือเยอะ (ชื่อเพลง แถบเวลา) อยู่บนพื้นที่เข้มสุด */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ background: `linear-gradient(to bottom, rgb(0 0 0 / 0.12), ${palette.soft} 92%)` }}
      />

      {top}

      {song ? (
        <div key={song.id} className="rise-in mt-6">
          <Cover
            videoId={song.videoId}
            size="lg"
            priority
            className="w-full shadow-[0_22px_44px_-18px_rgb(0_0_0/0.75)]"
          />
          <div className="mt-5 min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <EqBars />
              กำลังเล่น
            </p>
            <p className="mt-1.5 line-clamp-2 text-title font-bold lg:text-headline">{song.title}</p>
            {song.author && <p className="mt-1 truncate text-muted">{song.author}</p>}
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
        <div className="mt-6">{empty}</div>
      )}
    </section>
  );
}
