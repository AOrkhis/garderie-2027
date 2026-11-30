import { jetonExpire, jetons, rafraichirSession } from '@/api/client'

/**
 * Déconnexion automatique après une période sans activité (clic, touche,
 * défilement, toucher). La dernière activité est partagée entre les onglets
 * via localStorage : être actif dans un onglet garde les autres connectés.
 *
 * Tant que l'utilisateur est actif, la session serveur est rafraîchie avant
 * l'expiration du jeton (le serveur applique lui aussi le délai d'inactivité).
 */

const CLE_ACTIVITE = 'garderie2027.activite'
const DELAI_DEFAUT_S = 30 * 60
const AVERTISSEMENT_MS = 60_000
const EVENEMENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const

const delaiMs = () => (jetons.lire()?.inactivite ?? DELAI_DEFAUT_S) * 1000
const derniere = () => Number(localStorage.getItem(CLE_ACTIVITE)) || Date.now()

export function noterActivite() {
  localStorage.setItem(CLE_ACTIVITE, String(Date.now()))
}

/** Vrai si la dernière activité connue est plus ancienne que le délai. */
export const inactifDepuisTropLongtemps = () =>
  !!localStorage.getItem(CLE_ACTIVITE) && Date.now() - derniere() > delaiMs()

/** Secondes restantes avant l'expiration du jeton d'accès (0 si illisible). */
function resteAcces(token: string): number {
  try {
    const p = JSON.parse(atob(token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return p.exp ? p.exp - Date.now() / 1000 : 0
  } catch {
    return 0
  }
}

export function surveillerInactivite(options: {
  estConnecte: () => boolean
  avertir: (restantMs: number) => void
  deconnecter: () => void
}) {
  let derniereNote = 0
  let averti = false

  const surActivite = () => {
    const maintenant = Date.now()
    if (maintenant - derniereNote < 5_000) return // au plus une écriture toutes les 5 s
    derniereNote = maintenant
    averti = false
    noterActivite()
    // Garder la session serveur vivante : rafraîchir le jeton peu avant son expiration.
    const j = jetons.lire()
    if (options.estConnecte() && j && !jetonExpire(j.accessToken) && resteAcces(j.accessToken) < 5 * 60)
      void rafraichirSession()
  }

  const verifier = () => {
    if (!options.estConnecte()) return
    const inactif = Date.now() - derniere()
    if (inactif > delaiMs()) {
      averti = false
      options.deconnecter()
    } else if (!averti && inactif > delaiMs() - AVERTISSEMENT_MS) {
      averti = true
      options.avertir(delaiMs() - inactif)
    }
  }

  for (const e of EVENEMENTS) window.addEventListener(e, surActivite, { passive: true })
  // Retour sur l'onglet (téléphone en veille, autre application…) : vérifier tout de suite.
  document.addEventListener('visibilitychange', () => !document.hidden && verifier())
  setInterval(verifier, 15_000)
}
