import { defineStore } from 'pinia'
import { login as loginApi, register as registerApi } from '@/services/api'
import { useProjectsStore } from '@/stores/projects'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        token: localStorage.getItem('token') || null,
        uuid:  localStorage.getItem('uuid')  || null,
        user:  JSON.parse(localStorage.getItem('user') || 'null'),
    }),

    getters: {
        isLoggedIn: (state) => !!state.token,
        isAuthenticated: (state) => !!state.token,
    },

    actions: {
        async login(credentials) {
            const res = await loginApi(credentials)

            this.token = res.data.access_token
            this.uuid  = res.data.uuid

            // Store whatever user info the API returns
            this.user  = {
                uuid:     res.data.uuid,
                username: res.data.username  || res.data.email || 'Operator',
                email:    res.data.email     || '',
            }

            localStorage.setItem('token', this.token)
            localStorage.setItem('uuid',  this.uuid)
            localStorage.setItem('user',  JSON.stringify(this.user))

            // Access tokens expire after an hour; the refresh token is what
            // keeps the session alive. api.js reads it straight from storage
            // when a request comes back 401.
            if (res.data.refresh_token) {
                localStorage.setItem('refresh_token', res.data.refresh_token)
            }
        },

        async register(userData) {
            return (await registerApi(userData)).data
        },

        logout() {
            this.token = null
            this.uuid  = null
            this.user  = null
            // The next person to sign in must not see this account's projects.
            useProjectsStore().projects = []
            localStorage.removeItem('token')
            localStorage.removeItem('refresh_token')
            localStorage.removeItem('uuid')
            localStorage.removeItem('user')
        }
    }
})