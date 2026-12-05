/**
 * ตัด undefined ทิ้งทุกชั้นก่อนเขียนขึ้น Firestore
 *
 * Firestore ปฏิเสธทั้งก้อนถ้ามี undefined แม้แต่ฟิลด์เดียว ("Unsupported field value:
 * undefined") — ช่องที่เพิ่งเปิดยังไม่เคยตั้ง songs.paidSkip / giftSkip พอกดบันทึก
 * ตัวรวมค่าสดจากคลาวด์ (withLiveFields) ก็ได้ undefined มาแล้วบันทึกไม่ผ่านเลย
 *
 * ตัดทิ้ง ไม่ใช่แปลงเป็น null — เขียนแบบ merge แล้ว "ไม่ส่งฟิลด์" = คงค่าบนเซิร์ฟเวอร์ไว้
 * ซึ่งตรงกับที่ค่าสดพวกนี้ต้องการ (ถูกแก้จากหน้าอื่น หน้านี้ไม่ควรไปทับ)
 *
 * แตะเฉพาะอ็อบเจกต์ธรรมดากับอาร์เรย์ ของพิเศษอย่าง serverTimestamp() ส่งต่อตามเดิม
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((v) => v !== undefined).map((v) => stripUndefined(v)) as T;
  }
  if (value && typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return value;
}
