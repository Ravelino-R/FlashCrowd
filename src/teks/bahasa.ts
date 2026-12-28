import { en } from './en'
import { type Teks, id } from './id'

export type Bahasa = 'id' | 'en'
export type { Teks }
export const teks: Record<Bahasa, Teks> = { id, en }

const dikenal = (b: string | null): b is Bahasa => b === 'id' || b === 'en'

/** Urutan: alamat (?lang=en), pilihan terakhir, lalu bahasa browser. */
export function pilihBahasa(search: string, tersimpan: string | null, browser: string): Bahasa {
  const diminta = new URLSearchParams(search).get('lang')
  if (dikenal(diminta)) return diminta
  if (dikenal(tersimpan)) return tersimpan
  return /^id\b/i.test(browser) ? 'id' : 'en'
}

/** Mengisi `{kunci}` di dalam teks. */
export const isi = (pola: string, nilai: Record<string, string | number>): string =>
  pola.replace(/\{(\w+)\}/g, (semua, k: string) => String(nilai[k] ?? semua))

const KUNCI = 'flashcrowd:bahasa'

export function bahasaAwal(): Bahasa {
  let tersimpan: string | null = null
  try {
    tersimpan = localStorage.getItem(KUNCI)
  } catch {
    // Penyimpanan ditolak: pakai bahasa browser.
  }
  return pilihBahasa(location.search, tersimpan, navigator.language)
}

export function simpanBahasa(b: Bahasa): void {
  try {
    localStorage.setItem(KUNCI, b)
  } catch {
    // Pilihannya tetap berlaku selama halaman terbuka.
  }
}

export const angka = (n: number, b: Bahasa): string =>
  n.toLocaleString(b === 'id' ? 'id-ID' : 'en-US', { maximumFractionDigits: 1 })

// Dibulatkan ke arah yang merugikan pemain, supaya hasil yang gagal tipis tidak tampak mencapai target.
// `toFixed` membuang sisa hitungan pecahan, misalnya 97,00000001.
export const persen = (n: number, b: Bahasa): string => `${angka(Math.floor(+(n * 10).toFixed(6)) / 10, b)}%`
export const detik = (ms: number, b: Bahasa): string =>
  `${angka(Math.ceil(ms / 100) / 10, b)}\u00a0${b === 'id' ? 'dtk' : 's'}`
