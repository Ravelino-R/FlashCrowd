import { type Page, expect, test } from '@playwright/test'
import { teks } from '../src/teks/bahasa'
import { type Bagian, type IdTantangan, TANTANGAN } from '../src/tantangan/tantangan'

const t = teks.id
const tombol = (p: Page, name: string) => p.getByRole('button', { name, exact: true })

/** Susunan lulus yang termurah: server tambahan dan perbaikan yang dipasang. */
const JAWABAN: Record<IdTantangan, { server: number; pasang: Bagian[] }> = {
  'satu-server': { server: 2, pasang: [] },
  database: { server: 0, pasang: ['cache'] },
  'cache-basi': { server: 0, pasang: ['satuPengambil'] },
  'serbu-bayar': { server: 0, pasang: ['antrean'] },
  'tekan-ulang': { server: 0, pasang: ['jeda', 'batas'] },
}

async function mulai(p: Page) {
  p.on('pageerror', (e) => { throw e })
  await p.goto('./?lang=id')
  await tombol(p, t.pembuka.mulai).click()
}
async function buka(p: Page) {
  await tombol(p, t.toko.buka).click()
  await tombol(p, t.toko.lewati).click()
}
const pasang = (p: Page, b: Bagian) => p.locator(`[data-bagian="${b}"]`).getByRole('button', { name: t.toko.pasang }).click()
async function jawab(p: Page, id: IdTantangan) {
  for (let i = 0; i < JAWABAN[id].server; i++) await tombol(p, t.toko.tambahServer).click()
  for (const b of JAWABAN[id].pasang) await pasang(p, b)
  await buka(p)
  await expect(p.getByRole('heading', { name: t.hasil.lulus })).toBeFocused()
}
const melebar = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const [nama, width, height] of [['komputer', 1280, 800], ['HP', 360, 740]] as const)
  test(`lima tantangan selesai di ${nama}`, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await mulai(p)
    for (const { id } of TANTANGAN) {
      await expect(p.getByRole('heading', { level: 1, name: t.tantangan[id].judul })).toBeVisible()
      await buka(p)
      await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeFocused()
      await jawab(p, id)
      await expect(p.getByText(t.hasil.hemat, { exact: true })).toBeVisible()
      await expect(p.getByText(t.tantangan[id].pelajaran)).toBeVisible()
      expect(await melebar(p)).toBeLessThanOrEqual(0)
      await tombol(p, id === 'tekan-ulang' ? t.hasil.rapor : t.hasil.berikutnya).click()
    }
    await expect(p.getByRole('heading', { name: t.rapor.judul })).toBeVisible()
    await expect(p.getByText(t.rapor.selesai)).toBeVisible()
    expect(await melebar(p)).toBeLessThanOrEqual(0)
    await p.reload()
    await tombol(p, t.pembuka.teruskan).click()
    await expect(p.getByRole('heading', { name: t.rapor.judul })).toBeVisible()
  })

test('satu tantangan selesai dengan papan tombol saja', async ({ page: p }) => {
  p.on('pageerror', (e) => { throw e })
  await p.goto('./?lang=id')
  const ke = async (nama: string) => {
    for (let i = 0; i < 40; i++) {
      if (await tombol(p, nama).evaluate((e) => e === document.activeElement).catch(() => false)) return
      await p.keyboard.press('Tab')
    }
    throw new Error(`tidak terjangkau: ${nama}`)
  }
  await ke(t.pembuka.mulai); await p.keyboard.press('Enter')
  await ke(t.toko.tambahServer); await p.keyboard.press('Enter'); await p.keyboard.press('Enter')
  await ke(t.toko.buka); await p.keyboard.press('Enter')
  await expect(tombol(p, t.toko.jeda)).toBeFocused()
  await ke(t.toko.lewati); await p.keyboard.press('Enter')
  await expect(p.getByRole('heading', { name: t.hasil.lulus })).toBeFocused()
  await ke(t.hasil.berikutnya); await p.keyboard.press('Enter')
  await expect(p.getByRole('heading', { level: 1, name: t.tantangan.database.judul })).toBeFocused()
})

test('dua klik cepat hanya menjalankan satu percobaan', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).evaluate((e: HTMLElement) => { e.click(); e.click() })
  await tombol(p, t.toko.lewati).click()
  await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeVisible()
  await expect(p.getByText(t.hasil.sebelum)).toHaveCount(0)
})

test('jeda, dan tab yang tersembunyi, menghentikan waktu lalu melanjutkannya', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  const detik = async () => Number(await p.locator('[data-angka="detik"]').textContent())
  await expect.poll(detik).toBeGreaterThan(3)
  await tombol(p, t.toko.jeda).click()
  const a = await detik()
  await p.waitForTimeout(700)
  expect(await detik()).toBe(a)
  await tombol(p, t.toko.putar).click()
  await expect.poll(detik).toBeGreaterThan(a)
  await p.evaluate(() => Object.defineProperty(document, 'hidden', { value: true, configurable: true }))
  await p.waitForTimeout(100)
  const b = await detik()
  await p.waitForTimeout(700)
  expect(await detik()).toBe(b)
  await p.evaluate(() => Object.defineProperty(document, 'hidden', { value: false, configurable: true }))
  await expect.poll(detik).toBeGreaterThan(b)
  expect(await detik()).toBeLessThan(b + 6)
})

