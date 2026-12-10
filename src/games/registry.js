import PigGame from './PigGame.vue'
import MemoryGame from './MemoryGame.vue'
import StroopGame from './StroopGame.vue'
import ReactionGame from './ReactionGame.vue'
import TrackingGame from './TrackingGame.vue'
import SchulteGame from './SchulteGame.vue'
import { PIG_LEVELS } from './pigLevels'
import { TRACKING_LEVELS } from './trackingLevels'
import { SCHULTE_LEVELS } from './schulteLevels'

/**
 * 训练注册表：加一款新玩法只需要两步
 *   1. 在 src/games/ 里写一个组件
 *   2. 在这里登记一条
 * 路由、训练清单、难度选择、成绩记录都会自动接上。
 *
 * ── 训练组件的约定 ──────────────────────────────────────────
 * 组件不需要 props，自己管理内部状态，卸载时由 useTimers 自动清理计时器。
 * 开始前必须先停在开始闸门：用 useGameStart() + <StartGate>，用户点了「开始」才计时。
 * 它只需要向外发两个事件：
 *   emit('hud', { round, time, ratio })
 *     round  左上角的进度文字，例如 '3 / 10'
 *     time   右上角的时间文字，例如 '12s' 或 '—'
 *     ratio  0~1 的时间条比例；传 null 表示这款训练不显示时间条
 *   emit('finish', { win, title, desc, stars, score, save })
 *     训练结束时发一次，由 GameView 弹出成绩弹窗
 *     save  可选：{ value, lowerBetter }，用于记录最佳成绩
 * ────────────────────────────────────────────────────────────
 */
export const games = {
  pig: {
    id: 'pig',
    title: '谁没跳起来',
    tag: '注意力',
    component: PigGame,
    levels: PIG_LEVELS,
    defaultLevel: 'normal',
    /** 窄屏默认用更省眼睛的一档 */
    compactLevel: 'easy',
    bestLabel: (v) => `最佳 ${v} 分`
  },
  memory: {
    id: 'memory',
    title: '数字泡泡',
    tag: '工作记忆',
    component: MemoryGame,
    bestLabel: (v) => `最佳 ${v} 轮`
  },
  stroop: {
    id: 'stroop',
    title: '颜色急转弯',
    tag: '抑制控制',
    component: StroopGame,
    bestLabel: (v) => `最佳 ${v}/12`
  },
  reaction: {
    id: 'reaction',
    title: '闪电拍拍',
    tag: '反应速度',
    component: ReactionGame,
    bestLabel: (v) => `最佳 ${v} ms`
  },
  tracking: {
    id: 'tracking',
    title: '视觉跟踪',
    tag: '注意力',
    component: TrackingGame,
    levels: TRACKING_LEVELS,
    defaultLevel: 'one',
    bestLabel: (v) => `最佳 ${v} 星`
  },
  schulte: {
    id: 'schulte',
    title: '舒尔特训练',
    tag: '注意力',
    component: SchulteGame,
    levels: SCHULTE_LEVELS,
    defaultLevel: 'grid',
    bestLabel: (v) => `最佳 ${v} 秒`
  }
}

export const gameIds = Object.keys(games)
