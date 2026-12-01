<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { Ref } from 'vue'
import { RouterView } from 'vue-router'
import router from './router'

const TABS: Ref<{ id: string; label: string }[]> = ref([
    { id: 'deck', label: 'Paquets' },
    { id: 'home', label: 'Home' },
    { id: 'session', label: 'Sessions' },
    { id: 'account', label: 'Compte' },
    { id: 'about', label: 'A propos' },
])

const activeTab = reactive({
    activeTabId: 'home',
    setActiveTab(id: string) {
        this.activeTabId = id
        router.push(this.activeTabId)
    },
})
</script>

<template>
    <div className="app">
        <header className="app-header">
            <div>
                <h1 className="app-title">Know You Lessons</h1>
                <p className="app-subtitle">
                    Rédige tes fiches, entraîne-toi à répondre comme à un DS.
                </p>
            </div>

            <nav className="tabs" role="tablist" aria-label="Navigation principale">
                <button
                    v-for="key in TABS"
                    :key="key.id"
                    role="tab"
                    :aria-selected="activeTab.activeTabId == key.id"
                    className="tab"
                    v-on:click="() => activeTab.setActiveTab(key.id)"
                >
                    {{ key.label }}
                </button>
            </nav>
        </header>
    </div>

    <RouterView />
</template>

<style scoped>
header {
    line-height: 1.5;
    max-height: 100vh;
}

.logo {
    display: block;
    margin: 0 auto 2rem;
}

nav {
    width: 100%;
    font-size: 12px;
    text-align: center;
    margin-top: 2rem;
}

nav a.router-link-exact-active {
    color: var(--color-text);
}

nav a.router-link-exact-active:hover {
    background-color: transparent;
}

nav a {
    display: inline-block;
    padding: 0 1rem;
    border-left: 1px solid var(--color-border);
}

nav a:first-of-type {
    border: 0;
}

@media (min-width: 1024px) {
    header {
        display: flex;
        place-items: center;
        padding-right: calc(var(--section-gap) / 2);
    }

    .logo {
        margin: 0 2rem 0 0;
    }

    header .wrapper {
        display: flex;
        place-items: flex-start;
        flex-wrap: wrap;
    }

    nav {
        text-align: left;
        margin-left: -1rem;
        font-size: 1rem;

        margin-top: 1rem;
    }
}
</style>
