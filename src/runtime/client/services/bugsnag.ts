import type { Client, BrowserConfig } from '@bugsnag/js'
import type { NuxtApp } from 'nuxt/app'
import Bugsnag from '@bugsnag/js'
import { bugsnagClient, isInitialized } from '../state'
import mockBugsnag from '../../utils/mockBugsnag'

type NuxtAppLike = Pick<NuxtApp, 'vueApp' | 'hooks' | 'isHydrating'>

export function startBugsnag(options: BrowserConfig, nuxtApp: NuxtAppLike): Client {
  // Already started
  if (Bugsnag.isStarted()) {
    return bugsnagClient.value
  }

  try {
    const client = Bugsnag.start(options)
    bugsnagClient.value = client
    isInitialized.value = true
    installVuePlugin(client, nuxtApp)

    return client
  }
  catch (error) {
    console.warn('[Bugsnag] Failed to start:', error)
    return mockBugsnag
  }
}

function installVuePlugin(client: Client, { vueApp, hooks, isHydrating }: NuxtAppLike) {
  const plugin = client.getPlugin('vue')

  if (!plugin) {
    return
  }

  if (!isHydrating) {
    vueApp.use(plugin)
    return
  }

  // Nuxt can only remove its startup handler if we leave it in place.
  // Let Bugsnag handle vue:error separately until hydration finishes.
  const initialHandler = vueApp.config.errorHandler
  const reporter: Parameters<typeof plugin.install>[0] = { config: {}, use: () => {} }

  plugin.install(reporter)

  const unsubscribe = hooks.hook('vue:error', (...args) => reporter.config.errorHandler?.(...args))

  hooks.hookOnce('app:suspense:resolve', () => {
    unsubscribe()

    // With vue:error alone, Vue's default console.error would duplicate Bugsnag's log.
    if (!vueApp.config.errorHandler || vueApp.config.errorHandler === initialHandler) {
      vueApp.use(plugin)
    }
  })
}
