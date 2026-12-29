import { fileURLToPath } from 'node:url'
import { createPage, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

describe('when disabled', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/browser', import.meta.url)),
    browser: true,
    nuxtConfig: { bugsnag: { disabled: true } },
  })

  it('sends nothing', async () => {
    const page = await createPage('/ssr')
    await page.getByRole('button', { name: 'Throw click error' }).click()
    await page.getByRole('button', { name: 'Count: 0' }).click()

    const requests = await page.requests()
    expect(requests.filter(request => request.url().includes('/bugsnag/'))).toEqual([])
  })
})
