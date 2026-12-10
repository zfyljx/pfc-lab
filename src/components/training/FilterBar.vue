<script setup>
/**
 * 能力筛选按钮组。
 *   <FilterBar :categories="categories" v-model="active" />
 */
defineProps({
  categories: { type: Array, required: true },
  modelValue: { type: String, required: true }
})

defineEmits(['update:modelValue'])
</script>

<template>
  <div class="filter-row" role="group" aria-label="按能力筛选训练">
    <button
      v-for="cat in categories"
      :key="cat.id"
      type="button"
      class="filter"
      :aria-pressed="String(cat.id === modelValue)"
      @click="$emit('update:modelValue', cat.id)"
    >
      {{ cat.label }}
    </button>
  </div>
</template>
