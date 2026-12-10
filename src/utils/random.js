// 随机工具：训练里的“哪一只 / 什么时候 / 哪个位置”都从这里取，保证每次都不一样

export function randInt(max) {
  return Math.floor(Math.random() * max)
}

/** [min, max) 之间的小数 */
export function randRange(min, max) {
  return min + Math.random() * (max - min)
}

export function pick(list) {
  return list[randInt(list.length)]
}

/** 打乱数组（返回新数组） */
export function shuffle(list) {
  const arr = list.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}
