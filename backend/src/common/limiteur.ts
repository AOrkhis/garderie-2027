import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Limiteur en mémoire (fenêtre fixe) pour les routes publiques qui envoient
 * des courriels : empêche d'inonder une boîte ou d'abuser du service d'envoi.
 * Une seule instance backend → la mémoire du processus suffit.
 */
export class Limiteur {
  private readonly compteurs = new Map<string, { n: number; debut: number }>();

  constructor(
    private readonly max: number,
    private readonly fenetreMs: number,
  ) {}

  verifier(cle: string) {
    const maintenant = Date.now();
    if (this.compteurs.size > 10_000) this.purger(maintenant);
    const c = this.compteurs.get(cle);
    if (!c || maintenant - c.debut >= this.fenetreMs) {
      this.compteurs.set(cle, { n: 1, debut: maintenant });
      return;
    }
    if (c.n >= this.max)
      throw new HttpException(
        `Trop de demandes. Réessayez dans ${Math.ceil((this.fenetreMs - (maintenant - c.debut)) / 60_000)} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    c.n += 1;
  }

  private purger(maintenant: number) {
    for (const [k, c] of this.compteurs)
      if (maintenant - c.debut >= this.fenetreMs) this.compteurs.delete(k);
  }
}
