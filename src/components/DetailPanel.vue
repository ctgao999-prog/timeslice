<template>
  <div class="flex flex-col h-full">
    <div class="px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
      <h3 class="text-sm font-semibold text-txt-1">事项详情</h3>
      <button @click="$emit('close')" class="w-7 h-7 rounded-lg flex items-center justify-center text-txt-3 hover:bg-elevated/50 transition-all">
        <i class="fas fa-times text-xs"></i>
      </button>
    </div>
    <div class="flex-1 overflow-y-auto px-5 pb-5">
      <div class="w-full h-1 rounded-full mb-5" :style="{ background: getCategoryColor(task.category) }"></div>

      <div class="mb-5">
        <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">标题</label>
        <input v-model="editData.title"
          class="w-full bg-transparent text-sm font-medium outline-none pb-1.5 border-b border-border-s text-txt-1 focus:border-accent transition-colors">
      </div>

      <div class="flex gap-4 mb-5">
        <div class="flex-1">
          <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">开始</label>
          <div class="flex items-center gap-2">
            <i class="fas fa-play text-[9px] text-cat-doc"></i>
            <input v-model="editData.startTime" @blur="validateTime('start')"
              placeholder="09:00"
              class="flex-1 bg-transparent text-sm font-mono outline-none pb-1.5 border-b text-txt-1 focus:border-accent transition-colors"
              :class="editData.startTimeError ? 'border-cat-issue' : 'border-border-s'">
          </div>
          <p v-if="editData.startTimeError" class="text-[9px] mt-1 text-cat-issue">{{ editData.startTimeError }}</p>
        </div>
        <div class="flex-1">
          <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">结束</label>
          <div class="flex items-center gap-2">
            <i class="fas fa-stop text-[9px] text-cat-issue"></i>
            <input v-model="editData.endTime" @blur="validateTime('end')"
              placeholder="10:00"
              class="flex-1 bg-transparent text-sm font-mono outline-none pb-1.5 border-b text-txt-1 focus:border-accent transition-colors"
              :class="editData.endTimeError ? 'border-cat-issue' : 'border-border-s'">
          </div>
          <p v-if="editData.endTimeError" class="text-[9px] mt-1 text-cat-issue">{{ editData.endTimeError }}</p>
        </div>
      </div>

      <div class="mb-5">
        <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">时长</label>
        <div class="flex items-center gap-2">
          <i class="fas fa-hourglass-half text-[10px] text-accent"></i>
          <span class="text-sm text-txt-1">{{ calcDuration(editData) }}</span>
        </div>
      </div>

      <div class="mb-5">
        <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">分类</label>
        <div class="flex gap-1.5 flex-wrap">
          <button v-for="cat in CATEGORIES" :key="cat.key"
            @click="editData.category = cat.key"
            class="cat-btn px-2.5 py-1 rounded-full text-[10px] font-medium flex items-center gap-1"
            :class="{ active: editData.category === cat.key }"
            :style="{
              background: editData.category === cat.key ? cat.color + '20' : 'rgba(75,85,99,0.3)',
              color: editData.category === cat.key ? cat.color : 'var(--color-txt-3)',
            }">
            <div class="w-1.5 h-1.5 rounded-full" :style="{ background: cat.color }"></div>
            {{ cat.label }}
          </button>
        </div>
      </div>

      <div class="mb-5">
        <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-txt-3">日期</label>
        <span class="text-sm text-txt-2">{{ task.date }}</span>
      </div>

      <div class="mt-6 pt-4 border-t border-border-s flex items-center justify-between">
        <button @click="handleDelete"
          class="text-xs flex items-center gap-1.5 text-txt-3 hover:text-cat-issue transition-colors">
          <i class="fas fa-trash-alt text-[10px]"></i> 删除
        </button>
        <button @click="handleSave"
          class="px-4 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:brightness-115 transition-all">
          <i class="fas fa-check mr-1"></i>保存修改
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue'
import { useStore } from '../composables/useStore'

const props = defineProps({ task: Object })
const emit = defineEmits(['close', 'saved', 'deleted'])
const { CATEGORIES, getCategoryColor, calcDuration, parseTimeString, updateTask, deleteTask, showToast } = useStore()

const editData = reactive({
  title: '', startTime: '', endTime: '',
  start_h: 0, start_m: 0, end_h: 0, end_m: 0,
  category: 'other', date: '',
  startTimeError: '', endTimeError: '',
})

watch(() => props.task, (t) => {
  if (!t) return
  editData.title = t.title
  editData.startTime = String(t.start_h).padStart(2, '0') + ':' + String(t.start_m || 0).padStart(2, '0')
  editData.endTime = String(t.end_h).padStart(2, '0') + ':' + String(t.end_m || 0).padStart(2, '0')
  editData.start_h = t.start_h; editData.start_m = t.start_m
  editData.end_h = t.end_h; editData.end_m = t.end_m
  editData.category = t.category
  editData.date = t.date
  editData.startTimeError = ''; editData.endTimeError = ''
}, { immediate: true })

function validateTime(which) {
  const field = which === 'start' ? 'startTime' : 'endTime'
  const errorField = field + 'Error'
  const val = editData[field]
  if (!val || !val.trim()) { editData[errorField] = '请输入时间'; return false }
  const parsed = parseTimeString(val)
  if (!parsed) { editData[errorField] = '格式：HH:MM（如 09:30）'; return false }
  editData[errorField] = ''
  if (which === 'start') { editData.start_h = parsed.h; editData.start_m = parsed.m }
  else { editData.end_h = parsed.h; editData.end_m = parsed.m }
  return true
}

async function handleSave() {
  if (!validateTime('start') || !validateTime('end')) { showToast('时间格式有误', 'error'); return }
  const ok = await updateTask({ ...editData, id: props.task.id })
  if (ok) { showToast('修改已保存', 'success'); emit('saved'); emit('close') }
}

async function handleDelete() {
  const ok = await deleteTask(props.task.id)
  if (ok) { showToast('事项已删除', 'success'); emit('deleted'); emit('close') }
}
</script>
