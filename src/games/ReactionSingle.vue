<script setup>
import { computed, onMounted, ref } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'

/**
 * 闪电拍拍 · 单圈反应（第一关，最简单）。
 * 场上只有一个圆圈，随机时间后亮起，拍一次，测这一次的反应时间。
 * 只测一次；拍完给出结果，想再测就点「再测一次」（结算弹窗里也有「再来一次」）。
 * 抢跑不记成绩，重新随机亮起时间。
 */
defineProps({ best: { type: String, default: '' } })
const emit = defineEmits(['hud', 'finish'])
const timers = useTimers()
const { started, begin: openGate } = useGameStart()

const GATE = {
  title: '单圈反应',
  hint: '场上只有一个圆圈，等它亮起来就立刻拍它。',
  points: ['看这一次有多快']
}

const lit = ref(false)
const early = ref(false)
const hint = ref('等圆圈亮起来，亮了就拍')
const reaction = ref(0)
const measured = ref(false)

let waiting = false
let done = false
let litAt = 0
let pending = []

const readout = computed(() =>
  measured.value ? `本次反应 ${reaction.value} ms` : '反应时间 — ms'
)

function clearPending() {
  pending.forEach((id) => timers.cancel(id))
  pending = []
}

/** 随机 0.8~2.2 秒后亮起 */
function scheduleLight() {
  clearPending()
  waiting = true
  lit.value = false
  hint.value = '等圆圈亮起来…'
  pending = [
    timers.later(() => {
      if (done) return
      lit.value = true
      litAt = performance.now()
      waiting = false
      hint.value = '亮了！快拍'
    }, 800 + Math.random() * 1400)
  ]
}

function tap() {
  if (done) return
  if (waiting) {
    // 抢跑：不算成绩，换个时间重新亮
    early.value = true
    hint.value = '还没亮呢，再等一下'
    timers.later(() => {
      early.value = false
      scheduleLight()
    }, 500)
    return
  }
  if (!lit.value) return
  done = true
  clearPending()
  const ms = Math.max(1, Math.round(performance.now() - litAt))
  reaction.value = ms
  measured.value = true
  lit.value = false
  hint.value = `${ms} ms，反应很棒！`
  emit('finish', {
    win: true,
    title: '拍到了！',
    stars: ms < 260 ? 3 : ms < 420 ? 2 : 1,
    desc: `这一次用了 ${ms} 毫秒。眼睛盯住圆圈，手放轻松反而更快。`,
    score: `本次 ${ms} ms · 用时 ${(ms / 1000).toFixed(2)} 秒`,
    save: { value: ms, lowerBetter: true }
  })
}

/** 关卡内的「再测一次」：重置本关，重新回到等待亮起 */
function again() {
  clearPending()
  done = false
  measured.value = false
  reaction.value = 0
  lit.value = false
  early.value = false
  openGate()
}

function begin() {
  openGate()
  emit('hud', { round: '1 / 1', time: '—', ratio: null })
  scheduleLight()
}

onMounted(() => {
  emit('hud', { round: '—', time: '—', ratio: null })
})
</script>

<template>
  <div class="stage">
    <StartGate v-if="!started" :title="GATE.title" :hint="GATE.hint" :points="GATE.points" :best="best" @start="begin" />

    <template v-else>
      <p class="stage-hint">{{ hint }}</p>
      <div class="single-reaction-field">
        <button
          type="button"
          class="single-circle"
          :class="{ lit: lit, early: early }"
          :aria-label="lit ? '圆圈已亮，快拍' : '圆圈，等待亮起'"
          @click="tap"
        ></button>
      </div>
      <p class="reaction-readout">{{ readout }}</p>
      <AppButton variant="ghost" size="sm" @click="again">再测一次</AppButton>
    </template>
  </div>
</template>
