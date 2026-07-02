<template>
  <transition name="toast">
    <div v-if="state.toast.show"
      class="fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium"
      :class="{
        'bg-cat-doc/15 text-cat-doc border border-cat-doc/25': state.toast.type === 'success',
        'bg-cat-issue/15 text-cat-issue border border-cat-issue/25': state.toast.type === 'error',
        'bg-accent/15 text-accent border border-accent/25': state.toast.type === 'info',
      }">
      <i :class="state.toast.type === 'success' ? 'fas fa-check-circle' : state.toast.type === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-info-circle'"></i>
      {{ state.toast.msg }}
    </div>
  </transition>
</template>

<script setup>
import { useStore } from '../composables/useStore'
const { state } = useStore()
</script>
