import '@fontsource-variable/inter/index.css'
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { definirSurDeconnexion } from './api/client'
import { useAuthStore } from './stores/auth'
import { useNotificationsStore } from './stores/notifications'
import { noterActivite, surveillerInactivite } from './utils/inactivite'

const app = createApp(App)

app.use(createPinia())
app.use(router)

definirSurDeconnexion(() => {
  useAuthStore().deconnexion()
  router.push({ path: '/connexion', query: { expire: '1' } })
})

surveillerInactivite({
  estConnecte: () => useAuthStore().connecte,
  avertir: (restantMs) =>
    useNotificationsStore().afficher(
      `Vous serez déconnecté dans ${Math.max(1, Math.round(restantMs / 1000))} secondes pour inactivité.`,
      'info',
      { libelle: 'Rester connecté', executer: noterActivite },
      restantMs,
    ),
  deconnecter: () => {
    useAuthStore().deconnexion()
    router.push({ path: '/connexion', query: { inactif: '1' } })
  },
})

app.mount('#app')
