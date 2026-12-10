/**
 * 圆盘拼块（Voronoi）：把 count 个点撒进半径 R 的圆里，算出每块的不规则多边形。
 *
 * 「不规则圆盘」关卡用它来铺数字块：每块的大小、边数、朝向都不一样，
 * 但因为是 Voronoi 图，任意两块天生不重叠，合起来正好铺满整个圆盘。
 *
 * 坐标以棋盘左上角为原点，圆心在 (R, R)。纯函数，不依赖 DOM / Vue，可以直接在 Node 里验证。
 */

const TAU = Math.PI * 2
/** 用正 72 边形近似圆边界来裁剪（误差 < 0.1% 半径，肉眼看不出） */
const CIRCLE_SEG = 72

const f = (v) => String(Math.round(v * 10) / 10)

/**
 * 用半平面裁剪凸多边形：保留 (p - m)·n <= 0 的一侧。
 * 返回新多边形；clipped 表示这次裁剪是否真的切掉了东西（用来判断谁是邻居）。
 */
function clipHalfPlane(poly, mx, my, nx, ny) {
  const n = poly.length
  if (!n) return { poly, clipped: false }
  const out = []
  let clipped = false
  let prev = poly[n - 1]
  let prevD = (prev[0] - mx) * nx + (prev[1] - my) * ny
  for (let k = 0; k < n; k++) {
    const cur = poly[k]
    const curD = (cur[0] - mx) * nx + (cur[1] - my) * ny
    if (curD <= 0) {
      if (prevD > 0) {
        const t = prevD / (prevD - curD)
        out.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t])
        clipped = true
      }
      out.push(cur)
    } else {
      clipped = true
      if (prevD <= 0) {
        const t = prevD / (prevD - curD)
        out.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t])
      }
    }
    prev = cur
    prevD = curD
  }
  return { poly: out, clipped }
}

/** 面积加权重心；退化时退回顶点平均 */
function centroid(poly) {
  const n = poly.length
  if (!n) return null
  let area = 0
  let cx = 0
  let cy = 0
  for (let k = 0; k < n; k++) {
    const a = poly[k]
    const b = poly[(k + 1) % n]
    const cross = a[0] * b[1] - b[0] * a[1]
    area += cross
    cx += (a[0] + b[0]) * cross
    cy += (a[1] + b[1]) * cross
  }
  if (Math.abs(area) < 1e-6) {
    let sx = 0
    let sy = 0
    for (const p of poly) {
      sx += p[0]
      sy += p[1]
    }
    return [sx / n, sy / n]
  }
  area /= 2
  return [cx / (6 * area), cy / (6 * area)]
}

/** 第 i 个点的 Voronoi 单元（先按邻居裁剪，再按圆边界裁剪） */
function voronoiCell(pts, i, R) {
  const [px, py] = pts[i]
  let poly = [
    [0, 0],
    [2 * R, 0],
    [2 * R, 2 * R],
    [0, 2 * R]
  ]
  const neighbors = []
  for (let j = 0; j < pts.length; j++) {
    if (j === i) continue
    const [qx, qy] = pts[j]
    const nx = qx - px
    const ny = qy - py
    const len = Math.hypot(nx, ny)
    if (len < 1e-6) continue
    const res = clipHalfPlane(poly, (px + qx) / 2, (py + qy) / 2, nx / len, ny / len)
    poly = res.poly
    if (res.clipped) neighbors.push(j)
  }
  for (let k = 0; k < CIRCLE_SEG; k++) {
    const a = ((k + 0.5) / CIRCLE_SEG) * TAU
    const nx = Math.cos(a)
    const ny = Math.sin(a)
    poly = clipHalfPlane(poly, R + nx * R, R + ny * R, nx, ny).poly
  }
  return { poly, neighbors }
}

/**
 * 撒点：Vogel 螺旋（葵花籽排布）保证疏密均匀，再加一点随机抖动让它“不规则”。
 */
