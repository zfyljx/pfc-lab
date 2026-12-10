import { ref } from 'vue'

/**
 * 训练开始前的“闸门”：每一局、每一档难度都要用户自己点「开始」才计时。
 * 训练组件配合 StartGate 使用：
 *
 *   const { started, begin, reset } = useGameStart()
 *   // 模板：<StartGate v-if="!started" … @start="begin" />，游戏内容放 v-else
 *   // 换难度 / 重开一局时调用 reset()，重新回到闸门
 */
export function useGameStart() {
  const started = ref(false)

  function begin() {
    started.value = true
  }

  function reset() {
    started.value = false
  }

  return { started, begin, reset }
}
