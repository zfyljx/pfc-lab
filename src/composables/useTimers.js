import { onScopeDispose } from 'vue'

/**
 * 统一管理 setTimeout / setInterval。
 * 组件卸载（或 effect scope 结束）时自动清空，训练中途离开页面不会留下幽灵计时器。
 *
 * const { later, every, stopInterval, clear } = useTimers()
 */
export function useTimers() {
  const timeouts = new Set()
  let interval = null

  /** 延时执行一次 */
  function later(fn, ms) {
    const id = setTimeout(() => {
      timeouts.delete(id)
      fn()
    }, ms)
    timeouts.add(id)
    return id
  }

  /** 周期性执行；重复调用会替换掉上一个 interval */
  function every(fn, ms) {
    stopInterval()
    interval = setInterval(fn, ms)
    return interval
  }

  function stopInterval() {
    if (interval) {
      clearInterval(interval)
      interval = null
    }
  }

  /** 取消一个还没到点的 later */
  function cancel(id) {
    clearTimeout(id)
    timeouts.delete(id)
  }

  /** 停掉所有计时器（interval + 还没到点的 timeout） */
  function clear() {
    stopInterval()
    timeouts.forEach(clearTimeout)
    timeouts.clear()
  }

  onScopeDispose(clear)

  return { later, every, cancel, stopInterval, clear }
}
