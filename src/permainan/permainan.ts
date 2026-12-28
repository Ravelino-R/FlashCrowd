import { type IdTantangan, TANTANGAN } from '../tantangan/tantangan'

/** Biaya termurah pemain di tiap tantangan yang sudah lulus. Selain itu tidak ada yang perlu diingat. */
export type Kemajuan = { v: 1; terbaik: Partial<Record<IdTantangan, number>> }

export const baru = (): Kemajuan => ({ v: 1, terbaik: {} })

/** Tantangan terbuka kalau semua tantangan sebelumnya sudah lulus. */
export const terbuka = (k: Kemajuan, id: IdTantangan): boolean =>
  TANTANGAN.slice(0, TANTANGAN.findIndex((t) => t.id === id)).every((t) => k.terbaik[t.id] !== undefined)

/** Mencatat percobaan yang lulus. */
export function catat(k: Kemajuan, id: IdTantangan, biaya: number): Kemajuan {
  if (!terbuka(k, id)) return k
  return { ...k, terbaik: { ...k.terbaik, [id]: Math.min(biaya, k.terbaik[id] ?? Infinity) } }
}

/** Lencana "Paling hemat". */
export const hemat = (k: Kemajuan, id: IdTantangan): boolean =>
  k.terbaik[id] === TANTANGAN.find((t) => t.id === id)!.hemat
