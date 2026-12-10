<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import HeroPreview from '@/components/home/HeroPreview.vue'
import TrainingList from '@/components/training/TrainingList.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import { useSectionScroll } from '@/composables/useSectionScroll'
import { trainings } from '@/data/trainings'

const route = useRoute()
const { scrollToSection } = useSectionScroll()
const howOpen = ref(false)

const steps = [
  { num: '01 / 选', title: '挑一块想练的', text: '注意力、记忆力、抑制力、反应速度，每次只练一件事。' },
  { num: '02 / 玩', title: '用一两分钟完成', text: '规则都在页面上，点开就能开始，不用提前准备。' },
  { num: '03 / 看', title: '看看这次的结果', text: '成绩记在本地，下次回来还能接着挑战自己。' }
]

// 从训练页点「训练清单」跳回来时，直接滚到清单
onMounted(() => {
  const section = route.query.section
  if (section) document.getElementById(String(section))?.scrollIntoView({ behavior: 'auto', block: 'start' })
})
</script>

<template>
  <div class="view">
    <div class="hero">
      <div class="hero-copy">
        <span class="eyebrow"><span class="beacon" aria-hidden="true"></span>前额叶日常训练 · 小游戏</span>
        <h1>给大脑一点<br />刚刚好的难度。</h1>
        <p class="hero-lead">
          <span>小大人，你已经很厉害了。</span><br>
          <span>上班累了吧，来摸鱼放松一下吧！</span>
        </p>
        <div class="hero-actions">
          <AppButton variant="primary" @click="scrollToSection('trainings')">选一个训练</AppButton>
          <AppButton variant="ghost" @click="howOpen = true">看看怎么玩</AppButton>
        </div>
        <p class="hero-foot"><span class="spark" aria-hidden="true">✦</span>每天五分钟，拒绝脑雾。</p>
      </div>

      <HeroPreview />
    </div>

    <TrainingList />

    <div id="steps" class="steps">
      <div v-for="step in steps" :key="step.num" class="step">
        <div class="step-num">{{ step.num }}</div>
        <h3>{{ step.title }}</h3>
        <p>{{ step.text }}</p>
      </div>
    </div>

    <p class="footer-note">脑泡泡实验室 · 把前额叶训练做成每天的小游戏</p>

    <!-- 玩法说明：复用通用弹窗 -->
    <AppDialog v-model:open="howOpen" title="怎么玩" description="每款训练 1–3 分钟，规则只有一句话。">
      <ul class="how-list">
        <li v-for="item in trainings" :key="item.id">
          <span class="how-tag">{{ item.tag }}</span>
          <div>
            <strong>{{ item.title }}</strong>
            <p>{{ item.rule }}</p>
          </div>
        </li>
      </ul>
      <template #actions>
        <AppButton variant="primary" size="sm" data-autofocus @click="howOpen = false">知道了</AppButton>
      </template>
    </AppDialog>
  </div>
</template>
