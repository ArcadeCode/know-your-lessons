<script setup lang="ts">
import ConnexionPopup from '@/components/Account/ConnexionPopup.vue'
import useAccountStore from '@/stores/accountStore'

const accountStore = useAccountStore()
</script>

<template>
    <h1>Account</h1>

    <p>Ici tu peux gérer ton compte KYL !</p>

    <!-- We use the connexion popup when none account are linked -->
    <ConnexionPopup v-if="!accountStore.is_registered"></ConnexionPopup>

    <button v-on="accountStore.disconnect()" v-if="accountStore.is_registered">
        Disconnect your account
    </button>
</template>
