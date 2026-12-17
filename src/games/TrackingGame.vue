<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import StartGate from '@/components/game/StartGate.vue'
import { useGameStart } from '@/composables/useGameStart'
import { useTimers } from '@/composables/useTimers'
import { randRange, shuffle } from '@/utils/random'
import { TRACKING_LEVELS } from './trackingLevels'

/**
 * 视觉跟踪（多目标追踪）
 *
 * 流程：记目标（圈出）→ 乱飞（标记消失，所有球一模一样）→ 找目标（点出来）→ 揭晓
 *
 * - 飞行中球会互相推开；停下来时再统一“停稳”一次，保证两两不重叠，
 *   这样点击时不会一次点到叠在一起的两个球。
 * - 每档难度开始前都先停在开始闸门，用户点了「开始」才计时。
 */
const props = defineProps({
  level: { type: String, default: 'one' },
  best: { type: String, default: '' }
})

const emit = defineEmits(['hud', 'finish'])
const timers = useTimers()
const { started, begin: openGate, reset: closeGate } = useGameStart()

const cfg = computed(() => TRACKING_LEVELS[props.level] || TRACKING_LEVELS.easy)

const stageEl = ref(null)
const field = ref(0) // 场地边长（正方形）
const ballSize = ref(46)
const balls = ref([])
/** idle 闸门 · cue 记目标 · move 乱飞 · pick 找目标 · reveal 揭晓 */
const phase = ref('idle')
const hint = ref('')
const left = ref(0) // 乱飞剩余秒数（整数显示）
const pickSecs = ref(0)

let raf = 0
let lastAt = 0
let moveElapsed = 0
let pickStart = 0
let done = false

const gate = computed(() => {
  const c = cfg.value
  return {
    title: c.label,
    hint:
      c.targets > 1
        ? `先记住被圈出来的 ${c.targets} 个小球。圈圈消失后所有球一起乱飞，停下来后把它们都点出来。`
        : '先记住被圈出来的那个小球。圈圈消失后所有球一起乱飞，停下来后把它点出来。',
    points: [`${c.balls} 个球`, `要找 ${c.targets} 个`, `乱飞 ${c.seconds} 秒`, '停下后球不会重叠']
  }
})

const hud = computed(() => {
  const c = cfg.value
  if (phase.value === 'move') {
    return { round: `乱飞中 · 盯住 ${c.targets} 个`, time: `${left.value}s`, ratio: left.value / c.seconds }
  }
  if (phase.value === 'cue') {
    return { round: `记住这 ${c.targets} 个`, time: `${c.cue}s`, ratio: null }
  }
  if (phase.value === 'pick') {
    return { round: `找出 ${c.targets} 个`, time: `${pickSecs.value.toFixed(1)}s`, ratio: null }
  }
  return { round: `要找 ${c.targets} 个`, time: '—', ratio: null }
})

function pushHud() {
  emit('hud', hud.value)
}

/** 按舞台可用宽高算出正方形场地的边长和球的直径 */
function fit() {
  const el = stageEl.value
  if (!el) return
  const cs = getComputedStyle(el)
  const availW = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  const availH = Math.max(280, window.innerHeight - 250)
  // 场地是 content-box：边长就是内容区宽度，另外 4px 留给 2px 描边，总宽才不会超出舞台
  const size = Math.max(260, Math.floor(Math.min(availW, availH, 470)) - 4)
  field.value = size
  ballSize.value = size < 340 ? 38 : 46
}

