import { ANIMAL_IDS } from '@/data/animals'
import { pick, randInt, randRange } from './random'

/** 眨眼相位的取值范围（秒）。只决定“谁先眨”，每只真正的眨眼节奏看 BLINK_PERIOD */
export const BLINK_SPAN = 4.2

/**
 * 每只动物自己的眨眼周期范围（秒）。
 * 不能只用一个固定值：一屏 16 只同频眨眼会像整齐划一的机器，
 * 随机周期才能保证任何时刻都有动物在眨、眨眼才显得出来。
 */
export const BLINK_PERIOD = [2.4, 4.2]

/**
 * 生成一只随机角色：种类、色阶、起跳时机、跳跃快慢、眨眼相位全部随机。
 * 用在「谁没跳起来」的方格、首页预览、训练卡片插画里。
 *
 * @param {object} options
 * @param {string[]} [options.kinds]  允许出现的动物
 * @param {number} [options.period]   平均跳跃周期（秒）
 * @param {number} [options.jitter]   周期抖动比例，0.25 表示每只的快慢在 ±25% 之间
 */
export function randomPet({ kinds = ANIMAL_IDS, period = 1.5, jitter = 0.2 } = {}) {
  return {
    kind: pick(kinds),
    tone: randInt(3),
    // 起跳时机完全随机，避免一排动物按顺序“波浪式”起跳
    delay: randRange(0, period),
    // 每只的快慢也不一样
    period: randRange(period * (1 - jitter), period * (1 + jitter)),
    // 眨眼：相位（谁先眨）和节奏（多久眨一次）都随机
    blink: randRange(0, BLINK_SPAN),
    blinkPeriod: randRange(BLINK_PERIOD[0], BLINK_PERIOD[1])
  }
}
