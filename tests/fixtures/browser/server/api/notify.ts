export default defineEventHandler(() => new Promise((resolve) => {
  useBugsnag().notify(new Error('server error'), undefined, (_, event) => resolve(JSON.stringify(event.errors)))
}))
