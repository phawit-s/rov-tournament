"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useHashParam } from "@/hooks/useClient";
import { useOpenQueue } from "@/hooks/useSong";
import { hasBackend } from "@/lib/backend/firebase";
import { findChannelByHandle, watchChannel } from "@/lib/channel/store";
import type { Channel } from "@/lib/channel/types";
import { safeImageSrc } from "@/lib/safe";
import { splitQueue } from "@/lib/song/store";
import { DEFAULT_SONG_CONFIG } from "@/lib/song/types";
import { IconArrowLeft } from "../ui/icons";
import { Badge, EmptyState, LiveBadge, Skeleton } from "../ui/kit";
import RequestHero from "./RequestHero";
import { QueueList, RequestForm } from "./SongRequestPanel";

/**
 * หน้าขอเพลงของช่อง — /song/#h=ชื่อช่อง (หรือ #ch=รหัสช่อง)
 *
 * เปิดจากมือถือเป็นหลัก (สแกน QR บนไลฟ์) ลำดับบนมือถือจึงเป็น
 * ช่องไหน → กำลังเล่นอะไร → ฟอร์มขอเพลง → คิว
 * จอกว้างแยกสองคอลัมน์: ซ้ายฉากเพลง (ช่อง + เพลงที่เล่นอยู่) ขวาแผ่นฟอร์ม + คิว
 */
export default function SongRequestView() {
  const idParam = useHashParam("ch");
  const handleParam = useHashParam("h");

  const [channel, setChannel] = useState<Channel | null>(null);
  const [lookupDone, setLookupDone] = useState(false);

  // หาช่องจาก id หรือ handle — setState อยู่ใน callback ทั้งหมด ไม่ใช่ในตัว effect
  useEffect(() => {
    if (idParam) {
      return watchChannel(idParam, (found) => {
        setChannel(found);
        setLookupDone(true);
      });
    }
    if (!handleParam) return;
    let alive = true;
    findChannelByHandle(handleParam)
      .then((found) => {
        if (!alive) return;
        setChannel(found);
        setLookupDone(true);
      })
      .catch(() => alive && setLookupDone(true));
    return () => {
      alive = false;
    };
  }, [idParam, handleParam]);

  if (!hasBackend) {
    return (
      <EmptyState
        title="เว็บนี้ยังไม่ได้เชื่อมฐานข้อมูล"
        description="ตั้งค่า Firebase แล้ว build ใหม่ ระบบขอเพลงถึงจะใช้ได้"
      />
    );
  }

  if (!idParam && !handleParam) {
    return (
      <EmptyState
        title="ลิงก์นี้ไม่ได้บอกว่าเป็นช่องไหน"
        description="เลือกช่องที่อยากขอเพลงจากหน้าแรก หรือสแกน QR บนไลฟ์อีกครั้ง"
        action={<BackLink label="ดูช่องที่เปิดรับเพลง" />}
      />
    );
  }

  if (!lookupDone) return <LoadingScreen />;

  if (!channel) {
    return (
      <EmptyState
        title="ไม่พบช่องนี้"
        description={`ไม่มีช่องชื่อ "${handleParam ?? idParam}" ลองเลือกจากรายชื่อช่องที่เปิดรับเพลงแทน`}
        action={<BackLink label="ดูช่องที่เปิดรับเพลง" />}
      />
    );
  }

  return <RequestScreen channel={channel} />;
}

