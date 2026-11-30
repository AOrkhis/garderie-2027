import type { Jetons } from './types'

const CLE_JETONS = 'garderie2027.jetons'

// Origine du backend : vide en développement (proxy Vite), ex.
// https://xxx.up.railway.app en production (variable VITE_API_URL)
export const BASE_API = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(
  /\/$/,
  '',
)

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export const jetons = {
  lire(): Jetons | null {
    const brut = localStorage.getItem(CLE_JETONS)
    if (!brut) return null
    try {
      return JSON.parse(brut) as Jetons
    } catch {
      localStorage.removeItem(CLE_JETONS)
      return null
    }
  },
  ecrire(j: Jetons | null) {
    if (j) localStorage.setItem(CLE_JETONS, JSON.stringify(j))
    else localStorage.removeItem(CLE_JETONS)
  },
}

let rafraichissement: Promise<boolean> | null = null
let surDeconnexion: () => void = () => {}
export const definirSurDeconnexion = (fn: () => void) => (surDeconnexion = fn)

const DELAI_MS = 30_000
const DELAI_ENVOI_MS = 120_000

/** fetch avec délai : un serveur qui ne répond pas ne doit pas bloquer l'interface. */
async function requete(url: string, init: RequestInit, delai = DELAI_MS): Promise<Response> {
  const ctrl = new AbortController()
  const minuteur = setTimeout(() => ctrl.abort(), delai)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } catch (e) {
    throw new ApiError(
      (e as Error).name === 'AbortError'
        ? 'Le serveur met trop de temps à répondre. Réessayez dans un instant.'
        : 'Impossible de joindre le serveur. Vérifiez votre connexion.',
      0,
    )
  } finally {
    clearTimeout(minuteur)
  }
}

/**
 * Efface la session seulement si elle n'a pas changé entre-temps : une
 * vieille requête en échec ne doit pas effacer une connexion toute neuve.
 */
function terminerSession(ancienne: Jetons) {
  if (jetons.lire()?.refreshToken !== ancienne.refreshToken) return
  jetons.ecrire(null)
  surDeconnexion()
}

/** Rafraîchit la session en partageant la promesse en cours (pas de double appel). */
export function rafraichirSession(): Promise<boolean> {
  rafraichissement ??= rafraichir().finally(() => (rafraichissement = null))
  return rafraichissement
}

/** Vrai si le jeton JWT est expiré (ou illisible) — évite un appel voué au 401. */
export function jetonExpire(token: string): boolean {
  try {
    const p = JSON.parse(atob(token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return !p.exp || p.exp * 1000 <= Date.now() + 5_000
  } catch {
    return true
  }
}

async function rafraichir(): Promise<boolean> {
  const j = jetons.lire()
  if (!j) return false
  try {
    const res = await requete(`${BASE_API}/api/auth/rafraichir`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: j.refreshToken }),
    })
    if (!res.ok) return false
    const nouveaux = (await res.json()) as Jetons
    // Ne pas écraser une session ouverte pendant le rafraîchissement.
    if (jetons.lire()?.refreshToken === j.refreshToken) jetons.ecrire(nouveaux)
    return true
  } catch {
    return false
  }
}

function messageErreur(data: unknown, status: number): string {
  const m = (data as { message?: string | string[] } | null)?.message
  if (Array.isArray(m)) return m.join(' ')
  if (typeof m === 'string') return m
  if (status === 502 || status === 503 || status === 504)
    return 'Le serveur redémarre. Réessayez dans quelques secondes.'
  if (status >= 500) return 'Une erreur est survenue sur le serveur. Veuillez réessayer.'
  return 'Une erreur est survenue.'
}

/** Corps JSON tolérant : une page d'erreur HTML du proxy ne doit pas planter. */
async function lireCorps(res: Response): Promise<unknown> {
  const texte = await res.text()
  if (!texte) return null
  try {
    return JSON.parse(texte)
  } catch {
    return null
  }
}

export async function api<T = unknown>(
  chemin: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
  reessai = true,
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const j = jetons.lire()
  const estFormData = body instanceof FormData
  const res = await requete(
    `${BASE_API}/api${chemin}`,
    {
      method,
      headers: {
        ...(body !== undefined && !estFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && j ? { Authorization: `Bearer ${j.accessToken}` } : {}),
      },
      body: body === undefined ? undefined : estFormData ? body : JSON.stringify(body),
    },
    estFormData ? DELAI_ENVOI_MS : DELAI_MS,
  )

  if (res.status === 401 && auth && j && reessai) {
    if (await rafraichirSession()) return api<T>(chemin, options, false)
    terminerSession(j)
  }

  const data = await lireCorps(res)
  if (!res.ok) throw new ApiError(messageErreur(data, res.status), res.status)
  return data as T
}

/** Télécharge un binaire authentifié (logo, images…). */
export async function apiBlob(chemin: string, reessai = true): Promise<Blob> {
  const j = jetons.lire()
  const res = await requete(`${BASE_API}/api${chemin}`, {
    headers: j ? { Authorization: `Bearer ${j.accessToken}` } : {},
  })
  if (res.status === 401 && j && reessai) {
    if (await rafraichirSession()) return apiBlob(chemin, false)
    terminerSession(j)
  }
  if (!res.ok) throw new ApiError('Erreur de téléchargement.', res.status)
  return res.blob()
}
