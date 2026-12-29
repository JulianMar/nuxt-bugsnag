<script setup lang="ts">
const count = ref(0)
const watched = ref(false)
const rendered = ref(false)

const BrokenComponent = () => fail('render error')

watch(watched, () => fail('watcher error'))

function fail(message: string) {
  throw new Error(message)
}

function failFatally() {
  throw createError({ message: 'fatal error', fatal: true })
}

function notify() {
  useBugsnag().notify(new Error('handled error'))
}

function sendSpan() {
  useBugsnagPerformance()?.startSpan('custom span').end()
}
</script>

<template>
  <main>
    <button @click="count++">
      Count: {{ count }}
    </button>
    <button @click="fail('click error')">
      Throw click error
    </button>
    <button @click="watched = true">
      Throw watcher error
    </button>
    <button @click="rendered = true">
      Throw render error
    </button>
    <BrokenComponent v-if="rendered" />
    <button @click="failFatally">
      Throw fatal error
    </button>
    <button @click="notify">
      Notify
    </button>
    <button @click="initBugsnag()">
      Start Bugsnag
    </button>
    <button @click="sendSpan">
      Send span
    </button>
  </main>
</template>
