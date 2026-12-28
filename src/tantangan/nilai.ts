import { type Hasil, type Susunan, jalankan } from '../simulasi/toko'
import { BENIH, type Bagian, HARGA, type Tantangan } from './tantangan'

export function biaya(t: Tantangan, s: Susunan): number {
  let jumlah = (s.server - t.awal.server) * HARGA.server
  for (const b of t.terbuka) if (b !== 'server' && s[b] && !t.awal[b]) jumlah += HARGA[b]
  return jumlah
}

export const lulus = (t: Tantangan, s: Susunan, h: Hasil): boolean =>
  biaya(t, s) <= t.anggaran && h.persenBerhasil >= t.target.berhasil && h.tunggu95 <= t.target.tunggu

/** Semua susunan yang bisa dibuat pemain dan masuk anggaran. */
export function semuaSusunan(t: Tantangan): Susunan[] {
  let semua: Susunan[] = [t.awal]
  for (const b of t.terbuka)
    semua = semua.flatMap((s) =>
      b === 'server'
        ? Array.from({ length: t.maksServer - s.server + 1 }, (_, i) => ({ ...s, server: s.server + i }))
        : [s, { ...s, [b]: true }],
    )
  return semua.filter((s) => biaya(t, s) <= t.anggaran)
}

/** Biaya susunan lulus yang paling murah. */
export const termurah = (t: Tantangan): number =>
  Math.min(...semuaSusunan(t).filter((s) => lulus(t, s, jalankan(t.dunia, s, BENIH))).map((s) => biaya(t, s)))

/** Susunan yang hanya memakai satu jenis perbaikan. */
export const sendirian = (t: Tantangan, b: Bagian): Susunan[] =>
  semuaSusunan(t).filter((s) => t.terbuka.every((x) => (s[x] !== t.awal[x]) === (x === b)))
