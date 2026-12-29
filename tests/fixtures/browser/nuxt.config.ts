export default defineNuxtConfig({
  modules: ['../../../src/module'],
  routeRules: {
    '/spa/**': { ssr: false },
  },
  compatibilityDate: '2025-11-05',
  bugsnag: {
    publishRelease: true,
    disableLog: true,
    performance: true,
    config: {
      apiKey: '00000000000000000000000000000000',
      endpoints: { notify: '/bugsnag/notify', sessions: '/bugsnag/sessions' },
      performanceConfig: {
        endpoint: '/bugsnag/traces',
        samplingProbability: 1,
        batchInactivityTimeoutMs: 1,
      },
    },
  },
})