function scatter(count, R, rand) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  const rho = R * 0.94
  const spacing = rho * Math.sqrt(Math.PI / count)
  const jitter = spacing * 0.34
  const pts = []
  for (let i = 0; i < count; i++) {
    const r = rho * Math.sqrt((i + 0.5) / count)
    const a = i * golden
    pts.push([
      R + Math.cos(a) * r + (rand() - 0.5) * 2 * jitter,
      R + Math.sin(a) * r + (rand() - 0.5) * 2 * jitter
    ])
  }
  return pts
}

/** Lloyd 松弛：把点往自己单元的重心挪一点。次数越多越均匀，越少越“不规则”。 */
function relax(pts, R, iterations, strength) {
  for (let it = 0; it < iterations; it++) {
    const cells = pts.map((_, i) => voronoiCell(pts, i, R))
    pts.forEach((p, i) => {
      const c = centroid(cells[i].poly)
      if (!c) return
      p[0] += (c[0] - p[0]) * strength
      p[1] += (c[1] - p[1]) * strength
    })
  }
}

/**
 * 凸多边形向内收 d。
 * 不用“平移边再求交点”（边接近平行时容易算飞），而是逐条边用半平面裁剪，
 * 裁剪本身是稳健的，结果一定落在原多边形内部。
 */
function insetPoly(poly, d, c) {
  const n = poly.length
  if (n < 3) return []
  let out = poly
  for (let k = 0; k < n; k++) {
    const a = poly[k]
    const b = poly[(k + 1) % n]
    const ex = b[0] - a[0]
    const ey = b[1] - a[1]
    const len = Math.hypot(ex, ey)
    if (len < 1e-6) continue
    let nx = -ey / len
    let ny = ex / len
    // 法线朝内：指向重心那一侧
    if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny < 0) {
      nx = -nx
      ny = -ny
    }
    // 保留 (p - (a + n·d))·n >= 0 的一侧，等价于对 -n 方向做半平面裁剪
    out = clipHalfPlane(out, a[0] + nx * d, a[1] + ny * d, -nx, -ny).poly
    if (out.length < 3) return []
  }
  return out
}

/** 圆角多边形 → SVG path（每个顶点用二次曲线过渡） */
function roundedPath(poly, radius) {
  const n = poly.length
  if (n < 3) return ''
  const corners = []
  for (let k = 0; k < n; k++) {
    const p0 = poly[(k - 1 + n) % n]
    const p1 = poly[k]
    const p2 = poly[(k + 1) % n]
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const r = Math.min(radius, d1 * 0.45, d2 * 0.45)
    if (r < 0.6) {
      corners.push({ a: p1, c: p1, b: p1 })
      continue
    }
    corners.push({
      a: [p1[0] + ((p0[0] - p1[0]) / d1) * r, p1[1] + ((p0[1] - p1[1]) / d1) * r],
      c: p1,
      b: [p1[0] + ((p2[0] - p1[0]) / d2) * r, p1[1] + ((p2[1] - p1[1]) / d2) * r]
    })
  }
  let d = `M${f(corners[0].a[0])} ${f(corners[0].a[1])}`
  for (let k = 0; k < n; k++) {
    const cur = corners[k]
    const nxt = corners[(k + 1) % n]
    d += `L${f(cur.b[0])} ${f(cur.b[1])}Q${f(cur.c[0])} ${f(cur.c[1])} ${f(nxt.a[0])} ${f(nxt.a[1])}`
  }
  return `${d}Z`
}

