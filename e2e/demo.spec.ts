import { test, expect, type Page } from '@playwright/test'
import { menu } from '../src/routes/menu'
async function checkWidth(page: Page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
  expect.soft(size[0], page.url()).toBeLessThanOrEqual(size[1] + 1)
}
for (const [width, height] of [
  [1366, 768],
  [375, 812],
  [768, 1024],
  [1920, 1080],
]) {
  test('Navegación ' + width, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByText('Iniciar sesión', { exact: true })).toBeVisible({ timeout: 30000 })
    await checkWidth(page)
    await page.screenshot({ path: 'docs/login-' + width + '.png' })
    await page.getByText('Administrador', { exact: true }).click()
    await expect(page.locator('main h1')).toContainText('Bienvenido')
    for (const [path, title] of menu) {
      await page.goto('/#/' + path)
      await expect(page.locator('main h1')).toContainText(path === 'dashboard' ? 'Bienvenido' : title)
      if (['dashboard', 'pos', 'productos', 'ai'].includes(path)) {
        await page.mouse.move(0, 0)
        await page.waitForTimeout(path === 'dashboard' ? 1500 : 450)
        await page.screenshot({ path: 'docs/' + path + '-' + width + '.png' })
      }
      await checkWidth(page)
    }
    await page.getByTitle('Cambiar tema').click()
    await page.goto('/#/dashboard')
    await expect(page.locator('main h1')).toContainText('Bienvenido')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: 'docs/oscuro-' + width + '.png' })
    expect(errors).toEqual([])
  })
}
test('Cobro, persistencia, anulación, reportes y acceso por rol', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Administrador', { exact: true }).click()
  await page.getByRole('link', { name: 'Nueva venta', exact: true }).click()
  await page.locator('button.product:enabled').first().click()
  await page.getByRole('button', { name: 'Procesar venta' }).click()
  await page.getByLabel('Efectivo recibido').fill('1')
  await expect(page.getByRole('button', { name: /Confirmar venta/ })).toBeDisabled()
  await page.getByRole('button', { name: 'Yape' }).click()
  await page.getByRole('button', { name: /Confirmar venta/ }).click()
  await expect(page.getByText('Venta completada')).toBeVisible()
  const ticket = await page.getByRole('dialog').locator('h2').first().innerText()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'PDF' }).click()
  expect((await download).suggestedFilename()).toContain('.pdf')
  await page.goto('/#/ventas')
  await page.reload()
  await expect(page.locator('tbody code').first()).toHaveText(ticket.replace('Ticket ', ''))
  await page.getByRole('button', { name: 'Anular' }).first().click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByText('Anulada').first()).toBeVisible()
  await page.goto('/#/reportes')
  const excel = page.waitForEvent('download')
  await page.getByText('Excel', { exact: true }).click()
  expect((await excel).suggestedFilename()).toContain('.xlsx')
  await page.getByTitle('Mi perfil').click()
  await page.getByText('Cerrar sesión').click()
  await page.getByText('Vendedor', { exact: true }).click()
  await page.goto('/#/roles')
  await expect(page).toHaveURL(/pos$/)
})
