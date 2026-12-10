<script setup>
/**
 * 分段选择器：难度、模式这类“几个里选一个”的按钮组。
 *   <LevelPicker :levels="levels" v-model="level" label="难度" />
 * levels 形如 { easy: { label: '轻松' }, normal: { label: '进阶' } }
 */
defineProps({
  levels: { type: Object, required: true },
  modelValue: { type: String, required: true },
  label: { type: String, default: '难度' }
})

defineEmits(['update:modelValue'])
</script>

<template>
  <div class="level-row" role="group" :aria-label="label">
    <span>{{ label }}</span>
    <button
      v-for="(cfg, id) in levels"
      :key="id"
      type="button"
      class="level"
      :aria-pressed="String(id === modelValue)"
      @click="$emit('update:modelValue', id)"
    >
      {{ cfg.label }}
    </button>
  </div>
</template>
