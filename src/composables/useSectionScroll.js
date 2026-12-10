import { useRoute, useRouter } from 'vue-router'

/**
 * 滚动到首页的某个区块（例如训练清单）。
 * 如果当前不在首页，会先跳回首页，再由 HomeView 负责滚动。
 */
export function useSectionScroll() {
  const route = useRoute()
  const router = useRouter()

  function scrollToSection(id) {
    if (route.name !== 'home') {
      router.push({ name: 'home', query: { section: id } })
      return
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return { scrollToSection }
}