/** 摆球：随机位置，但两两不重叠；放不下时退化成网格 */
function layout() {
  const n = cfg.value.balls
  const d = ballSize.value
  const maxX = field.value - d
  const maxY = field.value - d
  const placed = []
  let guard = 0
  while (placed.length < n && guard < 8000) {
    guard += 1
    const x = randRange(0, maxX)
    const y = randRange(0, maxY)
    if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= d + 8)) placed.push({ x, y })
  }
  if (placed.length < n) {
    // 场地太小：按网格补齐剩下的位置
    const cols = Math.ceil(Math.sqrt(n))
    const step = Math.min(maxX, maxY) / Math.max(1, cols - 1)
    for (let i = placed.length; i < n; i++) {
      placed.push({ x: (i % cols) * step, y: Math.floor(i / cols) * step })
    }
  }

  const targetSet = new Set(shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, cfg.value.targets))
  const speed = cfg.value.speed
  balls.value = placed.map((p, i) => {
    const ang = randRange(0, Math.PI * 2)
    const v = speed * randRange(0.8, 1.2)
    return {
      id: i,
      x: p.x,
      y: p.y,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      target: targetSet.has(i),
      picked: false
    }
  })
}

function clampAll() {
  const d = ballSize.value
  const maxX = field.value - d
  const maxY = field.value - d
  for (const b of balls.value) {
    b.x = Math.min(maxX, Math.max(0, b.x))
    b.y = Math.min(maxY, Math.max(0, b.y))
  }
}

/**
 * 把叠在一起的球推开。
 * bounce = true 时顺便交换法线方向的速度（飞行中互相弹开）；
 * false 时只挪位置（停稳阶段用）。
 */
function separate(iterations, bounce) {
  const min = ballSize.value + 2
  const list = balls.value
  for (let k = 0; k < iterations; k++) {
    let moved = false
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]
        const b = list[j]
        let dx = b.x - a.x
        let dy = b.y - a.y
        let dist = Math.hypot(dx, dy)
        if (dist >= min) continue
        if (dist < 0.01) {
          dx = 1
          dy = 0
          dist = 1
        }
        const ux = dx / dist
        const uy = dy / dist
        const push = (min - dist) / 2
        a.x -= ux * push
        a.y -= uy * push
        b.x += ux * push
        b.y += uy * push
        if (bounce) {
          const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy
          if (rel < 0) {
            a.vx += rel * ux
            a.vy += rel * uy
            b.vx -= rel * ux
            b.vy -= rel * uy
          }
        }
        moved = true
      }
    }
    clampAll()
    if (!moved) break
  }
}

function hasOverlap() {
  const min = ballSize.value + 1
  const list = balls.value
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (Math.hypot(list[j].x - list[i].x, list[j].y - list[i].y) < min) return true
    }
  }
  return false
}

/** 停稳：一轮轮推开，直到两两不重叠（夹回边界后可能又被挤回去，所以要多迭代几次） */
function settle() {
  for (let i = 0; i < 120 && hasOverlap(); i++) separate(1, false)
}

function advance(dt) {
  const d = ballSize.value
  const maxX = field.value - d
  const maxY = field.value - d
  for (const b of balls.value) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.x < 0) {
      b.x = 0
      b.vx = Math.abs(b.vx)
    }
    if (b.x > maxX) {
      b.x = maxX
      b.vx = -Math.abs(b.vx)
    }
    if (b.y < 0) {
      b.y = 0
      b.vy = Math.abs(b.vy)
    }
    if (b.y > maxY) {
      b.y = maxY
      b.vy = -Math.abs(b.vy)
    }
  }
  separate(2, true)
}

function stopMotion() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function step(now) {
  const dt = Math.min(0.05, (now - lastAt) / 1000)
  lastAt = now
  moveElapsed += dt
  advance(dt)

  const remain = cfg.value.seconds - moveElapsed
  const sec = Math.max(0, Math.ceil(remain))
  if (sec !== left.value) {
    left.value = sec
    pushHud()
  }
  if (remain <= 0) {
    settle()
    enterPick()
    return
  }
  raf = requestAnimationFrame(step)
}

function enterPick() {
  phase.value = 'pick'
  const c = cfg.value
  hint.value = c.targets > 1 ? `停下来啦！把刚才圈出来的 ${c.targets} 个球都点出来` : '停下来啦！点出刚才圈出来的那个球'
  pickStart = performance.now()
  pickSecs.value = 0
  timers.every(() => {
    pickSecs.value = (performance.now() - pickStart) / 1000
    pushHud()
  }, 100)
  pushHud()
}

