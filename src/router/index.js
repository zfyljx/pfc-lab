import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import GameView from '@/views/GameView.vue'
import { games } from '@/games/registry'

/**
 * 用 hash 路由：打包后的静态文件放在任何托管上都能直接访问，
 * 刷新页面也不会 404，不需要服务端改写规则。
 */
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/game/:id', name: 'game', component: GameView },
    // 兼容旧版深链：index.html#pig / #memory / #stroop / #reaction
    {
      path: '/:id',
      redirect: (to) =>
        games[to.params.id] ? { name: 'game', params: { id: to.params.id } } : { name: 'home' }
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'home' } }
  ],
  scrollBehavior(to, from, savedPosition) {
    // 回首页并要定位到某个区块时，交给 HomeView 自己滚
    if (to.name === 'home' && to.query.section) return false
    return savedPosition || { top: 0 }
  }
})

export default router
