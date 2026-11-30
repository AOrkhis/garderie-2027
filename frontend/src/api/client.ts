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
    return brut ? (JSON.parse(brut) as Jetons) : null
  },
  ecrire(j: Jetons | null) {
    if (j) localStorage.setItem(CLE_JETONS, JSON.stringify(j))
    else localStorage.removeItem(CLE_JETONS)
  },
}

let rafraichissement: Promise<boolean> | null = null
let surDeconnexion: () => void = () => {}
export const definirSurDeconnexion = (fn: () => void) => (surDeconnexion = fn)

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
  const res = await fetch(`${BASE_API}/api/auth/rafraichir`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: j.refreshToken }),
  })
  if (!res.ok) return false
  jetons.ecrire(await res.json())
  return true
}

function messageErreur(data: unknown, status: number): string {
  const m = (data as { message?: string | string[] } | null)?.message
  if (Array.isArray(m)) return m.join(' ')
  if (typeof m === 'string') return m
  if (status >= 500) return 'Une erreur est survenue sur le serveur. Veuillez réessayer.'
  return 'Une erreur est survenue.'
}

export async function api<T = unknown>(
  chemin: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
  reessai = true,
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const j = jetons.lire()
  const estFormData = body instanceof FormData
  let res: Response
  try {
    res = await fetch(`${BASE_API}/api${chemin}`, {
      method,
      headers: {
        ...(body !== undefined && !estFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && j ? { Authorization: `Bearer ${j.accessToken}` } : {}),
      },
      body: body === undefined ? undefined : estFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion.', 0)
  }

  if (res.status === 401 && auth && j && reessai) {
    if (await rafraichirSession()) return api<T>(chemin, options, false)
    jetons.ecrire(null)
    surDeconnexion()
  }

  const texte = await res.text()
  const data = texte ? JSON.parse(texte) : null
  if (!res.ok) throw new ApiError(messageErreur(data, res.status), res.status)
  return data as T
}

/** Télécharge un binaire authentifié (logo, images…). */
export async function apiBlob(chemin: string, reessai = true): Promise<Blob> {
  const j = jetons.lire()
  let res: Response
  try {
    res = await fetch(`${BASE_API}/api${chemin}`, {
      headers: j ? { Authorization: `Bearer ${j.accessToken}` } : {},
    })
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion.', 0)
  }
  if (res.status === 401 && j && reessai) {
    if (await rafraichirSession()) return apiBlob(chemin, false)
    jetons.ecrire(null)
    surDeconnexion()
  }
  if (!res.ok) throw new ApiError('Erreur de téléchargement.', res.status)
  return res.blob()
}