test('membuka "Cara hitungnya" menahan percobaan yang sedang berjalan', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  await expect.poll(async () => Number(await p.locator('[data-angka="detik"]').textContent())).toBeGreaterThan(3)
  await tombol(p, t.hitungan.judul).click()
  const a = Number(await p.locator('[data-angka="detik"]').textContent())
  await p.waitForTimeout(700)
  await tombol(p, t.umum.kembali).click()
  expect(Number(await p.locator('[data-angka="detik"]').textContent())).toBeLessThanOrEqual(a + 2)
  await tombol(p, t.toko.lewati).click()
  await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeVisible()
})

test('animasi sampai selesai tanpa dilewati', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  await tombol(p, t.toko.cepat).click()
  await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeVisible({ timeout: 20_000 })
})

test('gerakan dikurangi: langsung ke angka dan grafik', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeVisible({ timeout: 1500 })
  await expect(p.getByRole('img', { name: t.hasil.grafik })).toBeVisible()
  await p.getByText(t.hasil.tabel).click()
  await expect(p.getByRole('table')).toHaveCount(2)
})

test('percobaan dihitung di bawah satu detik walau prosesor empat kali lebih lambat', async ({ page: p }) => {
  await mulai(p)
  const c = await p.context().newCDPSession(p)
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const ms = await p.evaluate(async (nama) => {
    const awal = performance.now()
    ;[...document.querySelectorAll('button')].find((b) => b.textContent === nama)!.click()
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return performance.now() - awal
  }, t.toko.buka)
  test.info().annotations.push({ type: 'ms', description: String(Math.round(ms)) })
  console.log('klik sampai tergambar', Math.round(ms), 'ms')
  expect(ms).toBeLessThan(1000)
})

test('ganti bahasa tidak mengubah susunan, dan pilihannya diingat', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.tambahServer).click()
  await tombol(p, t.umum.bahasa).click()
  await expect(p.getByRole('heading', { level: 1, name: teks.en.tantangan['satu-server'].judul })).toBeVisible()
  await expect(p.locator('html')).toHaveAttribute('lang', 'en')
  await expect(p.getByText('Budget used: 15 of 60')).toBeVisible()
  await p.goto('./')
  await expect(tombol(p, teks.en.pembuka.mulai)).toBeVisible()
})

test('ganti bahasa saat dijeda tidak mengembalikan panggung ke awal', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  await expect.poll(async () => Number(await p.locator('[data-angka="detik"]').textContent())).toBeGreaterThan(5)
  await tombol(p, t.toko.jeda).click()
  await tombol(p, t.umum.bahasa).click()
  await tombol(p, teks.en.umum.bahasa).click()
  await p.waitForTimeout(500)
  expect(Number(await p.locator('.arena canvas').getAttribute('data-waktu'))).toBeGreaterThan(5000)
})

test('gerakan bisa dimatikan, lalu pilihannya diingat', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.toko.buka).click()
  await tombol(p, t.umum.hentikan).click()
  await expect(p.getByRole('heading', { name: t.hasil.gagal })).toBeVisible()
  const gambar = () => p.locator('.arena canvas').evaluate((k: HTMLCanvasElement) => k.toDataURL())
  await p.waitForTimeout(300)
  const a = await gambar()
  await p.waitForTimeout(400)
  expect(await gambar()).toBe(a)
  await p.reload()
  await expect(tombol(p, t.umum.nyalakan)).toBeVisible()
})

test('toko tetap hidup sebelum dibuka, dan loketnya bisa diklik', async ({ page: p }) => {
  await mulai(p)
  const kanvas = p.locator('.arena canvas')
  const gambar = () => kanvas.evaluate((k: HTMLCanvasElement) => k.toDataURL())
  const a = await gambar()
  await expect.poll(gambar).not.toBe(a)
  await tombol(p, t.umum.hentikan).click()
  await p.waitForTimeout(300)
  const b = await gambar()
  const { width, height } = (await kanvas.boundingBox())!
  await kanvas.hover({ position: { x: width * 0.42, y: height * 0.45 } })
  await expect(kanvas).toHaveCSS('cursor', 'pointer')
  await kanvas.click({ position: { x: width * 0.42, y: height * 0.45 } })
  expect(await gambar()).not.toBe(b)
})

test('menutup "Cara hitungnya" mengembalikan fokus ke tombolnya', async ({ page: p }) => {
  await mulai(p)
  await tombol(p, t.hitungan.judul).click()
  await expect(p.getByRole('heading', { level: 1, name: t.hitungan.judul })).toBeFocused()
  await tombol(p, t.umum.kembali).click()
  await expect(tombol(p, t.hitungan.judul)).toBeFocused()
})

test('satu server dalam bahasa Inggris ditulis tunggal', async ({ page: p }) => {
  await p.goto('./?lang=en')
  await tombol(p, teks.en.pembuka.mulai).click()
  await tombol(p, teks.en.toko.buka).click()
  await tombol(p, teks.en.toko.lewati).click()
  await expect(p.getByText('1 server', { exact: true })).toBeVisible()
})

test('melebihi anggaran tidak bisa dibuka, dan tantangan terkunci tidak bisa dipilih', async ({ page: p }) => {
  await mulai(p)
  for (let i = 0; i < 5; i++) await tombol(p, t.toko.tambahServer).click()
  await expect(p.getByText(t.toko.lewat)).toBeVisible()
  await expect(tombol(p, t.toko.buka)).toBeDisabled()
  await expect(p.getByRole('navigation').getByRole('button').nth(1)).toBeDisabled()
})

test('simpanan rusak tetap membuka permainan', async ({ page: p }) => {
  await p.addInitScript(() => localStorage.setItem('flashcrowd:kemajuan', '{"v":1,"terbaik":{"tekan-ulang":1}}'))
  await mulai(p)
  await expect(p.getByRole('heading', { level: 1, name: t.tantangan['satu-server'].judul })).toBeVisible()
})
