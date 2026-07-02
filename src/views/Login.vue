<template>
  <div class="min-h-screen bg-gray-900 flex items-center justify-center relative overflow-hidden">
    <div class="absolute w-[500px] h-[500px] rounded-full -top-[100px] -left-[100px]"
      style="background: radial-gradient(circle, rgba(129,140,248,0.12) 0%, transparent 70%);"></div>
    <div class="absolute w-[400px] h-[400px] rounded-full -bottom-[80px] -right-[80px]"
      style="background: radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%);"></div>

    <div class="relative w-[400px]">
      <div class="flex flex-col items-center mb-8">
        <div class="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 bg-gradient-to-br from-indigo-400 to-purple-500">
          <i class="fas fa-clock text-white text-xl"></i>
        </div>
        <h1 class="text-2xl font-bold tracking-tight text-gray-50">TimeSlice</h1>
        <p class="text-sm mt-1 text-gray-400">记录你的时间，回顾每一天</p>
      </div>

      <div class="rounded-2xl p-6 bg-gray-800 border border-gray-700">
        <div class="mb-4">
          <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-gray-400">手机号</label>
          <div class="flex items-center gap-2 pb-2 border-b transition-colors duration-200"
            :class="phoneError ? 'border-red-500' : 'border-gray-700 focus-within:border-indigo-400'">
            <i class="fas fa-mobile-alt text-sm text-gray-500"></i>
            <input v-model="phone" placeholder="请输入手机号" maxlength="11"
              class="flex-1 bg-transparent text-sm outline-none text-gray-50 placeholder-gray-600">
          </div>
          <p v-if="phoneError" class="text-[10px] mt-1.5 text-red-500">{{ phoneError }}</p>
        </div>

        <div class="mb-5">
          <label class="text-[10px] font-medium uppercase tracking-wider block mb-2 text-gray-400">密码</label>
          <div class="flex items-center gap-2 pb-2 border-b transition-colors duration-200"
            :class="passwordError ? 'border-red-500' : 'border-gray-700 focus-within:border-indigo-400'">
            <i class="fas fa-lock text-sm text-gray-500"></i>
            <input v-model="password" :type="showPassword ? 'text' : 'password'"
              :placeholder="isFirstTime ? '设置密码（至少6位）' : '请输入密码'"
              class="flex-1 bg-transparent text-sm outline-none text-gray-50 placeholder-gray-600">
            <button @click="showPassword = !showPassword" class="text-gray-500 hover:text-gray-300">
              <i :class="showPassword ? 'fas fa-eye' : 'fas fa-eye-slash'" class="text-xs"></i>
            </button>
          </div>
          <p v-if="passwordError" class="text-[10px] mt-1.5 text-red-500">{{ passwordError }}</p>
        </div>

        <button @click="handleLogin" :disabled="loading"
          class="w-full py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-400 to-purple-500 shadow-lg shadow-indigo-500/30 hover:brightness-110 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50">
          <span v-if="loading">处理中...</span>
          <span v-else>{{ isFirstTime ? '设置密码并进入' : '登录' }}</span>
        </button>

        <p v-if="isFirstTime && phone.length === 11" class="text-center text-[11px] mt-4 text-gray-500">
          首次使用，设置密码后即可开始记录
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase.js'

const router = useRouter()
const phone = ref('')
const password = ref('')
const showPassword = ref(false)
const phoneError = ref('')
const passwordError = ref('')
const loading = ref(false)
const isFirstTime = ref(true)

const handleLogin = async () => {
  phoneError.value = ''
  passwordError.value = ''

  if (!phone.value) { phoneError.value = '请输入手机号'; return }
  if (!/^1\d{10}$/.test(phone.value)) { phoneError.value = '手机号格式不正确'; return }
  if (!password.value) { passwordError.value = '请输入密码'; return }
  if (password.value.length < 6) { passwordError.value = '密码至少6位'; return }

  loading.value = true

  try {
    const email = phone.value + '@timeslice.app'

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: password.value,
    })

    if (signInError) {
      if (signInError.message.includes('Invalid login credentials')) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password: password.value,
          options: { data: { phone: phone.value } },
        })
        if (signUpError) {
          passwordError.value = signUpError.message
          loading.value = false
          return
        }
        const { error: signInAgainError } = await supabase.auth.signInWithPassword({
          email,
          password: password.value,
        })
        if (signInAgainError) {
          passwordError.value = signInAgainError.message
          loading.value = false
          return
        }
      } else {
        passwordError.value = signInError.message
        loading.value = false
        return
      }
    }

    router.push('/')
  } catch (e) {
    passwordError.value = '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>
