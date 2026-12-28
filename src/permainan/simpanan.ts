import { biaya, semuaSusunan } from '../tantangan/nilai'
import { type IdTantangan, TANTANGAN } from '../tantangan/tantangan'
import { type Kemajuan, baru, terbuka } from './permainan'

const KUNCI = 'flashcrowd:kemajuan'

function sah(k: Kemajuan): boolean {
  if (k.v !== 1 || Array.isArray(k.terbaik)) return false
  return Object.entries(k.terbaik).every(([id, nilai]) => {
    const t = TANTANGAN.find((t) => t.id === id)
    // Biayanya harus bisa dicapai: susunan yang ada, dalam anggaran, dan tidak di bawah yang termurah.
    return !!t && terbuka(k, id as IdTantangan) && nilai >= t.hemat && semuaSusunan(t).some((s) => biaya(t, s) === nilai)
  })
}

/** Kemajuan terakhir, atau dari awal kalau simpanannya kosong, rusak, atau ditolak browser. */
export function baca(): Kemajuan {
  try {
    const isi = localStorage.getItem(KUNCI)
    if (!isi) return baru()
    const k = JSON.parse(isi) as Kemajuan
    return sah(k) ? k : baru()
  } catch {
    return baru() // JSON rusak, bentuknya lain, atau penyimpanan ditolak
  }
}

export function simpan(k: Kemajuan): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(k))
  } catch {
    // Permainan tetap berjalan selama halaman terbuka.
  }
}
