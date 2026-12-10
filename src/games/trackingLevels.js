/**
 * 「视觉跟踪」的关卡配置。
 *
 * 玩法：先圈出目标小球 → 所有球一起乱飞 → 停下来后把刚才圈出的球点出来。
 *
 * balls    场上一共几个球
 * targets  要跟踪（圈出）几个球
 * seconds  乱飞多久
 * speed    平均飞行速度（像素/秒）
 * cue      圈出目标后停留几秒再开始飞
 *
 * 想加一档：在这里加一条即可，LevelPicker 会自动多出一个按钮，
 * 「下一关」也会按这里的书写顺序自动接上。
 */
export const TRACKING_LEVELS = {
  easy: {
    label: '轻松',
    balls: 10,
    targets: 1,
    seconds: 6,
    speed: 150,
    cue: 3
  },
  normal: {
    label: '进阶',
    balls: 18,
    targets: 1,
    seconds: 12,
    speed: 160,
    cue: 3
  },
  hard: {
    label: '挑战',
    balls: 16,
    targets: 2,
    seconds: 8,
    speed: 185,
    cue: 3
  },
  expert: {
    label: '高手',
    balls: 24,
    targets: 2,
    seconds: 8,
    speed: 200,
    cue: 3
  }

}
