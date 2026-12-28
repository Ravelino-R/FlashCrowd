import { acak, lamaAcak } from './acak'
import type { Dunia } from './toko'

export type Pembeli = {
  no: number
  datang: number
  barang: number
  membayar: boolean
  /** Lama melihat-lihat sebelum membayar. */
  pikir: number
}

/** Laju kedatangan pada saat t, disambung garis lurus antar titik jadwal. */
function laju(jadwal: Dunia['jadwal'], t: number): number {
  for (let i = 1; i < jadwal.length; i++) {
    const [t0, l0] = jadwal[i - 1]!
    const [t1, l1] = jadwal[i]!
    if (t <= t1) return t1 === t0 ? l1 : l0 + ((l1 - l0) * (t - t0)) / (t1 - t0)
  }
  return jadwal.at(-1)![1]
}

/** Kedatangan acak (Poisson): calon dibuat pada laju tertinggi, lalu disaring menurut jadwal. */
export function buatKerumunan(d: Dunia, benih: number): Pembeli[] {
  const tertinggi = Math.max(...d.jadwal.map(([, l]) => l))
  const kerumunan: Pembeli[] = []
  let t = 0
  for (let calon = 0; ; calon++) {
    t += (-Math.log(acak(benih, calon, 0)) * 1000) / tertinggi
    if (t >= d.lama) return kerumunan
    if (acak(benih, calon, 1) * tertinggi >= laju(d.jadwal, t)) continue
    const no = kerumunan.length
    kerumunan.push({
      no,
      datang: Math.round(t),
      barang: Math.floor(acak(benih, no, 2) * d.barang),
      membayar: acak(benih, no, 3) < d.bayar,
      pikir: lamaAcak(d.pikir, acak(benih, no, 4)),
    })
  }
}
