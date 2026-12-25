<template>
  <AuthCard title="Forgot your password?">
    <div v-if="sent" class="text-[var(--c-muted)]">
      <p role="status">{{ sent }} The link works for 1 hour.</p>
      <p class="text-sm mt-3">
        Nothing after two minutes? Check your spam folder, then
        <button type="button" class="text-[var(--c-accent)] font-medium cursor-pointer" @click="sent = ''">send again</button>.
      </p>
    </div>
    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="text-sm text-[var(--c-muted)]">Enter your email and we will send you a link to choose a new one.</p>
      <InputText v-model="email" type="email" required placeholder="you@example.com" aria-label="Email"
                 class="w-full" :disabled="loading" />
      <p v-if="error" class="text-sm text-[var(--c-danger-text)]" role="alert">{{ error }}</p>
      <Button type="submit" label="Send link" class="w-full" :loading="loading" />
    </form>
  </AuthCard>
</template>

<script setup>
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import AuthCard from '@/components/AuthCard.vue'
import { forgotPassword } from '@/services/api'
import { describeApiError } from '@/utils/apiError'

const email   = ref('')
const sent    = ref('')
const error   = ref('')
const loading = ref(false)

async function submit() {
  loading.value = true
  error.value = ''
  try {
    sent.value = (await forgotPassword(email.value)).data.message
  } catch (err) {
    error.value = describeApiError(err)
  } finally {
    loading.value = false
  }
}
</script>
