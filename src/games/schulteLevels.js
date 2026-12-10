/**
 * 「舒尔特训练」的关卡配置。
 *
 * 玩法：数字块随机排布，从 1 开始按顺序一直点到最后一个。
 *
 * mode  排布方式：
 *        grid   整齐方阵
 *        disc   不规则的数字块拼成一个圆盘（Voronoi 拼块，块数会按棋盘大小自动取 49 / 36 / 25）
 *        float  方阵不变，但每个块都在不停飘动
 * count 一共几个数字（从 1 点到 count）；disc 关的 count 是上限，窄屏会自动减到 36 或 25
 * cols  排布时参考的列数（disc / float 也会用到）
 *
 * 想加一档：在这里加一条即可，LevelPicker 会自动多出一个按钮，
 * 「下一关」也会按这里的书写顺序自动接上。
 */
export const SCHULTE_LEVELS = {
  grid: {
    label: '整齐方阵',
    mode: 'grid',
    count: 25,
    cols: 5
  },
  disc: {
    label: '不规则圆盘',
    mode: 'disc',
    count: 49,
    cols: 5
  },
  float: {
    label: '悬浮飘动',
    mode: 'float',
    count: 25,
    cols: 5
  }
}