/** 重心到各边的最小距离（内切圆半径），用来定数字字号 */
function inradius(poly, c) {
  let min = Infinity
  const n = poly.length
  for (let k = 0; k < n; k++) {
    const a = poly[k]
    const b = poly[(k + 1) % n]
    const ex = b[0] - a[0]
    const ey = b[1] - a[1]
    const len = Math.hypot(ex, ey)
    if (len < 1e-6) continue
    min = Math.min(min, Math.abs((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / len)
  }
  return Number.isFinite(min) ? min : 0
}

/**
 * 生成圆盘拼块。
 *
 * @param {number} count 块数
 * @param {number} R     圆盘半径（px）
 * @param {object} opt
 * @param {number} opt.gap     相邻两块之间的缝（px）
 * @param {number} opt.radius  圆角半径（px）
 * @param {() => number} opt.rand 随机数发生器
 * @returns {{ poly:number[][], neighbors:number[], cx:number, cy:number, inradius:number, path:string }[]}
 */
export function buildDiscCells(count, R, { gap = 6, radius = 8, rand = Math.random } = {}) {
  const rho = R * 0.94
  const spacing = rho * Math.sqrt(Math.PI / count)
  const inset = gap / 2
  // 内缩之后，最小内切半径不能低于这个值，否则会出现手指点不到的小碎块
  const target = spacing * 0.3

  let best = null
  for (let attempt = 0; attempt < 10; attempt++) {
    const pts = scatter(count, R, rand)
    // 松弛次数随重试递增：先保留“不规则”，碎块太多就往均匀靠
    relax(pts, R, 1 + attempt, 0.42)
    const built = pts.map((_, i) => toCell(voronoiCell(pts, i, R), inset, radius))
    if (built.some((cell) => !cell)) continue
    const minR = Math.min(...built.map((cell) => cell.inradius))
    if (!best || minR > best.minR) best = { cells: built, minR }
    if (minR >= target) break
  }

  // 极端情况下全部失败：退回不内缩的原始单元，保证一定有图可玩
  if (!best) {
    const pts = scatter(count, R, rand)
    relax(pts, R, 6, 0.5)
    best = { cells: pts.map((_, i) => toCell(voronoiCell(pts, i, R), inset, radius)) }
  }
  return best.cells
}

/** 原始单元 → 收缝、圆角、定字号用的几何；收缝后 degenerate 返回 null */
function toCell(raw, inset, radius) {
  const c = centroid(raw.poly)
  if (!c) return null
  const poly = insetPoly(raw.poly, inset, c)
  if (poly.length < 3) return null
  const cc = centroid(poly) || c
  const r = inradius(poly, cc)
  if (r < 2) return null
  return {
    poly,
    neighbors: raw.neighbors,
    cx: cc[0],
    cy: cc[1],
    inradius: r,
    path: roundedPath(poly, radius)
  }
}

/**
 * 给拼块挑颜色：相邻两块尽量不同色（贪心着色）。
 * 贪心会受遍历顺序影响，所以换几种顺序各试一次，取“同色相邻”最少的。
 *
 * @param {{ neighbors:number[] }[]} cells
 * @param {number} tones 颜色种数
 * @param {() => number} rand
 * @returns {number[]} 每块的颜色序号
 */
export function pickTones(cells, tones, rand = Math.random) {
  let best = null
  for (let pass = 0; pass < 4; pass++) {
    const order = cells.map((_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      const tmp = order[i]
      order[i] = order[j]
      order[j] = tmp
    }
    const picked = new Array(cells.length).fill(-1)
    const used = new Array(tones).fill(0)
    for (const i of order) {
      const taken = new Set()
      for (const j of cells[i].neighbors) {
        if (picked[j] >= 0) taken.add(picked[j])
      }
      let tone = 0
      let bestScore = Infinity
      for (let t = 0; t < tones; t++) {
        // 优先选邻居没用过的；都冲突时选全局用得最少的
        const score = (taken.has(t) ? 1000 : 0) + used[t]
        if (score < bestScore) {
          bestScore = score
          tone = t
        }
      }
      picked[i] = tone
      used[tone] += 1
    }
    let same = 0
    cells.forEach((cell, i) => {
      for (const j of cell.neighbors) {
        if (j > i && picked[i] === picked[j]) same += 1
      }
    })
    if (!best || same < best.same) best = { picked, same }
    if (same === 0) break
  }
  return best.picked
}
