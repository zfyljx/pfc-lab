import { games } from '@/games/registry'

/** 能力筛选按钮 */
export const categories = [
  { id: 'all', label: '全部' },
  { id: 'attention', label: '注意力' },
  { id: 'memory', label: '记忆力' },
  { id: 'control', label: '抑制力' },
  { id: 'speed', label: '反应力' }
]

/**
 * 首页训练清单。
 * title / tag 来自训练注册表（games），这里只写展示用的信息：
 *   cat   属于哪项能力（对应上面的筛选）
 *   tint  插画区底色
 *   art   插画类型，对应 TrainingArt.vue 里的分支
 * 六张卡片等宽（PC 上 2 列 × 3 行），所以不再需要 size 字段。
 */
export const trainings = [
  {
    id: 'pig',
    cat: 'attention',
    tint: '#E9F5D9',
    kind: '注意力 · 视觉搜索',
    desc: '一大群小动物都在跳，只有一只使劲往上够、脚却还踩在垫子上。倒计时结束前把它找出来。',
    meta: '约 20 秒 · 六档难度',
    rule: '起跳时机和位置都是随机的。盯住脚：只有没跳起来的那只脚始终踩在垫子上。前四关全场是同一种动物，「挑战」起四个动物混着来；「高手」「大师」和终极关要找两只。',
    art: 'pets'
  },
  {
    id: 'memory',
    cat: 'memory',
    tint: '#E4F3FB',
    kind: '工作记忆 · 数字',
    desc: '看一遍数字，再按顺序点出来。四轮，一次比一次长。下次记验证码不要出错了哦。',
    meta: '约 2 分钟',
    rule: '先看 3 秒记住一串数字，再按顺序点出来。三轮分别是 4、5、6、8 位。',
    art: 'digits'
  },
  {
    id: 'stroop',
    cat: 'control',
    tint: '#EFE9FF',
    kind: '抑制控制 · 干扰',
    desc: '字写着“粉色”，字却是紫色的。别读字，点字本身的颜色。',
    meta: '45 秒 · 12 题',
    rule: '别读字，看字是什么颜色，然后点对应的颜色按钮。共 12 题。',
    art: 'stroop'
  },
  {
    id: 'reaction',
    cat: 'speed',
    tint: '#FFF2D2',
    kind: '反应速度 · 视觉',
    desc: '九个泡泡里会随机亮起一个。亮了就拍，看看十轮平均多快。',
    meta: '约 40 秒 · 10 轮',
    rule: '九个泡泡里会随机亮起一个，亮了就拍它。抢跑会被记成一次慢反应。',
    art: 'bolt'
  },
  {
    id: 'tracking',
    cat: 'attention',
    tint: '#E4F3FB',
    kind: '注意力 · 视觉跟踪',
    desc: '先记住圈出来的小球，它们会混进一群球里乱飞。停下来后，把它们找出来。',
    meta: '约 20 秒 · 两档难度',
    rule: '圈出目标小球 → 所有球一起乱飞 → 停下来后点出目标。球停下时两两不重叠，点哪个都清清楚楚。',
    art: 'tracking'
  },
  {
    id: 'schulte',
    cat: 'attention',
    tint: '#EFE9FF',
    kind: '注意力 · 视觉搜索',
    desc: '数字随机排开，从 1 一路点到最后一个。眼睛放在中心，用余光扫。',
    meta: '约 30 秒 · 三档难度',
    rule: '按 1 到 25 的顺序依次点击。方阵、不规则圆盘、悬浮飘动三种排布，点第一个数字才开始计时。',
    art: 'schulte'
  }
].map((item) => ({ ...item, ...games[item.id] }))
