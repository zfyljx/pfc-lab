import { ref } from 'vue'
import { useTimers } from './useTimers'

/**
 * 倒计时。训练里的“还剩几秒”都走这里。
 *
 * const { remaining, active, start, adjust, stop } = useCountdown()
 * start(20, { onTick, onEnd })
 * adjust(-2)   // 点错一次扣 2 秒：显示和真实剩余时间一起变
 */
export function useCountdown() {
  const timers = useTimers()
  const remaining = ref(0)
  const active = ref(false)
  let left = 0
  let handlers = {}

  function notify() {
    handlers.onTick?.(remaining.value)
  }

  function end() {
    timers.clear()
    active.value = false
    handlers.onEnd?.()
  }

  function start(seconds, opts = {}) {
    timers.clear()
    handlers = opts
    left = seconds
    remaining.value = left
    active.value = true
    notify()
    timers.every(() => {
      left -= 1
      remaining.value = Math.max(0, left)
      notify()
      if (left <= 0) end()
    }, 1000)
  }

  /** 增减剩余时间（扣时/加时） */
  function adjust(delta) {
    if (!active.value) return
    left = Math.max(0, left + delta)
    remaining.value = left
    notify()
    if (left <= 0) end()
  }

  function stop() {
    timers.clear()
    active.value = false
  }

  return { remaining, active, start, adjust, stop, timers }
}
