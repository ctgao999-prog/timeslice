<template>
  <div class="ai-input-area flex-shrink-0 px-5 pb-3 pt-3" :class="{ 'state-parsed': state.inputState === 'parsed' }">
    <div class="max-w-[640px] mx-auto" ref="inputRef">

      <!-- State 1: Input -->
      <template v-if="state.inputState === 'input'">
        <div class="flex items-center gap-2 px-4 pt-3 pb-1.5">
          <div class="w-4 h-4 rounded flex items-center justify-center bg-gradient-to-br from-accent to-purple-500">
            <i class="fas fa-wand-magic-sparkles text-[8px] text-white"></i>
          </div>
          <span class="text-[11px] font-semibold text-accent">AI 智能识别</span>
          <span class="text-[10px] text-txt-3">输入你做了什么，AI 自动解析</span>
        </div>
        <div class="px-4 pb-1.5">
          <textarea v-model="state.inputText" @keydown.enter.exact.prevent="startParsing"
            rows="2" placeholder="记录你做了什么… 例如：下午2点到4点写了PRD文档"
            class="w-full bg-transparent text-sm outline-none resize-none placeholder-gray-600 leading-relaxed text-txt-1"
            style="min-height: 48px;"></textarea>
        </div>
        <div class="flex items-center justify-between px-4 py-2 border-t border-border-s/30">
          <button class="w-7 h-7 rounded-md flex items-center justify-center text-txt-3 hover:bg-elevated/40 transition-all">
            <i class="fas fa-microphone text-xs"></i>
          </button>
          <button @click="startParsing"
            class="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200"
            :class="state.inputText.trim()
              ? 'bg-gradient-to-r from-accent to-purple-500 text-white shadow-lg shadow-accent/30'
              : 'bg-elevated/40 text-txt-3'">
            <i class="fas fa-wand-magic-sparkles text-[9px]"></i>
            AI 识别
          </button>
        </div>
      </template>

      <!-- State 2: Loading -->
      <template v-if="state.inputState === 'loading'">
        <div class="relative">
          <div class="scanning-line"></div>
          <div class="flex items-center gap-2 px-4 pt-3 pb-1.5">
            <div class="w-4 h-4 rounded flex items-center justify-center bg-gradient-to-br from-accent to-purple-500">
              <i class="fas fa-wand-magic-sparkles text-[8px] text-white"></i>
            </div>
            <span class="text-[11px] font-semibold text-accent">AI 正在解析…</span>
          </div>
          <div class="px-4 pb-3">
            <p class="text-sm text-txt-2 opacity-60">{{ state.inputText }}</p>
          </div>
          <div class="flex items-center justify-center py-3 border-t border-border-s/30">
            <div class="flex items-center gap-2">
              <div class="flex gap-1">
                <div class="w-1.5 h-1.5 rounded-full bg-accent" style="animation: pulse 1s ease infinite;"></div>
                <div class="w-1.5 h-1.5 rounded-full bg-accent" style="animation: pulse 1s ease 0.2s infinite;"></div>
                <div class="w-1.5 h-1.5 rounded-full bg-accent" style="animation: pulse 1s ease 0.4s infinite;"></div>
              </div>
              <span class="text-[10px] text-txt-3">解析时间、分类、标题</span>
            </div>
          </div>
        </div>
      </template>

      <!-- State 3: Parsed -->
      <template v-if="state.inputState === 'parsed'">
        <div class="flex items-center gap-2 px-4 pt-3 pb-2">
          <div class="w-4 h-4 rounded flex items-center justify-center bg-cat-doc/20">
            <i class="fas fa-check text-[8px] text-cat-doc"></i>
          </div>
          <span class="text-[11px] font-semibold text-cat-doc">AI 已解析</span>
          <button @click="cancelParsed" class="ml-auto text-[10px] text-txt-3 hover:text-txt-1 transition-colors">
            <i class="fas fa-arrow-left mr-1"></i>重新输入
          </button>
        </div>
        <div class="px-4 pb-2 space-y-2.5">
          <div>
            <label class="text-[9px] font-medium uppercase tracking-wider block mb-1 text-txt-3">标题</label>
            <input v-model="state.parsedResult.title"
              class="w-full bg-transparent text-sm font-medium outline-none pb-1 border-b border-border-s text-txt-1 focus:border-accent transition-colors">
          </div>
          <div class="flex gap-3">
            <div class="flex-1">
              <label class="text-[9px] font-medium uppercase tracking-wider block mb-1 text-txt-3">开始</label>
              <input v-model="state.parsedResult.startTime" @blur="validateTime('start')"
                placeholder="09:00"
                class="w-full bg-transparent text-xs font-mono outline-none pb-1 border-b text-txt-1 focus:border-accent transition-colors"
                :class="state.parsedResult.startTimeError ? 'border-cat-issue' : 'border-border-s'">
              <p v-if="state.parsedResult.startTimeError" class="text-[9px] mt-0.5 text-cat-issue">{{ state.parsedResult.startTimeError }}</p>
            </div>
            <div class="flex-1">
              <label class="text-[9px] font-medium uppercase tracking-wider block mb-1 text-txt-3">结束</label>
              <input v-model="state.parsedResult.endTime" @blur="validateTime('end')"
                placeholder="10:00"
                class="w-full bg-transparent text-xs font-mono outline-none pb-1 border-b text-txt-1 focus:border-accent transition-colors"
                :class="state.parsedResult.endTimeError ? 'border-cat-issue' : 'border-border-s'">
              <p v-if="state.parsedResult.endTimeError" class="text-[9px] mt-0.5 text-cat-issue">{{ state.parsedResult.endTimeError }}</p>
            </div>
            <div class="flex-1">
              <label class="text-[9px] font-medium uppercase tracking-wider block mb-1 text-txt-3">日期</label>
              <select v-model="state.parsedResult.date"
                class="w-full bg-card text-xs outline-none pb-1 border-b border-border-s text-txt-1 cursor-pointer">
                <option v-for="day in weekDates" :key="day.dateISO" :value="day.dateISO">
                  {{ day.date }} {{ day.weekday }}
                </option>
              </select>
            </div>
          </div>
          <div>
            <label class="text-[9px] font-medium uppercase tracking-wider block mb-1.5 text-txt-3">分类</label>
            <div class="flex gap-1.5 flex-wrap">
              <button v-for="cat in CATEGORIES" :key="cat.key"
                @click="state.parsedResult.category = cat.key"
                class="cat-btn px-2.5 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1"
                :class="{ active: state.parsedResult.category === cat.key }"
                :style="{
                  background: state.parsedResult.category === cat.key ? cat.color + '20' : 'rgba(75,85,99,0.3)',
                  color: state.parsedResult.category === cat.key ? cat.color : 'var(--color-txt-3)',
                }">
                <div class="w-1.5 h-1.5 rounded-full" :style="{ background: cat.color }"></div>
                {{ cat.label }}
              </button>
            </div>
          </div>
        </div>
        <div class="flex items-center justify-end px-4 py-2.5 border-t border-border-s/30">
          <button @click="saveParsedResult"
            class="flex items-center gap-1.5 px-5 py-1.5 rounded-lg text-[11px] font-semibold bg-gradient-to-r from-cat-doc to-emerald-600 text-white shadow-lg shadow-cat-doc/30 hover:brightness-110 transition-all">
            <i class="fas fa-check text-[9px]"></i>
            保存到时间轴
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useStore } from '../composables/useStore'

