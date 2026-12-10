<script setup>
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

/**
 * 通用弹窗：成绩弹窗、玩法说明、以及以后任何需要打断用户的提示都复用它。
 *
 *   <AppDialog v-model:open="open" title="标题" description="说明">
 *     <template #badge>…</template>   标题上方的小徽章（可选）
 *     正文
 *     <template #actions>…</template> 底部按钮区（可选）
 *   </AppDialog>
 *
 * 自带：Teleport 到 body、Esc 关闭、点击遮罩关闭、Tab 焦点圈在弹窗内、
 * 打开时自动聚焦 [data-autofocus] 元素、关闭后把焦点还给原来的位置、锁定背景滚动。
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  closeOnBackdrop: { type: Boolean, default: true }
})

const emit = defineEmits(['update:open', 'close'])

const titleId = useId()
const descId = useId()
const panel = ref(null)
let restoreFocus = null

function close() {
  emit('update:open', false)
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusables = panel.value.querySelectorAll(
    'button:not([disabled]),[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'
  )
  if (!focusables.length) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function unlock() {
  document.removeEventListener('keydown', onKeydown, true)
  document.body.style.overflow = ''
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      restoreFocus = document.activeElement
      document.addEventListener('keydown', onKeydown, true)
      document.body.style.overflow = 'hidden'
      await nextTick()
      const target = panel.value?.querySelector('[data-autofocus]') || panel.value
      target?.focus?.()
    } else {
      unlock()
      restoreFocus?.focus?.()
      restoreFocus = null
    }
  }
)

onBeforeUnmount(unlock)
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="open" class="app-dialog-backdrop" @click.self="closeOnBackdrop && close()">
        <div
          ref="panel"
          class="app-dialog"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="description ? descId : undefined"
          tabindex="-1"
        >
          <slot name="badge" />
          <h3 :id="titleId">{{ title }}</h3>
          <p v-if="description" :id="descId">{{ description }}</p>
          <slot />
          <div v-if="$slots.actions" class="dialog-actions">
            <slot name="actions" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
