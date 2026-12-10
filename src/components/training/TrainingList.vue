<script setup>
import { computed, ref } from 'vue'
import FilterBar from './FilterBar.vue'
import TrainingCard from './TrainingCard.vue'
import { categories, trainings } from '@/data/trainings'

/** 首页的训练清单：能力筛选 + 卡片网格 */
const active = ref('all')

const visible = computed(() =>
  active.value === 'all' ? trainings : trainings.filter((item) => item.cat === active.value)
)
</script>

<template>
  <section id="trainings" class="trainings" aria-labelledby="trainings-title">
    <div class="page-head">
      <div>
        <h2 id="trainings-title">挑一个，开始练</h2>
        <p>每款训练 1–3 分钟，练完就能看到这次的成绩。</p>
      </div>
    </div>

    <FilterBar v-model="active" :categories="categories" />

    <div class="training-grid">
      <TrainingCard v-for="item in visible" :key="item.id" :item="item" />
    </div>
  </section>
</template>
