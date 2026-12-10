/**
 * 「谁没跳起来」的难度配置。
 * 难度提升靠三件事：数量变多、要找的目标变多、跳得更快时间更短。
 *
 * variety  一局里出现几种动物：
 *          1 = 全场都是同一种（随机挑一种）
 *          4 = 四个动物随机混着来
 * targets  这一局要找出几只“没跳起来”的
 * seconds  倒计时秒数；null = 不限时（改用正计时）
 * cell     固定格子边长；配合 virtual 走虚拟滚动（只渲染视口内的格子）
 * virtual  true = 格子数太多，整块方格放进可滚动容器里按需渲染
 *
 * 想加一档难度：在这里加一条即可，LevelPicker 会自动多出一个按钮，
 * 「下一关」按钮也会按这里的书写顺序自动接上。
 */
export const PIG_LEVELS = {
  easy: {
    label: '轻松',
    cols: 6,
    rows: 6,
    seconds: 26,
    variety: 1,
    targets: 1,
    period: 1.75,
    jitter: 0.12
  },
  normal: {
    label: '进阶',
    cols: 8,
    rows: 8,
    seconds: 22,
    variety: 1,
    targets: 1,
    period: 1.5,
    jitter: 0.22
  },
  hard: {
    label: '挑战',
    cols: 9,
    rows: 10,
    seconds: 28,
    variety: 1,
    targets: 2,
    period: 1.5,
    jitter: 0.22
  },
  expert: {
    label: '高手',
    cols: 10,
    rows: 11,
    seconds: 32,
    variety: 1,
    targets: 2,
    period: 1.42,
    jitter: 0.26
  },
  master: {
    label: '大师',
    cols: 10,
    rows: 12,
    seconds: 48,
    variety: 4,
    targets: 2,
    period: 1.3,
    jitter: 0.32
  },
  ultimate: {
    label: '究极无敌大爆炸添堵版',
    cols: 100,
    rows: 100,
    seconds: null,
    variety: 4,
    targets: 2,
    period: 1.5,
    jitter: 0.3,
    cell: 64,
    virtual: true
  }
}
