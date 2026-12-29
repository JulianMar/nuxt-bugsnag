export default defineNuxtPlugin({
  enforce: 'pre',
  setup({ vueApp, hook }) {
    const { errorHandler } = useRoute().query

    function setErrorHandler() {
      vueApp.config.errorHandler = error => console.error(`Custom handler: ${error}`)
    }

    if (errorHandler === 'before') {
      setErrorHandler()
    }

    if (errorHandler === 'after') {
      hook('app:created', setErrorHandler)
    }
  },
})