function RequestScreen({ channel }: { channel: Channel }) {
  const config = { ...DEFAULT_SONG_CONFIG, ...channel.songs };
  const { queue, loaded } = useOpenQueue(config.enabled ? channel.id : null, "cheap");
  const { playing, queued } = splitQueue(queue);
  const avatar = channel.avatar ? safeImageSrc(channel.avatar) : null;
  const live = channel.live?.isLive ? channel.live.url : null;
  const name = channel.name || channel.handle;

  /* ชื่อช่องเล็กกว่าชื่อเพลง — บนฉากเพลง ของเด่นคือเพลงที่เล่นอยู่ ช่องเป็นแค่บอกว่าอยู่ที่ไหน */
  const header = (
    <div className="flex items-center gap-3.5">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt="" className="h-13 w-13 shrink-0 rounded-full bg-fill object-cover" />
      ) : (
        <span className="grid h-13 w-13 shrink-0 place-items-center rounded-full bg-fill text-xl font-bold text-muted">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        <h1 className="truncate text-xl leading-tight font-bold">{name}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {channel.handle && <span className="text-sm text-muted">@{channel.handle}</span>}
          {config.enabled ? <Badge tone="open">เปิดรับเพลง</Badge> : <Badge>ปิดรับเพลงอยู่</Badge>}
          {live && <LiveBadge url={live} label="ดูไลฟ์" />}
        </div>
      </div>
    </div>
  );

  if (!config.enabled) {
    return (
      <div className="max-w-[40rem] space-y-8">
        <BackLink />
        {header}
        <EmptyState
          title="ช่องนี้ยังไม่เปิดรับเพลง"
          description="สตรีมเมอร์จะเปิดรับตอนไลฟ์ ลองกลับมาใหม่ หรือดูช่องอื่นที่เปิดรับอยู่"
          action={<BackLink label="ดูช่องอื่น" />}
        />
      </div>
    );
  }

  /*
    สองชั้น: ฉากเพลง (มืด สีจากปก) กับแผ่นงาน (ขาว ฟอร์ม + คิว ในแผ่นเดียว)
    - ฉากเพลงคือของเดียวที่มีสี ทั้งหน้าใส่สีของเพลงที่เล่นบนไลฟ์ตอนนี้ ที่เหลือเงียบ
    - ฟอร์มกับคิวอยู่แผ่นเดียวกัน คั่นด้วยเส้น — รอบก่อนเป็นการ์ดขาวสามใบเรียงกัน (เวที ฟอร์ม คิว)
      ผู้ใช้บอกว่ายังไม่ทันสมัย การ์ดเงาเท่ากันวางเรียงคือหน้าตาเทมเพลต
    มือถือ: ฉากเต็มขอบจอใต้แถบบน แผ่นงานเลื่อนขึ้นทับขอบล่างของฉาก (-mt-8)
    จอกว้าง: ซ้ายฉาก (sticky เฉพาะจอที่สูงพอ — ดู tall ใน globals.css) ขวาแผ่นงาน ฟอร์มอยู่บนสุดเห็นทันที
    คอลัมน์ซ้ายแคบกว่า (5:6) ให้ฉากสั้นพอจะอยู่ในจอทั้งก้อน
    วิธีลัดคิวพับอยู่ในปุ่มข้างหัวข้อคิว (QueueList) — ห้ามกลับไปไว้ใต้ฟอร์มเป็นแผ่นใหญ่ ผู้ใช้บอกว่าเกะกะ
  */
  return (
    <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
      <div className="min-w-0 tall:sticky tall:top-24">
        <RequestHero
          song={playing}
          top={
            <div className="space-y-2">
              <BackLink />
              {header}
            </div>
          }
          empty={
            loaded ? (
              <div className="py-6">
                <p className="text-lg font-bold">ยังไม่มีเพลงที่กำลังเล่น</p>
                <p className="mt-1 text-muted">ขอเพลงแรกได้เลย สตรีมเมอร์จะเปิดตามคิว</p>
              </div>
            ) : (
              // คิวยังไม่มา ยังไม่รู้ว่ามีเพลงเล่นอยู่ไหม — อย่าเพิ่งบอกว่า "ไม่มีเพลง"
              <Skeleton className="aspect-video w-full rounded-art" />
            )
          }
        />
      </div>

      <div className="surface relative z-10 -mt-8 min-w-0 p-5 sm:p-7 lg:mt-0">
        <RequestForm channel={channel} config={config} queue={queue} queued={queued} />
        <hr className="-mx-5 my-7 border-line sm:-mx-7" />
        <QueueList channelId={channel.id} queued={queued} loading={!loaded} config={config} />
      </div>
    </div>
  );
}

function BackLink({ label = "ช่องอื่น" }: { label?: string }) {
  return (
    <Link
      href="/"
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted transition-colors hover:text-ink"
    >
      <IconArrowLeft className="h-4 w-4" />
      {label}
    </Link>
  );
}

/** โครงตอนหาช่อง — เป็นฉากเพลงเปล่าโทนกลาง หน้าจะได้ไม่กระพริบจากขาวเป็นมืดตอนช่องมา */
function LoadingScreen() {
  return (
    <div
      aria-busy="true"
      className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10"
    >
      <RequestHero
        song={null}
        top={
          <div className="flex items-center gap-3.5 pt-13">
            <Skeleton className="h-13 w-13 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
        }
        empty={<Skeleton className="aspect-video w-full rounded-art" />}
      />
    </div>
  );
}
