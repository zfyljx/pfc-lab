// 角色绘制：把每个动物拆成可独立做动画的部件。
// 部件分组（class）与 pet.css 里的关键帧一一对应：
//   .pet        整个身体（跳跃 / 使劲）
//   .pet-feet   脚这一层（正常跳时跟着离地，“没跳起来”时留在垫子上）
//   .ear-l/.ear-r  耳朵      .arm-l/.arm-r  小手
//   .foot-l/.foot-r 小脚     .eyes         眼睛（眨眼）
// 新增动物：在 TONES 里加配色，然后在这里补 ears / face / feet 三个分支即可。

import { INK, STROKE, TONES } from '@/data/animals'

function part(cls, ox, oy, inner) {
  return `<g class="${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`
}

function eyesAt(y) {
  return (
    `<g class="eyes" style="transform-origin:32px ${y}px">` +
    `<ellipse cx="25" cy="${y}" rx="3.4" ry="3.9" fill="${INK}"/><circle cx="26.3" cy="${y - 1.5}" r="1.4" fill="#fff"/><circle cx="24" cy="${y + 1.5}" r=".75" fill="#fff"/>` +
    `<ellipse cx="39" cy="${y}" rx="3.4" ry="3.9" fill="${INK}"/><circle cx="40.3" cy="${y - 1.5}" r="1.4" fill="#fff"/><circle cx="38" cy="${y + 1.5}" r=".75" fill="#fff"/>` +
    `</g>`
  )
}

function blushAt(y) {
  return (
    `<ellipse cx="18.6" cy="${y}" rx="3.4" ry="2.1" fill="#FF7F9E" opacity=".55"/>` +
    `<ellipse cx="45.4" cy="${y}" rx="3.4" ry="2.1" fill="#FF7F9E" opacity=".55"/>`
  )
}

// 四种动物四种脚：小猪是分叉的小蹄子，小鸡是橙色三趾爪，小猫是奶白小圆爪，小狗是棕色三瓣肉垫爪
function feet(kind, pal) {
  let left = ''
  let right = ''
  if (kind === 'chick') {
    const claw = (cx) => {
      const d =
        `M${cx} 49.6 L${cx} 54.4 M${cx} 54.4 L${cx - 5.4} 58.4 M${cx} 54.4 L${cx} 59.8 M${cx} 54.4 L${cx + 5.4} 58.4`
      return (
        `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>` +
        `<path d="${d}" fill="none" stroke="#FF9A3C" stroke-width="2.4" stroke-linecap="round"/>`
      )
    }
    left = claw(24)
    right = claw(40)
  } else if (kind === 'cat') {
    const paw = (cx) =>
      `<ellipse cx="${cx}" cy="55.6" rx="6.2" ry="4.3" fill="#FFF7EE" ${STROKE}/>` +
      `<path d="M${cx - 2.3} 57 v2.2M${cx + 2.3} 57 v2.2" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`
    left = paw(24)
    right = paw(40)
  } else if (kind === 'dog') {
    const paw = (cx) =>
      `<path d="M${cx - 6.6} 55.2 C${cx - 6.6} 49.4 ${cx + 6.6} 49.4 ${cx + 6.6} 55.2 C${cx + 6.6} 59.4 ${cx + 4} 60.4 ${cx + 2.6} 58.4 C${cx + 1.3} 60.4 ${cx - 1.3} 60.4 ${cx - 2.6} 58.4 C${cx - 4} 60.4 ${cx - 6.6} 59.4 ${cx - 6.6} 55.2Z" fill="${pal.dark}" ${STROKE}/>` +
      `<path d="M${cx - 2.6} 55 v3.2M${cx + 2.6} 55 v3.2" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`
    left = paw(24)
    right = paw(40)
  } else {
    const hoof = (cx) =>
      `<path d="M${cx - 6.4} 59.6 L${cx - 6.4} 55 C${cx - 6.4} 49.2 ${cx + 6.4} 49.2 ${cx + 6.4} 55 L${cx + 6.4} 59.6 L${cx + 1.9} 59.6 L${cx} 56.8 L${cx - 1.9} 59.6 Z" fill="${pal.dark}" ${STROKE}/>` +
      `<path d="M${cx - 4} 53.4 h8" fill="none" stroke="#FF7F9E" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>`
    left = hoof(24)
    right = hoof(40)
  }
  return part('foot-l', 24, 51, left) + part('foot-r', 40, 51, right)
}

function arms(dark) {
  return (
    part('arm-l', 14, 38, `<ellipse cx="10.5" cy="42" rx="4.8" ry="5.8" fill="${dark}" ${STROKE}/>`) +
    part('arm-r', 50, 38, `<ellipse cx="53.5" cy="42" rx="4.8" ry="5.8" fill="${dark}" ${STROKE}/>`)
  )
}

