<template>
  <AuthCard title="Confirm your email">
    <p class="text-[var(--c-muted)]" role="status">{{ message }}</p>
  </AuthCard>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AuthCard from '@/components/AuthCard.vue'
import { confirmEmail } from '@/services/api'
import { describeApiError } from '@/utils/apiError'

const route   = useRoute()
const message = ref('Confirming your email address…')

onMounted(async () => {
  try {
    message.value = (await confirmEmail(route.hash.slice(1))).data.message
  } catch (err) {
    message.value = describeApiError(err)
  }
})
</script>
