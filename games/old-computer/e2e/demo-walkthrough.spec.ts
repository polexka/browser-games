import { expect, test } from '@playwright/test'

/**
 * Сценарий для записи демо с экрана: отдельное окно Chromium (режим `--headed`).
 *
 * Запуск (из корня проекта, dev-сервер поднимется сам по `playwright.config`):
 *   DEMO_RECORDING=1 npm run test:demo
 *
 * Пауза перед действиями (мс), чтобы включить запись:
 *   DEMO_RECORDING_DELAY_MS=20000 DEMO_RECORDING=1 npm run test:demo
 *
 * Обычный `npm run test:e2e` этот файл пропускает (нет DEMO_RECORDING).
 */
const recordingDelayMs = Math.max(0, Number(process.env.DEMO_RECORDING_DELAY_MS ?? 12_000))

test.use({
  viewport: { width: 1280, height: 720 },
  launchOptions: {
    args: ['--window-size=1280,720'],
  },
})

test.describe('демо для записи экрана', () => {
  test.describe.configure({ mode: 'serial' })

  test('обход интерфейса после паузы для записи', async ({ page }) => {
    test.skip(!process.env.DEMO_RECORDING, 'Запуск только с DEMO_RECORDING=1 (см. npm run test:demo)')
    test.setTimeout(240_000)

    await page.goto('/')
    await expect(page.getByTestId('desktop-work-area')).toBeVisible({ timeout: 60_000 })

    // eslint-disable-next-line no-console
    console.info(
      `[demo-walkthrough] пауза ${recordingDelayMs} мс — включите запись экрана в этом окне браузера`,
    )
    await page.waitForTimeout(recordingDelayMs)

    const desk = page.getByTestId('desktop-work-area')

    const closeTopWindow = async () => {
      await page.getByRole('button', { name: /Закрыть|Close/ }).last().click()
    }

    const welcomeOk = page.getByRole('button', { name: /Понятно|Got it/i })
    if (await welcomeOk.isVisible().catch(() => false)) {
      await welcomeOk.click()
      await expect(welcomeOk).toBeHidden({ timeout: 5_000 })
    }

    const dblOpenIcon = async (name: RegExp) => {
      await desk.getByRole('button', { name }).dblclick()
    }

    const dblOfficeFolder = async () => {
      const ru = desk.getByRole('button').filter({ hasText: 'Офис' }).filter({ hasNotText: 'Офисный' })
      const en = desk.getByRole('button').filter({ hasText: 'Office' }).filter({ hasNotText: 'Office_suite' })
      const btn = (await ru.count()) > 0 ? ru.first() : en.first()
      await btn.dblclick()
    }

    // Протокол
    await dblOpenIcon(/1_ПРОТОКОЛ|1_PROTOCOL/)
    await expect(page.getByRole('dialog', { name: /1_ПРОТОКОЛ|1_PROTOCOL/ })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2_800)
    await page.getByRole('dialog', { name: /1_ПРОТОКОЛ|1_PROTOCOL/ }).getByRole('button', { name: /Закрыть|Close/ }).click()
    await expect(page.getByRole('dialog', { name: /1_ПРОТОКОЛ|1_PROTOCOL/ })).toBeHidden({ timeout: 5_000 })

    // Стартовый файл
    await dblOpenIcon(/0_СТАРТ|0_START/)
    await expect(page.getByRole('dialog', { name: /0_СТАРТ|0_START/ })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2_200)
    await closeTopWindow()

    // Папка «Офис» (не «Офисный_пакет»)
    await dblOfficeFolder()
    await expect(page.getByRole('dialog', { name: /Офис|Office/ })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2_200)
    await closeTopWindow()

    // Меню «Пуск» → блокнот
    await page.getByRole('button', { name: /^Пуск$|^Start$/ }).click()
    await page.getByRole('menuitem', { name: /Блокнот|Notepad/ }).click()
    await expect(page.getByRole('dialog', { name: /Блокнот|Notepad/ })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2_500)
    await closeTopWindow()

    // Пуск → игры
    await page.getByRole('button', { name: /^Пуск$|^Start$/ }).click()
    await page.getByRole('menuitem', { name: /Игры|Games/ }).click()
    await expect(page.getByRole('dialog', { name: /Игры|Games/ })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2_500)
    await closeTopWindow()

    // Клик по пустой области стола (закрыть Пуск, если остался)
    await desk.click({ position: { x: 400, y: 120 } })
    await page.waitForTimeout(800)
  })
})