function ears(kind, pal, t) {
  if (kind === 'chick') {
    return (
      part('ear-l', 30, 16, `<path d="M29.6 16 C26.6 9 29 5.6 31.8 10.8 L32.6 16Z" fill="${t}" ${STROKE}/>`) +
      part('ear-r', 34, 16, `<path d="M34.6 16 C37.6 9.6 40.6 10.6 37.4 15.2 L35 16.4Z" fill="${t}" ${STROKE}/>`)
    )
  }
  if (kind === 'cat') {
    return (
      part(
        'ear-l',
        19,
        23,
        `<path d="M15 25 L14 9 L26.5 17Z" fill="${t}" ${STROKE}/><path d="M17.6 21 L17.2 13.4 L23 17.6Z" fill="#FF9DB5"/>`
      ) +
      part(
        'ear-r',
        45,
        23,
        `<path d="M49 25 L50 9 L37.5 17Z" fill="${t}" ${STROKE}/><path d="M46.4 21 L46.8 13.4 L41 17.6Z" fill="#FF9DB5"/>`
      )
    )
  }
  if (kind === 'dog') {
    // 垂耳：flop 让 pet.css 换成“向外飘”的关键帧
    return (
      part(
        'ear-l flop',
        17,
        19,
        `<path d="M17.5 17 C8 15.5 3.8 28 6.4 39 C8.4 45.5 15.8 44.5 16.6 37.5 C17.2 31 17.4 24 19 20.5Z" fill="${pal.dark}" ${STROKE}/>`
      ) +
      part(
        'ear-r flop',
        47,
        19,
        `<path d="M46.5 17 C56 15.5 60.2 28 57.6 39 C55.6 45.5 48.2 44.5 47.4 37.5 C46.8 31 46.6 24 45 20.5Z" fill="${pal.dark}" ${STROKE}/>`
      )
    )
  }
  return (
    part('ear-l', 19, 21, `<path d="M16 22.5 C12.5 14.5 14.5 8.5 19.5 11.5 L25 18Z" fill="${t}" ${STROKE}/>`) +
    part('ear-r', 45, 21, `<path d="M48 22.5 C51.5 14.5 49.5 8.5 44.5 11.5 L39 18Z" fill="${t}" ${STROKE}/>`)
  )
}

function face(kind, pal) {
  if (kind === 'chick') {
    return (
      eyesAt(30) +
      blushAt(38) +
      `<path d="M27.4 35.4 L36.6 35.4 L32 41.4Z" fill="#FF9A3C" ${STROKE}/>`
    )
  }
  if (kind === 'cat') {
    return (
      `<path d="M28 15.8v4M32 15.2v4.8M36 15.8v4" fill="none" ${STROKE}/>` +
      eyesAt(32) +
      blushAt(40) +
      `<path d="M30.2 36.8 L33.8 36.8 L32 39Z" fill="#FF8FA8" ${STROKE}/>` +
      `<path d="M32 39 C32 41.6 29 42.2 28.4 40.6M32 39 C32 41.6 35 42.2 35.6 40.6" fill="none" ${STROKE}/>`
    )
  }
  if (kind === 'dog') {
    return (
      `<ellipse cx="25" cy="30.6" rx="5.8" ry="6.4" fill="${pal.dark}" opacity=".42"/>` +
      eyesAt(30) +
      blushAt(38) +
      `<ellipse cx="32" cy="41.6" rx="10.4" ry="6.8" fill="#FFF3E2"/>` +
      `<ellipse cx="32" cy="38" rx="3.4" ry="2.6" fill="${INK}"/>` +
      `<path d="M32 40.6 C32 43.4 28.6 44 28 42.6M32 40.6 C32 43.4 35.4 44 36 42.6" fill="none" ${STROKE}/>` +
      `<path d="M30.2 43.8 h3.6 v2 a1.8 1.8 0 0 1 -3.6 0z" fill="#FF8FA8" ${STROKE}/>`
    )
  }
  return (
    eyesAt(31) +
    blushAt(40) +
    `<ellipse cx="32" cy="39.5" rx="8.6" ry="6" fill="#FF93AC" ${STROKE}/>` +
    `<ellipse cx="28.6" cy="39.5" rx="1.5" ry="2.1" fill="${INK}"/><ellipse cx="35.4" cy="39.5" rx="1.5" ry="2.1" fill="${INK}"/>`
  )
}

/** 小猫的胡须画在小手下面，举手时线条不会打架 */
function behind(kind) {
  if (kind !== 'cat') return ''
  return `<path d="M16 34.6 L9.6 33.6M16 37.6 L9.6 38.6M48 34.6 L54.4 33.6M48 37.6 L54.4 38.6" fill="none" ${STROKE}/>`
}

/**
 * 返回一个角色的全部部件（都是可信的静态标记，由 PetSvg 用 v-html 渲染）。
 * @param {string} kind  pig | chick | cat | dog
 * @param {number} tone  0..2，同一种动物的三个深浅色阶
 */
export function petParts(kind, tone = 0) {
  const pal = TONES[kind] || TONES.pig
  const t = pal.body[tone % pal.body.length]
  return {
    feet: feet(kind, pal),
    ears: ears(kind, pal, t),
    body: `<circle cx="32" cy="34" r="20" fill="${t}" ${STROKE}/>`,
    behind: behind(kind),
    arms: arms(pal.dark),
    face: face(kind, pal)
  }
}
