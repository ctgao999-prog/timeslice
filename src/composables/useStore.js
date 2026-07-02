import { reactive, computed } from 'vue'
import { supabase } from '../lib/supabase'

const state = reactive({
  tasks: [],
  todos: [],
  hoveredDay: null,
  selectedTask: null,
  highlightRow: null,
  inputState: 'input',
  inputText: '',
  parsedResult: null,
  showDurationModal: false,
  completingTodo: null,
  durationInput: 1,
  showAddTodo: false,
  newTodo: { title: '', description: '', schedule: '今天' },
  toast: { show: false, msg: '', type: 'success' },
  weekOffset: 0,
  nextTaskId: 1,
  nextTodoId: 1,
})

const CATEGORIES = [
  { key: 'meeting', label: '会议', color: '#818CF8' },
  { key: 'doc', label: '文档撰写', color: '#10B981' },
  { key: 'issue', label: '线上问题', color: '#EF4444' },
  { key: 'report', label: '汇报', color: '#A855F7' },
  { key: 'comm', label: '沟通', color: '#F97316' },
  { key: 'other', label: '其他', color: '#64748B' },
]

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]

function getMonday(d) {
  const date = new Date(d)
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  date.setDate(diff)
  date.setHours(0, 0, 0, 0)
  return date
}

function formatDate(d) {
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function formatDateISO(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const weekDates = computed(() => {
  const monday = getMonday(new Date())
  monday.setDate(monday.getDate() + state.weekOffset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const todayISO = formatDateISO(new Date())
    return {
      date: formatDate(d),
      dateISO: formatDateISO(d),
      dayNum: String(d.getDate()),
      weekday: WEEKDAYS[i],
      isToday: formatDateISO(d) === todayISO,
    }
  })
})

const weekLabel = computed(() => {
  const d = weekDates.value
  return d.length ? `${d[0].date} — ${d[d.length - 1].date}` : ''
})

const todayData = computed(() => {
  const today = weekDates.value.find(d => d.isToday)
  if (!today) return { tasks: [], totalHours: '0.0', categoryBreakdown: [] }
  const tasks = state.tasks.filter(t => t.date === today.dateISO)
  let totalMin = 0
  const catMin = {}
  tasks.forEach(t => {
    const dur = (t.end_h * 60 + t.end_m) - (t.start_h * 60 + t.start_m)
    totalMin += dur
    catMin[t.category] = (catMin[t.category] || 0) + dur
  })
  const breakdown = CATEGORIES
    .map(c => ({ ...c, percent: totalMin > 0 ? Math.round((catMin[c.key] || 0) / totalMin * 100) : 0 }))
    .filter(c => c.percent > 0)
  return {
    tasks,
    totalHours: (totalMin / 60).toFixed(1),
    categoryBreakdown: breakdown,
    taskCount: tasks.length,
  }
})

const pendingTodoCount = computed(() => state.todos.filter(t => !t.completed).length)

function getTasksForDate(dateISO) {
  return state.tasks
    .filter(t => t.date === dateISO)
    .sort((a, b) => (a.start_h * 60 + a.start_m) - (b.start_h * 60 + b.start_m))
}

function getCategoryColor(key) {
  return CATEGORIES.find(c => c.key === key)?.color || '#64748B'
}

function getCategoryLabel(key) {
  return CATEGORIES.find(c => c.key === key)?.label || '其他'
}

function formatTime(h, m) {
  return String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0')
}

function formatHour(h) {
  return String(h).padStart(2, '0') + ':00'
}

function timeToPercent(h, m) {
  return ((h + m / 60 - 8) / 10) * 100
}

function calcDuration(task) {
  const diff = (task.end_h * 60 + (task.end_m || 0)) - (task.start_h * 60 + (task.start_m || 0))
  const h = Math.floor(diff / 60)
  const m = diff % 60
  if (h && m) return `${h}小时${m}分钟`
  if (h) return `${h}小时`
  return `${m}分钟`
}

function parseTimeString(str) {
  if (!str) return null
  const match = str.match(/^(\d{1,2})[:：](\d{2})$/)
  if (!match) return null
  const h = parseInt(match[1])
  const m = parseInt(match[2])
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return { h, m }
}

function parseInput(text) {
  let title = text
  let startH = 9, startM = 0, endH = 10, endM = 0
  let category = 'other'
  const today = weekDates.value.find(d => d.isToday)
  let date = today ? today.dateISO : weekDates.value[0].dateISO

  const timeRange = text.match(/(\d{1,2})[点:：](\d{0,2})\s*[到至\-]\s*(\d{1,2})[点:：](\d{0,2})/)
  if (timeRange) {
    startH = parseInt(timeRange[1]); startM = timeRange[2] ? parseInt(timeRange[2]) : 0
    endH = parseInt(timeRange[3]); endM = timeRange[4] ? parseInt(timeRange[4]) : 0
    title = text.replace(timeRange[0], '').trim()
  } else {
    const startTime = text.match(/(\d{1,2})[点:：](\d{0,2})\s*开始/)
    const duration = text.match(/(\d+\.?\d*)\s*[小时hH]/)
    if (startTime) {
      startH = parseInt(startTime[1]); startM = startTime[2] ? parseInt(startTime[2]) : 0
      if (duration) {
        const dur = parseFloat(duration[1])
        endH = startH + Math.floor(dur); endM = startM + Math.round((dur % 1) * 60)
        if (endM >= 60) { endH++; endM -= 60 }
      } else { endH = startH + 1 }
      title = text.replace(startTime[0], '').replace(duration ? duration[0] : '', '').trim()
    } else if (duration) {
      const now = new Date()
      const curH = now.getHours(); const curM = Math.round(now.getMinutes() / 30) * 30
      endH = curH; endM = curM >= 60 ? 0 : curM; if (curM >= 60) endH++
      const dur = parseFloat(duration[1])
      startH = endH - Math.floor(dur); startM = endM - Math.round((dur % 1) * 60)
      if (startM < 0) { startH--; startM += 60 }
      title = text.replace(duration[0], '').trim()
    }
  }
  if (text.includes('下午') || text.includes('晚上')) { if (startH < 12) startH += 12; if (endH < 12) endH += 12 }
  startM = Math.round(startM / 30) * 30; endM = Math.round(endM / 30) * 30
  if (startM >= 60) { startH++; startM -= 60 }
  if (endM >= 60) { endH++; endM -= 60 }

  if (/会议|评审|晨会|周会|对齐/.test(text)) category = 'meeting'
  else if (/PRD|文档|方案|报告|纪要|规划|PPT|撰写|写/.test(text)) category = 'doc'
  else if (/bug|问题|异常|故障|线上|紧急/.test(text)) category = 'issue'
  else if (/汇报|1v1|面谈/.test(text)) category = 'report'
  else if (/沟通|对接|讨论|聊天|消息|邮件|回复/.test(text)) category = 'comm'

  title = title.replace(/^(了|写|做|开|处理|整理|完善|准备|规划|回复|对齐)/, '').trim()
  if (!title) title = text

  return {
    title,
    start_h: startH, start_m: startM,
    end_h: endH, end_m: endM,
    category, date,
    startTime: formatTime(startH, startM),
    endTime: formatTime(endH, endM),
  }
}

// ===== Supabase CRUD =====

async function fetchTasks() {
  const dates = weekDates.value.map(d => d.dateISO)
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .in('date', dates)
    .order('date', { ascending: true })
    .order('start_h', { ascending: true })
  if (error) { console.error('fetchTasks error:', error); return }
  state.tasks = data || []
}

async function createTask(task) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: user.id,
      title: task.title,
      start_h: task.start_h, start_m: task.start_m,
      end_h: task.end_h, end_m: task.end_m,
      category: task.category,
      date: task.date,
    })
    .select()
    .single()
  if (error) { console.error('createTask error:', error); showToast('保存失败', 'error'); return null }
  state.tasks.push(data)
  return data
}

