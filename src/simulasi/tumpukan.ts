/** Kejadian menurut waktu. Yang waktunya sama keluar menurut urutan masuk. */
export class Kejadian {
  #isi: { t: number; no: number; kerja: () => void }[] = []
  #no = 0

  get berikutnya(): number | undefined {
    return this.#isi[0]?.t
  }

  tambah(t: number, kerja: () => void) {
    const isi = this.#isi
    const baru = { t, no: this.#no++, kerja }
    let i = isi.length
    while (i > 0) {
      const induk = (i - 1) >> 1
      if (!lebihDulu(baru, isi[induk]!)) break
      isi[i] = isi[induk]!
      i = induk
    }
    isi[i] = baru
  }

  ambil(): () => void {
    const isi = this.#isi
    const pertama = isi[0]!
    const akhir = isi.pop()!
    if (isi.length > 0) {
      let i = 0
      for (;;) {
        let anak = 2 * i + 1
        if (anak >= isi.length) break
        if (anak + 1 < isi.length && lebihDulu(isi[anak + 1]!, isi[anak]!)) anak++
        if (!lebihDulu(isi[anak]!, akhir)) break
        isi[i] = isi[anak]!
        i = anak
      }
      isi[i] = akhir
    }
    return pertama.kerja
  }
}

const lebihDulu = (a: { t: number; no: number }, b: { t: number; no: number }) =>
  a.t < b.t || (a.t === b.t && a.no < b.no)

/** Antrean biasa: yang masuk dulu, keluar dulu. */
export class Antrean<T> {
  #isi: T[] = []
  #kepala = 0

  get panjang() {
    return this.#isi.length - this.#kepala
  }

  masuk(x: T) {
    this.#isi.push(x)
  }

  keluar(): T {
    const x = this.#isi[this.#kepala++]!
    if (this.#kepala > 1000) {
      this.#isi = this.#isi.slice(this.#kepala)
      this.#kepala = 0
    }
    return x
  }
}
