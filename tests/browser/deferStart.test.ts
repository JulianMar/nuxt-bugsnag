import { fileURLToPath } from 'node:url'
import { createPage, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it, vi } from 'vitest'

describe('deferStart mode', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/browser', import.meta.url)),
    browser: true,
    nuxtConfig: { bugsnag: { deferStart: true, publishRelease: false } },
  })

  it('sends nothing until initBugsnag is called', async () => {
    const page = await createPage('/ssr')
    const requests = async () => (await page.requests()).filter(request => request.url().includes('/bugsnag/'))

    await page.getByRole('button', { name: 'Throw click error' }).click()
    await page.getByRole('button', { name: 'Send span' }).click()
    expect(await requests()).toEqual([])

    await page.getByRole('button', { name: 'Start Bugsnag' }).click()
    await page.getByRole('button', { name: 'Throw click error' }).click()
    await page.getByRole('button', { name: 'Send span' }).click()
    await vi.waitFor(async () => {
      const bodies = (await requests()).map(request => request.postData())
      expect(bodies.filter(body => body?.includes('click error'))).toHaveLength(1)
      expect(bodies.filter(body => body?.includes('custom span'))).toHaveLength(1)
    }, 5000)
  })
})
