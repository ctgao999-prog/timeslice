<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
      <h3 class="text-sm font-semibold text-txt-1">待办清单</h3>
      <div class="flex items-center gap-2">
        <span class="text-[10px] px-2 py-0.5 rounded-full bg-accent/20 text-accent">{{ pendingTodoCount }} 项</span>
        <button @click="state.showAddTodo = !state.showAddTodo"
          class="w-6 h-6 rounded-md flex items-center justify-center transition-all duration-200"
          :class="state.showAddTodo ? 'bg-accent text-white' : 'text-txt-3 hover:bg-elevated/50'">
          <i class="fas fa-plus text-[10px]"></i>
        </button>
      </div>
    </div>

    <!-- Add Todo Form -->
    <transition name="add-todo">
      <div v-if="state.showAddTodo" class="px-4 pb-3 flex-shrink-0">
        <div class="rounded-lg p-3 space-y-2 bg-card/50 border border-border-s/40">
          <input v-model="state.newTodo.title" placeholder="待办标题"
            class="w-full bg-transparent text-xs font-medium outline-none pb-1 border-b border-border-s text-txt-1 focus:border-accent">
          <textarea v-model="state.newTodo.description" placeholder="详细描述（选填）" rows="2"
            class="w-full bg-transparent text-[11px] outline-none resize-none placeholder-gray-600 text-txt-2"></textarea>
          <div class="flex gap-1.5">
            <button v-for="s in ['今天','明天','本周']" :key="s" @click="state.newTodo.schedule = s"
              class="flex-1 py-1 rounded text-[10px] font-medium transition-all duration-150"
              :class="state.newTodo.schedule === s ? 'bg-accent text-white' : 'bg-elevated/40 text-txt-3'">
              {{ s }}
            </button>
          </div>
          <div class="flex justify-end gap-2 pt-1">
            <button @click="cancelAdd" class="text-[10px] px-2 py-1 text-txt-3">取消</button>
            <button @click="handleAdd" class="text-[10px] px-3 py-1 rounded font-medium bg-accent text-white">添加</button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Todo List -->
    <div class="flex-1 overflow-y-auto px-3 pb-4">
      <div v-for="schedule in ['今天','明天','本周']" :key="schedule" class="mb-4">
        <div class="flex items-center gap-2 px-2 mb-2">
          <div class="w-1.5 h-1.5 rounded-full" :style="{ background: scheduleColors[schedule] }"></div>
          <span class="text-[11px] font-medium text-txt-3">{{ schedule }}</span>
        </div>
        <template v-for="todo in todosBySchedule(schedule)" :key="todo.id">
          <div class="todo-item rounded-lg mb-1">
            <div class="flex items-start gap-3 px-3 py-2.5">
              <button @click.stop="$emit('completeTodo', todo)"
                class="w-4 h-4 mt-0.5 rounded-full border-2 border-border-d flex-shrink-0 flex items-center justify-center hover:border-cat-doc transition-colors">
              </button>
              <div class="flex-1 min-w-0 cursor-pointer" @click="todo.expanded = !todo.expanded">
                <div class="flex items-center gap-2">
                  <span class="text-[13px] text-txt-1">{{ todo.title }}</span>
                  <i v-if="todo.description" class="fas fa-chevron-down text-[8px] text-txt-3 transition-transform duration-200"
                    :style="{ transform: todo.expanded ? 'rotate(180deg)' : 'rotate(0)' }"></i>
                </div>
                <p v-if="todo.description && !todo.expanded" class="text-[10px] mt-0.5 truncate text-txt-3">{{ todo.description }}</p>
              </div>
            </div>
            <div class="todo-desc-expand" :class="{ open: todo.expanded }">
              <div class="px-3 pb-2.5 pl-10">
                <p class="text-[11px] leading-relaxed text-txt-2">{{ todo.description }}</p>
                <button @click.stop="handleDeleteTodo(todo)" class="text-[10px] flex items-center gap-1 mt-2 text-txt-3 hover:text-cat-issue transition-colors">
                  <i class="fas fa-trash-alt text-[8px]"></i> 删除
                </button>
              </div>
            </div>
          </div>
        </template>
        <div v-if="todosBySchedule(schedule).length === 0" class="px-3 py-2">
          <span class="text-[11px] text-txt-3">暂无待办</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useStore } from '../composables/useStore'

const emit = defineEmits(['completeTodo'])
const { state, pendingTodoCount, createTodo, deleteTodo, showToast } = useStore()

const scheduleColors = { '今天': '#EF4444', '明天': '#F97316', '本周': '#818CF8' }

function todosBySchedule(schedule) {
  return state.todos.filter(t => t.schedule === schedule && !t.completed)
}

function cancelAdd() {
  state.showAddTodo = false
  state.newTodo = { title: '', description: '', schedule: '今天' }
}

async function handleAdd() {
  if (!state.newTodo.title.trim()) { showToast('请输入待办标题', 'error'); return }
  await createTodo({ ...state.newTodo })
  cancelAdd()
  showToast('待办已添加', 'success')
}

async function handleDeleteTodo(todo) {
  await deleteTodo(todo.id)
  showToast('待办已删除', 'success')
}
</script>
