// 四个小动物角色的定义。新增角色只需要在这里加一条 + 在 petParts.js 里补一组形状。

export const INK = '#1D3438'

/** 统一的描边属性（粗描边是这个站的视觉语言） */
export const STROKE = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`

/** 每种动物三个深浅色阶 + 一个深色（耳朵、小手、小脚用） */
export const TONES = {
  pig: { body: ['#FFC7D6', '#FFB8CA', '#FFD5E0'], dark: '#FF9DB6' },
  chick: { body: ['#FFE27A', '#FFD95C', '#FFEB9E'], dark: '#FFC63D' },
  cat: { body: ['#FFD6B0', '#FFC89C', '#FFE4CC'], dark: '#F5B183' },
  dog: { body: ['#F3C99E', '#EBB987', '#F8D9B8'], dark: '#C98B5E' }
}

export const ANIMALS = [
  { id: 'pig', name: '小猪' },
  { id: 'chick', name: '小鸡' },
  { id: 'cat', name: '小猫' },
  { id: 'dog', name: '小狗' }
]

export const ANIMAL_IDS = ANIMALS.map((a) => a.id)

export const ANIMAL_NAMES = Object.fromEntries(ANIMALS.map((a) => [a.id, a.name]))