const emit = defineEmits(['flyToTimeline'])
const { state, CATEGORIES, weekDates, parseTimeString, createTask, showToast } = useStore()
const inputRef = ref(null)

async function startParsing() {
  const text = state.inputText.trim()
  if (!text) return
  state.inputState = 'loading'
  try {
    const res = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    const data = await res.json()
    if (data.error) {
      showToast(data.error, 'error')
      state.inputState = 'input'
      return
    }
    state.parsedResult = {
      ...data,
      startTime: String(data.start_h).padStart(2, '0') + ':' + String(data.start_m || 0).padStart(2, '0'),
      endTime: String(data.end_h).padStart(2, '0') + ':' + String(data.end_m || 0).padStart(2, '0'),
      startTimeError: '',
      endTimeError: '',
    }
    state.inputState = 'parsed'
  } catch (e) {
    showToast('AI 服务异常，请重试', 'error')
    state.inputState = 'input'
  }
}

function cancelParsed() {
  state.inputState = 'input'
  state.parsedResult = null
}

function validateTime(which) {
  const r = state.parsedResult
  if (!r) return
  const field = which === 'start' ? 'startTime' : 'endTime'
  const errorField = field + 'Error'
  const val = r[field]
  if (!val || !val.trim()) { r[errorField] = '请输入时间'; return false }
  const parsed = parseTimeString(val)
  if (!parsed) { r[errorField] = '格式：HH:MM（如 09:30）'; return false }
  r[errorField] = ''
  if (which === 'start') { r.start_h = parsed.h; r.start_m = parsed.m }
  else { r.end_h = parsed.h; r.end_m = parsed.m }
  return true
}

async function saveParsedResult() {
  const r = state.parsedResult
  if (!r) return
  if (!r.title) { showToast('请输入事项标题', 'error'); return }
  if (!validateTime('start') || !validateTime('end')) { showToast('时间格式有误', 'error'); return }

  const task = await createTask({
    title: r.title,
    start_h: r.start_h, start_m: r.start_m,
    end_h: r.end_h, end_m: r.end_m,
    category: r.category, date: r.date,
  })

  if (task) {
    task.isNew = true
    emit('flyToTimeline', task)
    state.inputState = 'input'
    state.inputText = ''
    state.parsedResult = null
    setTimeout(() => { task.isNew = false }, 600)
  }
}
</script>
