<template>
  <AuthCard title="Choose a new password">
    <p v-if="done" class="text-[var(--c-muted)]" role="status">{{ done }}</p>
    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <Password v-model="password" placeholder="At least 8 characters" aria-label="New password"
                :feedback="false" toggle-mask fluid :disabled="loading" />
      <Password v-model="repeat" placeholder="Repeat the password" aria-label="Repeat the password"
                :feedback="false" toggle-mask fluid :disabled="loading" />
      <p v-if="error" class="text-sm text-[var(--c-danger-text)]" role="alert">
        {{ error }}
        <RouterLink v-if="refused" to="/forgot-password" class="text-[var(--c-accent)] font-medium">Get a new link</RouterLink>
      </p>
      <Button type="submit" label="Save password" class="w-full" :loading="loading" />
    </form>
  </AuthCard>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import Button from 'primevue/button'
import Password from 'primevue/password'
import AuthCard from '@/components/AuthCard.vue'
import { useAuthStore } from '@/stores/auth'
import { resetPassword } from '@/services/api'
import { describeApiError } from '@/utils/apiError'

const route    = useRoute()
const password = ref('')
const repeat   = ref('')
const done     = ref('')
const error    = ref('')
const refused  = ref(false)
const loading  = ref(false)

async function submit() {
  refused.value = false
  error.value = password.value.length < 8 ? 'Password must be at least 8 characters.'
      : password.value !== repeat.value ? 'The two passwords do not match.' : ''
  if (error.value) return
  loading.value = true
  try {
    done.value = (await resetPassword(route.hash.slice(1), password.value)).data.message
    useAuthStore().logout() // any session here belongs to the old password
  } catch (err) {
    error.value = describeApiError(err)
    refused.value = err.response?.status === 400
  } finally {
    loading.value = false
  }
}
</script>
