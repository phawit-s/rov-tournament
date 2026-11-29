import type { NextConfig } from "next";

/**
 * GitHub Pages เสิร์ฟที่ https://<user>.github.io/<repo>/ ดังนั้นต้องมี basePath
 * ค่านี้ถูกเซ็ตอัตโนมัติโดย .github/workflows/deploy.yml จากชื่อ repo
 * ตอน dev จะเป็นค่าว่าง -> รันที่ http://localhost:3000/ ตามปกติ
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  experimental: {
    /*
      ปิดแคชถาวรของ Turbopack ตอน dev (.next/dev/cache/turbopack) — Next 16.1+ เปิดไว้เป็นค่าเริ่มต้น

      28 พ.ย. 2569 `next dev` ทำเครื่อง 32 GB แรมหมดจนต้องรีสตาร์ท: แคชนี้สะสมมาตั้งแต่ ส.ค.
      จนโตเป็น 2 GB แล้วเสีย พอเปิด dev มันปล่อยตัวทำ PostCSS (node .next/dev/build/*.js)
      ออกมาไม่หยุด 82 ตัวใน 30 วินาที รวม 872 ตัว ตัวละราว 1.4 GB
      ลองเทียบกันแล้ว: แคชเดิม = พัง · .next ว่าง = ปกติ (4 process แรมรวมราว 1.2 GB)
      แอปนี้เล็ก compile หน้าแรกจากศูนย์ใช้ ~3.5 วิ แคชถาวรไม่คุ้มกับความเสี่ยง

      อัปเกรดเป็น 16.4 แล้ว (29 พ.ย.) ก็ยังปิดไว้ — 16.3 เพิ่มการคืนแรม (turbopackMemoryEviction)
      กับเก็บกวาดแคช (turbopackGc) ซึ่งทำงานเฉพาะตอนเปิดแคชนี้ แต่ไม่ได้กันแคชเสีย
    */
    turbopackFileSystemCacheForDev: false,
    /* 16.3+ เปิดแคชถาวรให้ next build ด้วยเป็นค่าเริ่มต้น (.next/cache) — ปิดด้วยเหตุผลเดียวกัน
       CI (deploy.yml) ไม่ได้เก็บ .next/cache ข้ามรอบอยู่แล้ว ผลจึงต่างกันแค่ตอน build ในเครื่อง */
    turbopackFileSystemCacheForBuild: false,
  },
};

export default nextConfig;
