import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, apiBlob, jetonExpire, jetons, rafraichirSession } from '@/api/client'
import type { Jetons, Moi } from '@/api/types'
import { inactifDepuisTropLongtemps, noterActivite } from '@/utils/inactivite'

export const useAuthStore = defineStore('auth', () => {
  const moi = ref<Moi | null>(null)
  const charge = ref(false)

  const connecte = computed(() => !!moi.value)
  const role = computed(() => moi.value?.role ?? null)
  const estPersonnel = computed(() => role.value === 'ADMIN' || role.value === 'GESTIONNAIRE')
  const estAdmin = computed(() => role.value === 'ADMIN')
  const estParent = computed(() => role.value === 'PARENT')
  const adhesionCourante = computed(() =>
    moi.value?.adhesions.find((a) => a.id === moi.value?.adhesionCourante),
  )
  const planEffectif = computed(() => adhesionCourante.value?.garderie.planEffectif ?? null)
  const enEssai = computed(() => {
    const e = adhesionCourante.value?.garderie.essaiJusquau
    return !!e && new Date(e).getTime() > Date.now()
  })
  /** Uniquement pour les fonctionnalités payantes (ex. 'photos'). */
  const aFonctionnalite = (f: string) =>
    (adhesionCourante.value?.garderie.fonctionnalites ?? []).includes(f)

  /** Logo de la garderie courante (URL d'objet local), chargé à la demande. */
  const logoGarderie = ref<string | null>(null)
  let logoChargePour: string | null = null
  async function chargerLogoGarderie(forcer = false) {
    const g = adhesionCourante.value?.garderie
    if (!g?.aLogo || !g.id) {
      logoGarderie.value = null
      logoChargePour = null
      return
    }
    if (!forcer && logoChargePour === String(g.id)) return
    logoChargePour = String(g.id)
    try {
      const blob = await apiBlob('/garderie/logo')
      if (logoGarderie.value) URL.revokeObjectURL(logoGarderie.value)
      logoGarderie.value = URL.createObjectURL(blob)
    } catch {
      logoGarderie.value = null
    }
  }

  const accueil = computed(() => {
    if (estParent.value) return '/parent'
    if (estPersonnel.value) return '/garderie/aujourd-hui'
    if (moi.value?.estSuperAdmin) return '/admin/garderies'
    return '/connexion'
  })

  // Seul le dernier chargement compte : un chargement lancé en arrière-plan
  // (vieux jeton) ne doit pas écraser la session ouverte entre-temps.
  let sequence = 0
  async function chargerMoi() {
    const n = ++sequence
    // Onglet rouvert après une longue inactivité : la session est terminée.
    if (jetons.lire() && inactifDepuisTropLongtemps()) jetons.ecrire(null)
    const j = jetons.lire()
    let resultat: Moi | null = null
    if (j && !(jetonExpire(j.accessToken) && !(await rafraichirSession()))) {
      try {
        resultat = await api<Moi>('/auth/moi')
      } catch {
        resultat = null
      }
    } else if (j && jetons.lire()?.refreshToken === j.refreshToken) {
      jetons.ecrire(null)
    }
    if (n !== sequence) return
    moi.value = resultat
    charge.value = true
    void chargerLogoGarderie()
  }

  /** Ouvre une session : les erreurs remontent (pas de connexion « silencieuse » ratée). */
  async function ouvrirSession(j: Jetons) {
    const n = ++sequence
    jetons.ecrire(j)
    noterActivite()
    const profil = await api<Moi>('/auth/moi')
    if (n !== sequence) return
    moi.value = profil
    charge.value = true
    void chargerLogoGarderie()
  }

  async function connexion(courriel: string, motDePasse: string) {
    await ouvrirSession(
      await api<Jetons>('/auth/connexion', {
        method: 'POST',
        body: { courriel, motDePasse },
        auth: false,
      }),
    )
  }

  async function changerAdhesion(adhesionId: number) {
    await ouvrirSession(
      await api<Jetons>('/auth/changer-adhesion', { method: 'POST', body: { adhesionId } }),
    )
  }

  function deconnexion() {
    sequence++
    jetons.ecrire(null)
    moi.value = null
    charge.value = true
    void chargerLogoGarderie()
  }

  return {
    moi,
    charge,
    connecte,
    role,
    estPersonnel,
    estAdmin,
    estParent,
    adhesionCourante,
    planEffectif,
    enEssai,
    aFonctionnalite,
    logoGarderie,
    chargerLogoGarderie,
    accueil,
    chargerMoi,
    ouvrirSession,
    connexion,
    changerAdhesion,
    deconnexion,
  }
})
