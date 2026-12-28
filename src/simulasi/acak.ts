// Angka acak menurut (benih, pembeli, guna), tanpa keadaan yang berjalan.
// Karena itu sifat seorang pembeli tidak berubah walau susunan tokonya diganti.

const campur = (h: number) => {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return h ^ (h >>> 16)
}

/** Antara 0 dan 1, tidak pernah tepat 0 atau 1. */
export function acak(benih: number, pembeli: number, guna: number): number {
  let h = campur(benih + 0x9e3779b9)
  h = campur(h ^ Math.imul(pembeli + 1, 0xcc9e2d51))
  h = campur(h ^ Math.imul(guna + 1, 0x1b873593))
  return ((h >>> 0) + 0.5) / 2 ** 32
}

/** Lama acak berdistribusi eksponensial, dalam milidetik bulat. */
export const lamaAcak = (rata: number, u: number) => Math.round(-rata * Math.log(u))
