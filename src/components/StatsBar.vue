<template>
  <div class="flex gap-3 mb-4 flex-shrink-0">
    <div class="stat-card flex-1 rounded-xl px-4 py-3 bg-card/40 border border-border-s/30">
      <div class="flex items-center gap-2 mb-2">
        <div class="w-6 h-6 rounded-lg flex items-center justify-center bg-accent/15">
          <i class="fas fa-list-check text-[10px] text-accent"></i>
        </div>
        <span class="text-[10px] font-medium text-txt-3">今日事项</span>
      </div>
      <div class="flex items-baseline gap-1">
        <span class="text-xl font-bold text-txt-1">{{ todayData.taskCount }}</span>
        <span class="text-[10px] text-txt-3">项</span>
      </div>
    </div>

    <div class="stat-card flex-1 rounded-xl px-4 py-3 bg-card/40 border border-border-s/30">
      <div class="flex items-center gap-2 mb-2">
        <div class="w-6 h-6 rounded-lg flex items-center justify-center bg-cat-doc/15">
          <i class="fas fa-clock text-[10px] text-cat-doc"></i>
        </div>
        <span class="text-[10px] font-medium text-txt-3">总时长</span>
      </div>
      <div class="flex items-baseline gap-1">
        <span class="text-xl font-bold text-txt-1">{{ todayData.totalHours }}</span>
        <span class="text-[10px] text-txt-3">小时</span>
      </div>
    </div>

    <div class="stat-card flex-[1.5] rounded-xl px-4 py-3 bg-card/40 border border-border-s/30">
      <div class="flex items-center gap-2 mb-2">
        <div class="w-6 h-6 rounded-lg flex items-center justify-center bg-cat-comm/15">
          <i class="fas fa-chart-pie text-[10px] text-cat-comm"></i>
        </div>
        <span class="text-[10px] font-medium text-txt-3">时间分布</span>
      </div>
      <div class="flex gap-2 items-center">
        <div v-for="cat in todayData.categoryBreakdown" :key="cat.key" class="flex-1">
          <div class="stat-bar mb-1">
            <div class="stat-bar-fill" :style="{ width: cat.percent + '%', background: cat.color }"></div>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-[9px] text-txt-3">{{ cat.label }}</span>
            <span class="text-[9px] font-mono text-txt-3">{{ cat.percent }}%</span>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-card flex-1 rounded-xl px-4 py-3 bg-card/40 border border-border-s/30">
      <div class="flex items-center gap-2 mb-2">
        <div class="w-6 h-6 rounded-lg flex items-center justify-center bg-cat-issue/15">
          <i class="fas fa-thumbtack text-[10px] text-cat-issue"></i>
        </div>
        <span class="text-[10px] font-medium text-txt-3">待办</span>
      </div>
      <div class="flex items-baseline gap-1">
        <span class="text-xl font-bold text-txt-1">{{ pendingTodoCount }}</span>
        <span class="text-[10px] text-txt-3">项</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useStore } from '../composables/useStore'
const { todayData, pendingTodoCount } = useStore()
</script>
