<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
    <div class="layout">
        <div class="panel">
            <header class="panel-header">
                <h3 class="panel-title">Bienvenue dans KYL !</h3>
                <p>
                    Know-your-lessons ou "KYL" pour faire plus court est-un outil d'organisation de
                    Flashcards et révisions de ces dernières en ligne. Il te suffit d'un compte et
                    c'est partis !
                </p>
            </header>
        </div>

        <section class="panel" id="tutorial-panel">
            <div class="panel-header">
                <h3 class="panel-title">Tutoriel</h3>
            </div>

            <p>
                Pour commencer, créer un nouveau paquet en cliquant sur le menu
                <RouterLink class="tab tutorial-tab-btn" to="/deck">Paquets</RouterLink>. Une fois
                ton premier paquet crée, tu pourra commencer à t'entraîner dessus avec le menu
                <RouterLink class="tab tutorial-tab-btn" to="/session">Sessions</RouterLink>.
            </p>
        </section>

        <section class="panel">
            <div class="panel-header">
                <h3 class="panel-title">Changelog</h3>
                <a
                    href="https://github.com/ArcadeCode/kyl-server/blob/master/roadmap.md"
                    target="_blank"
                    ><img
                        src="../assets/icons/github/GitHub_Invertocat_Black_Clearspace.svg"
                        alt="Github logo, redirect to the changelog page"
                        attributionsrc="https://brand.github.com/foundations/logo"
                        height="40px"
                /></a>
            </div>
            <p>Version : 0.1 (MVP Final touch)</p>
            <ol>
                <li>API v1 completed</li>
                <li>Full frontend overhaul to go with Vue.js</li>
            </ol>
        </section>
    </div>
</template>

<style lang="css">
#tutorial-panel {
    max-width: 600px;
}

.tutorial-tab-btn {
    border-bottom: 2px solid var(--cover);
    border-radius: 8px;
    padding: 3px 5px 3px 5px;
    margin: 3px;
    text-decoration: none;
}
</style>
