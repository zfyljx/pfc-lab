<script setup>
import AppDialog from './AppDialog.vue'
import AppButton from './AppButton.vue'

/**
 * 成绩弹窗：所有训练结束都复用它。
 * result 结构见 games/registry.js 里的约定：
 *   { win, title, desc, stars, score }
 * nextLabel 不为空时（还有更高一档难度，且本次成功）会多出一个「下一关」按钮。
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  result: { type: Object, default: null },
  /** 下一关的名字，例如「挑战」；没有下一关就传空 */
  nextLabel: { type: String, default: '' }
})

defineEmits(['update:open', 'again', 'list', 'next'])

const stars = () => '★'.repeat(props.result?.stars ?? 0) + '☆'.repeat(3 - (props.result?.stars ?? 0))
const showNext = () => Boolean(props.nextLabel) && Boolean(props.result?.win)
</script>

<template>
  <AppDialog
    :open="open"
    :title="result?.title || ''"
    :description="result?.desc || ''"
    @update:open="$emit('update:open', $event)"
  >
    <template #badge>
      <div class="result-badge" :class="{ lose: !result?.win }" aria-hidden="true">
        {{ result?.win ? '★' : '↻' }}
      </div>
    </template>

    <div class="result-stars" :aria-label="`本次评价 ${result?.stars ?? 0} 星，共 3 星`">{{ stars() }}</div>
    <p class="result-score mono">{{ result?.score }}</p>

    <template #actions>
      <AppButton variant="primary" size="sm" :data-autofocus="showNext() ? undefined : ''" @click="$emit('again')">
        再来一次
      </AppButton>
      <AppButton v-if="showNext()" variant="lime" size="sm" data-autofocus @click="$emit('next')">
        下一关 · {{ nextLabel }}
      </AppButton>
      <AppButton variant="ghost" size="sm" @click="$emit('list')">换个训练</AppButton>
    </template>
  </AppDialog>
</template>
