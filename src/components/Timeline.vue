<template>
  <div class="flex-1 flex flex-col min-w-0">
    <!-- Time Scale Header -->
    <div class="flex mb-2 flex-shrink-0">
      <div class="w-[72px] flex-shrink-0"></div>
      <div class="flex-1 relative h-5">
        <span v-for="h in HOURS" :key="h"
          class="absolute text-[10px] font-mono text-txt-3"
          :style="{ left: timeToPercent(h, 0) + '%', transform: 'translateX(-50%)' }">
          {{ formatHour(h) }}
        </span>
      </div>
    </div>

    <!-- Timeline Rows -->
    <div class="flex-1 flex flex-col gap-[6px] overflow-y-auto pr-1">
      <div v-for="day in weekDates" :key="day.dateISO"
        :data-date="day.dateISO"
        class="timeline-row flex"
        :class="{
          expanded: state.hoveredDay === day.dateISO,
          dimmed: state.hoveredDay && state.hoveredDay !== day.dateISO,
          'highlight-pulse': state.highlightRow === day.dateISO,
        }"
        :style="{
          height: state.hoveredDay === day.dateISO ? '88px' : '40px',
          background: state.hoveredDay === day.dateISO ? 'rgba(55,65,81,0.8)' : 'rgba(55,65,81,0.25)',
        }"
        @mouseenter="state.hoveredDay = day.dateISO"
        @mouseleave="state.hoveredDay = null">

        <!-- Date Label -->
        <div class="w-[72px] flex-shrink-0 flex flex-col items-center justify-center border-r border-border-s">
          <span class="text-[10px] font-medium" :class="day.isToday ? 'text-accent' : 'text-txt-3'">{{ day.weekday }}</span>
          <span class="text-sm font-semibold font-mono" :class="day.isToday ? 'text-accent' : 'text-txt-2'">{{ day.dayNum }}</span>
          <div v-if="day.isToday" class="w-1 h-1 rounded-full mt-0.5 bg-accent"></div>
        </div>

        <!-- Task Blocks -->
        <div class="flex-1 relative timeline-grid" style="margin: 4px 0;">
          <div v-for="task in getTasksForDate(day.dateISO)" :key="task.id"
            class="task-block flex items-center"
            :class="{ 'new-arrival': task.isNew }"
            :style="taskBlockStyle(task, state.hoveredDay === day.dateISO)"
            @click.stop="$emit('selectTask', task)">
            <div class="task-label flex items-center gap-1.5 px-2 w-full h-full">
              <span class="text-[11px] font-medium truncate text-white/90">{{ task.title }}</span>
              <span class="text-[9px] font-mono flex-shrink-0 text-white/50">{{ formatTime(task.start_h, task.start_m) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div class="flex items-center gap-4 mt-3 flex-shrink-0">
      <div v-for="cat in CATEGORIES" :key="cat.key" class="flex items-center gap-1.5">
        <div class="w-2.5 h-2.5 rounded-sm" :style="{ background: cat.color }"></div>
        <span class="text-[10px] text-txt-3">{{ cat.label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useStore } from '../composables/useStore'

const emit = defineEmits(['selectTask'])
const { state, CATEGORIES, HOURS, weekDates, getTasksForDate, formatTime, formatHour, timeToPercent, getCategoryColor } = useStore()

function taskBlockStyle(task, expanded) {
  const left = timeToPercent(task.start_h, task.start_m)
  const width = timeToPercent(task.end_h, task.end_m) - left
  const color = getCategoryColor(task.category)
  return {
    left: left + '%',
    width: Math.max(width, 0.5) + '%',
    top: expanded ? '6px' : '8px',
    bottom: expanded ? '6px' : '8px',
    background: `linear-gradient(135deg, ${color}CC, ${color}99)`,
    borderLeft: `3px solid ${color}`,
  }
}
</script>
