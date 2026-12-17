import { ref } from 'vue'
import { defineStore } from 'pinia'

const BEST_KEY = 'pfc-lab-best'
const PREF_KEY = 'pfc-lab-prefs'

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback }
  } catch {
    return { ...fallback }
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 隐私模式下 localStorage 可能不可用：忽略即可，只是这次成绩不落盘
  }
}

/**
 * 成绩与偏好：最佳成绩（按游戏 id + 关卡序号）、每款训练选过的难度。
 * 只存本机，不上传。
 */
export const useProgressStore = defineStore('progress', () => {
  const best = ref(readJSON(BEST_KEY, {}))
  const prefs = ref(readJSON(PREF_KEY, { levels: {} }))

  /**
   * 记录一次成绩，只有更好时才覆盖。
   * @param {string} id           训练 id
   * @param {number} value        成绩
   * @param {boolean} lowerBetter 反应速度这类“越小越好”的成绩
   */
  function record(id, value, lowerBetter = false) {
    const prev = best.value[id]
    if (prev === undefined || (lowerBetter ? value < prev : value > prev)) {
      best.value = { ...best.value, [id]: value }
      writeJSON(BEST_KEY, best.value)
    }
  }

  /** 某款训练选定的难度（没选过返回 undefined） */
  function levelOf(id) {
    return prefs.value.levels?.[id]
  }

  function setLevel(id, level) {
    prefs.value = { ...prefs.value, levels: { ...prefs.value.levels, [id]: level } }
    writeJSON(PREF_KEY, prefs.value)
  }

  return { best, prefs, record, levelOf, setLevel }
})
