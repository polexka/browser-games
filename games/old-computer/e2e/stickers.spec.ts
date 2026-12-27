import { expect, test, type Page } from '@playwright/test'

/** Детерминированный Math.random до загрузки приложения — иначе позиции стикеров разные и скриншот пляшет. */
async function seedRandomForStableLayout(page: Page) {
  await page.addInitScript(() => {
    let s = 1_103_524_529
    Math.random = () => {
      s = Math.imul(s, 1664525) + 1013904223
      return (s >>> 0) / 4294967296
    }
  })
}

test.describe('стикеры на столе', () => {
  test.beforeEach(async ({ page }) => {
    await seedRandomForStableLayout(page)
    await page.goto('/')
    await page.waitForSelector('[data-testid^="desktop-sticker-"]', { timeout: 30_000 })
  })

  test('все стикеры из стора видны и имеют ненулевой размер', async ({ page }) => {
    const items = page.locator('[data-testid^="desktop-sticker-"]')
    await expect(items).toHaveCount(4)
    const n = await items.count()
    for (let i = 0; i < n; i++) {
      const box = await items.nth(i).boundingBox()
      expect(box, `стикер ${i} должен иметь layout`).toBeTruthy()
      expect(box!.width).toBeGreaterThan(40)
      expect(box!.height).toBeGreaterThan(40)
    }
  })

  test('после pointerdown скрытый под другим стикер получает больший z-index (поднятие)', async ({
    page,
  }) => {
    const first = page.getByTestId('desktop-sticker-st-1')
    const blue = page.getByTestId('desktop-sticker-st-blue')
    await expect(first).toBeVisible()
    await expect(blue).toBeVisible()
    await first.dispatchEvent('pointerdown', { bubbles: true })
    const z1 = await first.evaluate((el) => parseFloat(window.getComputedStyle(el).zIndex) || 0)
    await blue.dispatchEvent('pointerdown', { bubbles: true })
    const zBlue = await blue.evaluate((el) => parseFloat(window.getComputedStyle(el).zIndex) || 0)
    expect(zBlue).toBeGreaterThan(z1)
  })

  test('скриншот области стола со стикерами (визуальная регрессия)', async ({ page }) => {
    const desk = page.getByTestId('desktop-work-area')
    await expect(desk).toBeVisible()
    await expect(desk).toHaveScreenshot('desktop-stickers-area.png', {
      maxDiffPixels: 8000,
      animations: 'disabled',
    })
  })
})
