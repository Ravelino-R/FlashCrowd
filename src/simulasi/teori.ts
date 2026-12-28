/** Rata-rata waktu menunggu (ms) di antrean M/M/c, sebelum mulai dilayani. */
export function tungguErlangC(datangPerDetik: number, layananMs: number, pelayan: number): number {
  const lalu = (datangPerDetik * layananMs) / 1000
  // Erlang B secara berulang, lalu diubah menjadi peluang harus menunggu.
  let b = 1
  for (let n = 1; n <= pelayan; n++) b = (lalu * b) / (n + lalu * b)
  const peluang = b / (1 - (lalu / pelayan) * (1 - b))
  return (peluang * layananMs) / (pelayan - lalu)
}
