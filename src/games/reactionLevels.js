/**
 * 「闪电拍拍」的关卡配置。
 *
 * mode  玩法：
 *        single  单圈反应：一个圆圈随机亮起，拍一次，看反应时间（毫秒）
 *        nine    九宫连拍：九个泡泡随机亮一个，共十轮，看平均反应时间
 *        rapid   三十秒速点：两个小球，点中后换位置，30 秒内点多少个
 *
 * 想加一档：在这里加一条即可，LevelPicker 和「下一关」会自动接上。
 */
export const REACTION_LEVELS = {
  single: {
    label: '轻松',
    mode: 'single'
  },
  nine: {
    label: '进阶',
    mode: 'nine'
  },
  rapid: {
    label: '挑战',
    mode: 'rapid',
    seconds: 30,
    /** 三个可选的球直径（px） */
    sizes: [
      { label: '大', value: 96 },
      { label: '中', value: 72 },
      { label: '小', value: 52 }
    ]
  }
}
