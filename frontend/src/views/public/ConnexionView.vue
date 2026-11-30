<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api/client'
import LogoMarque from '@/components/LogoMarque.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const courriel = ref('')
const motDePasse = ref('')
const erreur = ref('')
const envoi = ref(false)
const confirmationRequise = ref(false)
const lienRenvoye = ref(false)

async function connecter() {
  erreur.value = ''
  confirmationRequise.value = false
  lienRenvoye.value = false
  envoi.value = true
  try {
    await auth.connexion(courriel.value, motDePasse.value)
    const suite = typeof route.query.suite === 'string' && route.query.suite.startsWith('/') ? route.query.suite : auth.accueil
    router.push(suite)
  } catch (e) {
    erreur.value = (e as Error).message
    confirmationRequise.value = erreur.value.includes('Confirmez votre courriel')
  } finally {
    envoi.value = false
  }
}

async function renvoyerLien() {
  lienRenvoye.value = false
  await api('/auth/renvoyer-confirmation', {
    method: 'POST',
    body: { courriel: courriel.value },
    auth: false,
  }).catch(() => undefined)
  lienRenvoye.value = true
}
</script>

<template>
  <div class="conteneur etroit">
    <RouterLink to="/" class="btn lien petit" style="padding-left: 0">‹ Accueil</RouterLink>
    <div class="carte auth">
      <div class="tete">
        <LogoMarque :taille="52" />
        <h1>Bonjour !</h1>
        <p class="doux">Connectez-vous à votre compte.</p>
      </div>
      <div v-if="route.query.inactif" class="alerte avert">Vous avez été déconnecté après 30 minutes d'inactivité, pour protéger les données des enfants.</div>
      <div v-else-if="route.query.expire" class="alerte avert">Votre session a expiré. Veuillez vous reconnecter.</div>
      <div v-if="route.query.reinitialise" class="alerte">Votre mot de passe a été modifié. Vous pouvez vous connecter.</div>
      <form @submit.prevent="connecter">
        <label class="champ"><span>Courriel</span><input v-model="courriel" type="email" required autocomplete="email" /></label>
        <label class="champ"><span>Mot de passe</span><input v-model="motDePasse" type="password" required autocomplete="current-password" /></label>
        <div v-if="erreur" class="alerte erreur">
          {{ erreur }}
          <button v-if="confirmationRequise && !lienRenvoye" type="button" class="btn lien petit" style="padding: 0" @click="renvoyerLien">
            Renvoyer le courriel de confirmation
          </button>
          <span v-else-if="confirmationRequise && lienRenvoye">Nouveau lien envoyé si le compte existe.</span>
        </div>
        <button class="btn bloc" :disabled="envoi">{{ envoi ? 'Connexion…' : 'Se connecter' }}</button>
      </form>
      <p class="centre petit" style="margin-top: 1rem">
        <RouterLink to="/mot-de-passe-oublie">Mot de passe oublié ?</RouterLink>
      </p>
      <p class="centre petit doux">
        Vous êtes un parent ? Utilisez le lien d'invitation reçu de votre garderie.<br />
        Vous gérez une garderie ? <RouterLink to="/inscription">Créez votre compte</RouterLink>.
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth {
  padding: 2rem;
}
@media (max-width: 500px) {
  .auth {
    padding: 1.4rem 1.1rem;
  }
}
.tete {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 1.5rem;
}
.tete h1 {
  margin: 0.75rem 0 0.15rem;
}
.tete p {
  margin: 0;
}
</style>
