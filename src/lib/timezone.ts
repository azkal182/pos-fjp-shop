/**
 * Timezone utilities untuk WIB (UTC+7).
 * Semua date boundary (startOfDay, endOfDay, week, month) dan format tampilan
 * harus dihitung dalam WIB agar laporan, filter, dan kode transaksi sesuai kalender Indonesia
 * terlepas dari timezone OS server ataupun browser.
 */

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000 // UTC+7
const DAY_MS = 24 * 60 * 60 * 1000

const MONTHS_SHORT_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const

const MONTHS_LONG_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const

export type WIBFormatStyle =
  | "dd MMM yyyy"
  | "dd MMM yyyy HH:mm"
  | "dd MMMM yyyy HH:mm"
  | "dd/MM/yyyy HH:mm"
  | "dd/MM"
  | "HH:mm"
  | "MMM yyyy"

/**
 * Geser timestamp sebesar +7 jam sehingga getter UTC (getUTCFullYear, getUTCDate, dst.)
 * merepresentasikan komponen kalender & jam dalam WIB.
 */
export function toWIBShiftedDate(date: Date): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS)
}

/**
 * Konversi Date ke "hari WIB" — kembalikan Date yang merepresentasikan
 * awal hari (00:00:00.000) dalam WIB, disimpan sebagai UTC.
 *
 * Contoh: 2026-05-23 01:00 UTC → 2026-05-23 00:00 WIB → 2026-05-22 17:00 UTC
 */
