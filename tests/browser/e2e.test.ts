import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { $fetch, createPage, setup, url, useTestContext } from '@nuxt/test-utils/e2e'
import type { Page } from 'playwright-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('in a real Nuxt app', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/browser', import.meta.url)),
    browser: true,
  })

  describe.each(['/ssr', '/spa'])('on an %s page', (path) => {
    let page: Page

    beforeEach(async () => {
      page = await createPage(path)
    })
    afterEach(() => page.close())

    describe.each(['click error', 'watcher error', 'render error'])('after a %s', (message) => {
      beforeEach(async () => {
        await page.getByRole('button', { name: `Throw ${message}` }).click()
        await vi.waitFor(async () => expect(await reportedErrors(page)).not.toEqual([]))
      })

      it('keeps the page usable', async () => {
        await page.getByRole('button', { name: 'Count: 0' }).click({ timeout: 5000 })
        await page.getByRole('button', { name: 'Count: 1' }).waitFor({ timeout: 5000 })
      })

      it('reports the error once', async () => {
        expect(await reportedErrors(page)).toEqual([message])
      })

      it('logs the error once', async () => {
        expect(await loggedErrors(page)).toEqual([expect.stringContaining(message)])
      })
    })

    it('shows the error page for errors while the page loads', async () => {
      await page.goto(url(`${path}/broken`))

      await page.getByRole('heading', { name: '500' }).waitFor({ timeout: 5000 })
    })

    it('reports errors while the page loads', async () => {
      await page.goto(url(`${path}/broken`))

      await vi.waitFor(async () => expect(await reportedErrors(page)).toEqual(['startup error']))
    })

    it('shows the error page for fatal errors', async () => {
      await page.getByRole('button', { name: 'Throw fatal error' }).click()

      await page.getByRole('heading', { name: '500' }).waitFor({ timeout: 5000 })
    })

    it('reports fatal errors', async () => {
      await page.getByRole('button', { name: 'Throw fatal error' }).click()

      await vi.waitFor(async () => expect(await reportedErrors(page)).toEqual(['fatal error']))
    })
  })

  it('keeps calling an error handler set before Bugsnag started', async () => {
    const page = await createPage('/ssr?errorHandler=before')
    await page.getByRole('button', { name: 'Throw click error' }).click()

    await vi.waitFor(async () => expect(await reportedErrors(page)).toEqual(['click error']))
    expect(await loggedErrors(page)).toContain('Custom handler: Error: click error')
  })

  it('does not replace an error handler set after Bugsnag started', async () => {
    const page = await createPage('/ssr?errorHandler=after')
    await page.getByRole('button', { name: 'Throw click error' }).click()

    expect(await loggedErrors(page)).toEqual(['Custom handler: Error: click error'])
  })

  it('reports errors passed to useBugsnag in the browser', async () => {
    const page = await createPage('/ssr')
    await page.getByRole('button', { name: 'Notify' }).click()

    await vi.waitFor(async () => expect(await reportedErrors(page)).toEqual(['handled error']))
  })

  it('reports errors passed to useBugsnag on the server', async () => {
    const report = await $fetch('/api/notify')

    expect(report).toContain('server error')
    expect(report).not.toContain('file://')
  })

  it('sends spans started with useBugsnagPerformance', async () => {
    const page = await createPage('/ssr')
    const span = page.waitForRequest(request => !!request.postData()?.includes('custom span'), { timeout: 5000 })
    await page.getByRole('button', { name: 'Send span' }).click()

    await span
  })

  it.each(['public', 'server'])('generates hidden source maps for the %s bundle', (bundle) => {
    const cwd = `${useTestContext().nuxt!.options.nitro.output!.dir}/${bundle}`
    const files = globSync('**/*.{js,mjs}', { cwd, exclude: ['node_modules'] })

    expect(globSync('**/*.map', { cwd, exclude: ['node_modules'] })).not.toEqual([])
    expect(files.filter(file => readFileSync(`${cwd}/${file}`, 'utf8').includes('sourceMappingURL='))).toEqual([])
  })
})

async function reportedErrors(page: Page) {
  const requests = await page.requests()
  return requests
    .filter(request => request.url().endsWith('/bugsnag/notify'))
    .map(request => request.postDataJSON().events[0].exceptions[0].message)
}

async function loggedErrors(page: Page) {
  const messages = await page.consoleMessages()
  return messages.filter(message => message.type() === 'error').map(message => message.text())
}