async function updateTask(task) {
  const { error } = await supabase
    .from('tasks')
    .update({
      title: task.title,
      start_h: task.start_h, start_m: task.start_m,
      end_h: task.end_h, end_m: task.end_m,
      category: task.category,
      updated_at: new Date().toISOString(),
    })
    .eq('id', task.id)
  if (error) { console.error('updateTask error:', error); showToast('更新失败', 'error'); return false }
  const idx = state.tasks.findIndex(t => t.id === task.id)
  if (idx !== -1) state.tasks[idx] = { ...task }
  return true
}

async function deleteTask(taskId) {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId)
  if (error) { console.error('deleteTask error:', error); showToast('删除失败', 'error'); return false }
  state.tasks = state.tasks.filter(t => t.id !== taskId)
  return true
}

async function fetchTodos() {
  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .eq('completed', false)
    .order('created_at', { ascending: true })
  if (error) { console.error('fetchTodos error:', error); return }
  state.todos = (data || []).map(t => ({ ...t, expanded: false, completing: false }))
}

async function createTodo(todo) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('todos')
    .insert({
      user_id: user.id,
      title: todo.title,
      description: todo.description || '',
      schedule: todo.schedule,
    })
    .select()
    .single()
  if (error) { console.error('createTodo error:', error); showToast('添加失败', 'error'); return null }
  state.todos.push({ ...data, expanded: false, completing: false })
  return data
}

async function completeTodo(todo) {
  const { error } = await supabase
    .from('todos')
    .update({ completed: true, updated_at: new Date().toISOString() })
    .eq('id', todo.id)
  if (error) { console.error('completeTodo error:', error); return false }
  const t = state.todos.find(t => t.id === todo.id)
  if (t) { t.completed = true; t.completing = true }
  return true
}

async function deleteTodo(todoId) {
  const { error } = await supabase.from('todos').delete().eq('id', todoId)
  if (error) { console.error('deleteTodo error:', error); return false }
  state.todos = state.todos.filter(t => t.id !== todoId)
  return true
}

function showToast(msg, type = 'success') {
  state.toast = { show: true, msg, type }
  setTimeout(() => { state.toast.show = false }, 2500)
}

function changeWeek(dir) {
  state.weekOffset += dir
  fetchTasks()
  showToast(dir > 0 ? '已切换到下一周' : '已切换到上一周', 'info')
}

export function useStore() {
  return {
    state,
    CATEGORIES,
    HOURS,
    weekDates,
    weekLabel,
    todayData,
    pendingTodoCount,
    getTasksForDate,
    getCategoryColor,
    getCategoryLabel,
    formatTime,
    formatHour,
    timeToPercent,
    calcDuration,
    parseTimeString,
    parseInput,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    fetchTodos,
    createTodo,
    completeTodo,
    deleteTodo,
    showToast,
    changeWeek,
  }
}