function pick(ball) {
  if (done || phase.value !== 'pick' || ball.picked) return
  ball.picked = true
  const pickedCount = balls.value.filter((b) => b.picked).length
  if (pickedCount < cfg.value.targets) {
    hint.value = `已选 ${pickedCount} / ${cfg.value.targets}`
    return
  }
  reveal()
}

function reveal() {
  phase.value = 'reveal'
  timers.stopInterval()
  const c = cfg.value
  const picked = balls.value.filter((b) => b.picked)
  const correct = picked.filter((b) => b.target).length
  const win = correct === c.targets
  const secs = Math.max(0.1, (performance.now() - pickStart) / 1000)
  const stars = win ? (secs < 3 ? 3 : secs < 6 ? 2 : 1) : 0
  hint.value = win ? '全部找对了！' : '哎呀，跟丢了'
  done = true
  timers.later(() => {
    emit('finish', {
      win,
      title: win ? (c.targets > 1 ? '两只都跟住了！' : '跟住了！') : '跟丢了',
      stars,
      desc: win
        ? `只用了 ${secs.toFixed(1)} 秒。眼睛盯住目标，别跟着别的球跑。`
        : `找对 ${correct} / ${c.targets} 个。试试盯着目标周围一小片，而不是死盯一个点。`,
      score: `找对 ${correct} / ${c.targets} · ${secs.toFixed(1)} 秒`,
      save: win ? { value: stars } : undefined
    })
  }, 900)
}

/** 回到闸门并重新摆球（进页面、换难度时都走这里） */
function prepare() {
  stopMotion()
  timers.clear()
  done = false
  phase.value = 'idle'
  left.value = 0
  pickSecs.value = 0
  closeGate()
  fit()
  layout()
  emit('hud', { round: `要找 ${cfg.value.targets} 个`, time: '—', ratio: null })
}

/** 用户点了「开始」：先圈出目标，停一下再开始飞 */
function begin() {
  openGate()
  fit()
  layout()
  phase.value = 'cue'
  hint.value = cfg.value.targets > 1 ? '记住这两个圈圈里的球' : '记住这个圈圈里的球'
  pushHud()
  timers.later(() => {
    if (done) return
    phase.value = 'move'
    hint.value = '盯住它们，别跟丢'
    moveElapsed = 0
    left.value = cfg.value.seconds
    lastAt = performance.now()
    pushHud()
    raf = requestAnimationFrame(step)
  }, cfg.value.cue * 1000)
}

watch(() => props.level, prepare)

onMounted(() => {
  window.addEventListener('resize', fit)
  prepare()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', fit)
  stopMotion()
  timers.clear()
})
</script>

<template>
  <div ref="stageEl" class="stage track-stage">
    <StartGate v-if="!started" :title="gate.title" :hint="gate.hint" :points="gate.points" :best="best" @start="begin" />

    <template v-else>
      <p class="stage-tip">{{ hint }}</p>

      <div
        class="track-field"
        :style="{ width: `${field}px`, height: `${field}px` }"
        role="group"
        :aria-label="`${cfg.balls} 个球，${cfg.targets} 个目标`"
      >
        <button
          v-for="b in balls"
          :key="b.id"
          type="button"
          class="track-ball"
          :class="{
            cue: phase === 'cue' && b.target,
            picked: b.picked && phase === 'pick',
            right: phase === 'reveal' && b.picked && b.target,
            wrong: phase === 'reveal' && b.picked && !b.target,
            missed: phase === 'reveal' && b.target && !b.picked
          }"
          :style="{
            width: `${ballSize}px`,
            height: `${ballSize}px`,
            transform: `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`
          }"
          :disabled="phase !== 'pick' || b.picked"
          :aria-label="`第 ${b.id + 1} 个球`"
          @click="pick(b)"
        ></button>
      </div>
    </template>
  </div>
</template>