export function startOfDayWIB(date: Date): Date {
  const wibDate = toWIBShiftedDate(date)
  wibDate.setUTCHours(0, 0, 0, 0)
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

/**
 * Akhir hari (23:59:59.999) dalam WIB, disimpan sebagai UTC.
 */
export function endOfDayWIB(date: Date): Date {
  const wibDate = toWIBShiftedDate(date)
  wibDate.setUTCHours(23, 59, 59, 999)
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

export function addDaysWIB(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS)
}

export function subDaysWIB(date: Date, days: number): Date {
  return addDaysWIB(date, -days)
}

/**
 * Awal minggu (00:00:00.000) dalam WIB. Default weekStartsOn = 1 (Senin).
 */
export function startOfWeekWIB(date: Date, weekStartsOn = 1): Date {
  const wibDate = toWIBShiftedDate(date)
  const day = wibDate.getUTCDay()
  const diff = (day - weekStartsOn + 7) % 7
  wibDate.setUTCDate(wibDate.getUTCDate() - diff)
  wibDate.setUTCHours(0, 0, 0, 0)
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

/**
 * Awal bulan (tanggal 1 pukul 00:00:00.000) dalam WIB.
 */
export function startOfMonthWIB(date: Date): Date {
  const wibDate = toWIBShiftedDate(date)
  wibDate.setUTCDate(1)
  wibDate.setUTCHours(0, 0, 0, 0)
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

/**
 * Akhir bulan (hari terakhir pukul 23:59:59.999) dalam WIB.
 */
export function endOfMonthWIB(date: Date): Date {
  const wibDate = toWIBShiftedDate(date)
  wibDate.setUTCMonth(wibDate.getUTCMonth() + 1, 0)
  wibDate.setUTCHours(23, 59, 59, 999)
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

/**
 * Kurangi sejumlah bulan dalam kalender WIB dengan clamping hari akhir bulan.
 */
export function subMonthsWIB(date: Date, months: number): Date {
  const wibDate = toWIBShiftedDate(date)
  const day = wibDate.getUTCDate()
  wibDate.setUTCDate(1)
  wibDate.setUTCMonth(wibDate.getUTCMonth() - months)
  const lastDay = new Date(
    Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth() + 1, 0)
  ).getUTCDate()
  wibDate.setUTCDate(Math.min(day, lastDay))
  return new Date(wibDate.getTime() - WIB_OFFSET_MS)
}

/**
 * Selisih hari kalender dalam WIB (laterDate - earlierDate).
 */
export function differenceInCalendarDaysWIB(
  laterDate: Date | string,
  earlierDate: Date | string
): number {
  const later = startOfDayWIB(typeof laterDate === "string" ? parseDateWIB(laterDate) : laterDate)
  const earlier = startOfDayWIB(typeof earlierDate === "string" ? parseDateWIB(earlierDate) : earlierDate)
  return Math.round((later.getTime() - earlier.getTime()) / DAY_MS)
}

/**
 * Format tanggal ke string YYYY-MM-DD dalam WIB.
 * Dipakai untuk grouping laporan per hari dan parameter query filter.
 */
export function formatDateWIB(date: Date = new Date()): string {
  return toWIBShiftedDate(date).toISOString().slice(0, 10)
}

/**
 * Format tanggal ringkas YYYYMMDD dalam WIB (untuk kode transaksi / nama file).
 */
export function formatDateCompactWIB(date: Date = new Date()): string {
  return formatDateWIB(date).replace(/-/g, "")
}

/**
 * Kembalikan "hari ini" dalam WIB sebagai Date (awal hari WIB dalam UTC).
 */
export function todayWIB(): Date {
  return startOfDayWIB(new Date())
}

/**
 * Parse string tanggal dari client (ISO string atau date string) ke Date.
 * String YYYY-MM-DD atau YYYY-MM dianggap sebagai waktu WIB (UTC+7).
 */
export function parseDateWIB(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T00:00:00+07:00`)
  }
  if (/^\d{4}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}-01T00:00:00+07:00`)
  }
  return new Date(dateStr)
}

/**
 * Ekstrak string YYYY-MM-DD dari Date pilihan DatePicker/Calendar di browser
 * tanpa tergeser oleh konversi UTC.
 */
export function toCalendarDateParam(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

/**
 * Format Date atau string tanggal ke teks Indonesia dalam WIB secara deterministik
 * (tidak terpengaruh timezone OS server maupun browser).
 */
export function formatWIB(value: Date | string, style: WIBFormatStyle = "dd MMM yyyy"): string {
  if (typeof value === "string" && /^\d{4}-\d{2}$/.test(value) && style === "dd MMM yyyy") {
    const parsedMonth = parseDateWIB(value)
    const shifted = toWIBShiftedDate(parsedMonth)
    return `${MONTHS_SHORT_ID[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()}`
  }

  const date = typeof value === "string" ? parseDateWIB(value) : value
  if (Number.isNaN(date.getTime())) {
    return typeof value === "string" ? value : ""
  }

  const wib = toWIBShiftedDate(date)
  const dd = String(wib.getUTCDate()).padStart(2, "0")
  const mm = String(wib.getUTCMonth() + 1).padStart(2, "0")
  const mIdx = wib.getUTCMonth()
  const yyyy = wib.getUTCFullYear()
  const hh = String(wib.getUTCHours()).padStart(2, "0")
  const min = String(wib.getUTCMinutes()).padStart(2, "0")

  switch (style) {
    case "dd/MM":
      return `${dd}/${mm}`
    case "HH:mm":
      return `${hh}:${min}`
    case "dd/MM/yyyy HH:mm":
      return `${dd}/${mm}/${yyyy} ${hh}:${min}`
    case "MMM yyyy":
      return `${MONTHS_SHORT_ID[mIdx]} ${yyyy}`
    case "dd MMM yyyy":
      return `${dd} ${MONTHS_SHORT_ID[mIdx]} ${yyyy}`
    case "dd MMM yyyy HH:mm":
      return `${dd} ${MONTHS_SHORT_ID[mIdx]} ${yyyy} ${hh}:${min}`
    case "dd MMMM yyyy HH:mm":
      return `${dd} ${MONTHS_LONG_ID[mIdx]} ${yyyy} ${hh}:${min}`
  }
}
