import { createRouter, createWebHistory } from 'vue-router'
import DeckView from '@/views/DeckView.vue'
import SessionView from '@/views/SessionView.vue'
import AccountView from '@/views/AccountView.vue'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            redirect: '/home',
        },
        {
            // Repetition for the nav bar, allow more readability than pushing a empty string when going to home.
            path: '/home',
            name: 'home',
            component: HomeView,
        },
        {
            path: '/deck',
            name: 'deck',
            component: DeckView,
        },
        {
            path: '/session',
            name: 'session',
            component: SessionView,
        },
        {
            path: '/account',
            name: 'account',
            component: AccountView,
        },
        {
            path: '/about',
            name: 'about',
            // route level code-splitting
            // this generates a separate chunk (About.[hash].js) for this route
            // which is lazy-loaded when the route is visited.
            component: () => import('../views/AboutView.vue'),
        },
    ],
})

export default router
