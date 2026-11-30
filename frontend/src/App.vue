<script setup lang="ts">
import { watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import BarreNavigation from '@/components/BarreNavigation.vue'
import CentreNotifications from '@/components/CentreNotifications.vue'
import { useAuthStore } from '@/stores/auth'
import { useForfaitsStore } from '@/stores/forfaits'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
useForfaitsStore().charger()

// Un utilisateur déjà connecté qui atterrit sur une page « invitée »
// (accueil, inscription, connexion) est renvoyé vers l'application dès
// que sa session est chargée en arrière-plan.
watch(
  () => auth.connecte,
  (c) => {
    if (c && route.meta.invite) router.replace(auth.accueil)
  },
)
</script>

<template>
  <div class="appli" :class="{ connecte: auth.connecte }">
    <BarreNavigation />
    <main class="zone">
      <RouterView />
    </main>
    <CentreNotifications />
  </div>
</template>
