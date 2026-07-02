<template>
  <transition name="modal">
    <div v-if="state.showDurationModal" class="fixed inset-0 flex items-center justify-center z-50 bg-black/50" @click.self="close">
      <div class="w-[360px] rounded-2xl p-6 bg-card border border-border-s shadow-2xl">
        <div class="flex items-center gap-2 mb-4">
          <div class="w-7 h-7 rounded-full flex items-center justify-center bg-cat-doc/15">
            <i class="fas fa-check text-xs text-cat-doc"></i>
          </div>
          <span class="text-sm font-semibold text-txt-1">完成待办</span>
        </div>
        <p class="text-xs mb-4 text-txt-2">
          「{{ state.completingTodo?.title }}」已完成，这件事大概花了多久？
        </p>
        <div class="flex gap-2 mb-5">
          <button v-for="d in [0.5, 1, 1.5, 2, 3]" :key="d" @click="state.durationInput = d"
            class="flex-1 py-2 rounded-lg text-xs font-medium transition-all duration-200"
            :class="state.durationInput === d ? 'bg-accent text-white' : 'bg-elevated/40 text-txt-2'">
            {{ d }}h
          </button>
        </div>
        <div class="flex justify-end gap-3">
          <button @click="close" class="px-4 py-2 rounded-lg text-xs font-medium text-txt-3">跳过</button>
          <button @click="confirm" class="px-5 py-2 rounded-lg text-xs font-medium bg-cat-doc text-white">
            <i class="fas fa-check mr-1"></i>确认完成
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { useStore } from '../composables/useStore'

const emit = defineEmits(['confirmComplete'])
const { state } = useStore()

function close() {
  state.showDurationModal = false
  state.completingTodo = null
}

function confirm() {
  emit('confirmComplete')
}
</script>
