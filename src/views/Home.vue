<template>
  <div class="h-screen flex" style="background: radial-gradient(ellipse at 15% 10%, rgba(129,140,248,0.08) 0%, transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(168,85,247,0.05) 0%, transparent 55%), var(--color-deep);">

    <!-- Left Rail -->
    <div class="w-[52px] flex-shrink-0 flex flex-col items-center py-4 border-r border-border-s bg-base/60">
      <div class="w-9 h-9 rounded-lg flex items-center justify-center mb-6 bg-gradient-to-br from-accent to-purple-500">
        <i class="fas fa-clock text-white text-sm"></i>
      </div>
      <div class="flex flex-col gap-1 w-full px-2">
        <div class="rail-item active w-full h-9 rounded-lg flex items-center justify-center cursor-pointer" title="时间轴">
          <i class="fas fa-grip-lines text-sm"></i>
        </div>
        <div class="rail-item w-full h-9 rounded-lg flex items-center justify-center cursor-pointer text-txt-3" title="待办">
          <i class="fas fa-check-circle text-sm"></i>
        </div>
      </div>
      <div class="mt-auto">
        <div class="rail-item w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer text-txt-3" title="设置">
          <i class="fas fa-cog text-xs"></i>
        </div>
      </div>
    </div>

    <!-- Main Workspace -->
    <div class="flex-1 flex flex-col min-w-0">

      <!-- Header -->
      <header class="h-[56px] flex-shrink-0 flex items-center justify-between px-6 border-b border-border-s bg-base/40">
        <div class="flex items-center gap-3">
          <span class="text-lg font-semibold tracking-tight">TimeSlice</span>
          <span class="text-xs px-2 py-0.5 rounded-full font-medium bg-accent/20 text-accent">V2.0</span>
        </div>
        <div class="flex items-center gap-2">
          <button @click="changeWeek(-1)" class="week-nav-btn w-8 h-8 rounded-lg flex items-center justify-center text-txt-2">
            <i class="fas fa-chevron-left text-xs"></i>
          </button>
          <span class="text-sm font-medium px-3 py-1 rounded-lg min-w-[180px] text-center bg-elevated/30 text-txt-1">
            {{ weekLabel }}
          </span>
          <button @click="changeWeek(1)" class="week-nav-btn w-8 h-8 rounded-lg flex items-center justify-center text-txt-2">
            <i class="fas fa-chevron-right text-xs"></i>
          </button>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-xs text-txt-3">{{ todayStr }}</span>
          <button @click="handleLogout" class="text-xs text-txt-3 hover:text-cat-issue transition-colors">退出</button>
        </div>
      </header>

      <!-- Content Area -->
      <div class="flex-1 flex min-h-0">

        <!-- Left: Timeline -->
        <div class="flex-1 flex flex-col p-5 min-w-0">
          <StatsBar />
          <Timeline @selectTask="selectTask" />
        </div>

        <!-- Right: Todo / Detail Panel -->
        <div class="w-[300px] flex-shrink-0 border-l border-border-s bg-base/30">
          <transition name="detail-panel">
            <DetailPanel v-if="state.selectedTask" :task="state.selectedTask"
              @close="state.selectedTask = null"
              @saved="state.selectedTask = null"
              @deleted="state.selectedTask = null" />
          </transition>
          <TodoPanel v-if="!state.selectedTask"
            @completeTodo="openDurationModal" />
        </div>
      </div>

      <!-- Bottom: AI Input -->
      <AiInput @flyToTimeline="flyToTimeline" />
    </div>

    <!-- Modals -->
    <DurationModal @confirmComplete="confirmComplete" />
    <Toast />
  </div>
</template>

<script setup>
import { onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useStore } from '../composables/useStore'
import StatsBar from '../components/StatsBar.vue'
import Timeline from '../components/Timeline.vue'
import TodoPanel from '../components/TodoPanel.vue'
import DetailPanel from '../components/DetailPanel.vue'
import AiInput from '../components/AiInput.vue'
import DurationModal from '../components/DurationModal.vue'
import Toast from '../components/Toast.vue'

const router = useRouter()
const { state, weekLabel, changeWeek, createTask, completeTodo, getCategoryColor, timeToPercent, showToast, fetchTasks, fetchTodos } = useStore()

const now = new Date()
const todayStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`

onMounted(async () => {
  await Promise.all([fetchTasks(), fetchTodos()])
})

function selectTask(task) {
  state.selectedTask = { ...task }
}

function openDurationModal(todo) {
  state.completingTodo = todo
  state.durationInput = 1
  state.showDurationModal = true
}

async function confirmComplete() {
  const todo = state.completingTodo
  if (!todo) return

  const dur = state.durationInput
  const curH = new Date().getHours()
  const startH = Math.max(8, curH - Math.ceil(dur))
  const endH = startH + Math.floor(dur)
  const endM = Math.round((dur % 1) * 60)
  const todayISO = new Date().toISOString().split('T')[0]

  const task = await createTask({
    title: todo.title,
    start_h: startH, start_m: 0,
    end_h: endH, end_m: endM,
    category: 'other', date: todayISO,
  })

  await completeTodo(todo)

  state.showDurationModal = false
  state.completingTodo = null

  if (task) {
    task.isNew = true
    nextTick(() => flyToTimeline(task))
    setTimeout(() => { task.isNew = false }, 600)
  }
}

function flyToTimeline(task) {
  const targetRow = document.querySelector(`[data-date="${task.date}"]`)
  if (!targetRow) { showToast('事项已记录', 'success'); return }

  const rowRect = targetRow.getBoundingClientRect()
  const gridEl = targetRow.querySelector('.timeline-grid')
  const gridRect = gridEl ? gridEl.getBoundingClientRect() : rowRect
  const percent = timeToPercent(task.start_h, task.start_m) / 100
  const targetX = gridRect.left + gridRect.width * percent
  const targetY = rowRect.top + rowRect.height / 2

  const sourceX = window.innerWidth / 2
  const sourceY = window.innerHeight - 60
  const color = getCategoryColor(task.category)

  const flyEl = document.createElement('div')
  flyEl.className = 'fly-dot'
  flyEl.innerHTML = `<div class="fly-dot-inner" style="background: ${color}; color: ${color};"></div>`
  flyEl.style.left = sourceX + 'px'
  flyEl.style.top = sourceY + 'px'
  document.body.appendChild(flyEl)

  for (let i = 0; i < 3; i++) {
    setTimeout(() => {
      const trail = document.createElement('div')
      trail.className = 'fly-trail'
      trail.style.left = (sourceX + (targetX - sourceX) * (i * 0.15)) + 'px'
      trail.style.top = (sourceY + (targetY - sourceY) * (i * 0.15)) + 'px'
      trail.style.background = color
      document.body.appendChild(trail)
      setTimeout(() => trail.remove(), 600)
    }, i * 120)
  }

  requestAnimationFrame(() => {
    flyEl.style.left = targetX + 'px'
    flyEl.style.top = targetY + 'px'
    flyEl.style.transform = 'scale(0.6)'
    flyEl.style.opacity = '0.7'
  })

  setTimeout(() => {
    flyEl.remove()
    state.highlightRow = task.date
    state.hoveredDay = task.date
    setTimeout(() => { state.highlightRow = null; state.hoveredDay = null }, 1500)
    showToast('事项已记录', 'success')
  }, 750)
}

async function handleLogout() {
  await supabase.auth.signOut()
  router.push('/login')
}
</script>
