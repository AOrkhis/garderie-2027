/**
 * Règles de session :
 * - inactivité : le jeton de rafraîchissement expire après INACTIVITE sans
 *   aucun appel ; chaque rafraîchissement repousse ce délai ;
 * - durée maximale : une session ouverte à la connexion ne peut pas être
 *   prolongée au-delà de DUREE_MAX, même en étant actif.
 */
// Lus à l'appel (et non à l'import) : le .env est chargé après les imports.
export const inactiviteS = () =>
  Number(process.env.SESSION_INACTIVITE_MINUTES || 30) * 60;
const dureeMaxS = () =>
  Number(process.env.SESSION_DUREE_MAX_JOURS || 7) * 24 * 3600;
const ACCES_S = 15 * 60;

const maintenant = () => Math.floor(Date.now() / 1000);

/** Secondes restantes avant la fin forcée de la session (≤ 0 : expirée). */
export const resteSession = (debut: number | undefined) =>
  typeof debut === 'number' ? debut + dureeMaxS() - maintenant() : 0;

/** Durées de vie des jetons, plafonnées par la fin de session. */
export function durees(debut: number) {
  const reste = Math.max(1, resteSession(debut));
  return {
    acces: Math.min(ACCES_S, reste),
    rafraichissement: Math.min(inactiviteS(), reste),
  };
}

export const debutSession = () => maintenant();
