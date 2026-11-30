import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { TypeEntree } from '../common/enums';
import { MailService } from '../common/mail.service';
import {
  Enfant,
  EntreeJournal,
  Garderie,
  ParentEnfant,
  Utilisateur,
} from '../entities';
import { JournalService } from './journal.service';

const MOMENTS: Record<string, string> = {
  DEJEUNER: 'Déjeuner',
  COLLATION_AM: 'Collation du matin',
  DINER: 'Dîner',
  COLLATION_PM: "Collation de l'après-midi",
  SOUPER: 'Souper',
};
const QUANTITES: Record<string, string> = {
  TOUT: 'tout mangé',
  BIEN: 'bien mangé',
  UN_PEU: 'un peu mangé',
  RIEN: 'rien mangé',
};
const HUMEURS: Record<string, string> = {
  JOYEUX: 'joyeux',
  CALME: 'calme',
  FATIGUE: 'fatigué',
  TRISTE: 'triste',
  AGITE: 'agité',
};

const heure = (h: string | null) =>
  h ? h.slice(0, 5).replace(':', ' h ') : '—';
const duree = (min: number) =>
  min >= 60
    ? `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`
    : `${min} min`;

/** Envoie aux parents le résumé de la journée de leur enfant au moment de son départ. */
@Injectable()
export class ResumeParentsService {
  private readonly logger = new Logger('ResumeParents');

  constructor(
    private readonly mail: MailService,
    @InjectRepository(EntreeJournal)
    private readonly entrees: Repository<EntreeJournal>,
    @InjectRepository(ParentEnfant)
    private readonly liens: Repository<ParentEnfant>,
    @InjectRepository(Utilisateur)
    private readonly utilisateurs: Repository<Utilisateur>,
  ) {}

  /** Ne bloque jamais la requête du personnel : les erreurs sont seulement journalisées. */
  envoyerApresDepart(garderie: Garderie, enfants: Enfant[], date: string) {
    if (!garderie.resumeQuotidienParents) return;
    void Promise.all(
      enfants.map((e) => this.envoyerPour(garderie, e, date)),
    ).catch((err) =>
      this.logger.error(`Résumé non envoyé : ${(err as Error).message}`),
    );
  }

  private async envoyerPour(garderie: Garderie, enfant: Enfant, date: string) {
    const liens = await this.liens.findBy({ enfantId: enfant.id });
    if (!liens.length) return;
    const parents = await this.utilisateurs.findBy({
      id: In(liens.map((l) => l.parentId)),
      actif: true,
    });
    if (!parents.length) return;
    const entrees = await this.entrees.find({
      where: { enfantId: enfant.id, garderieId: garderie.id, date },
      relations: { photos: true },
      order: { heure: 'ASC', id: 'ASC' },
    });
    const r = JournalService.resume(entrees);
    const lignes = [
      `Arrivée ${heure(r.arrivee)} · départ ${heure(r.depart)}`,
      ...r.repas.map(
        (x) =>
          `${MOMENTS[x.moment] ?? 'Repas'} : ${QUANTITES[x.quantite] ?? '—'}${x.menu ? ` (${x.menu})` : ''}`,
      ),
      r.siesteMinutes ? `Sieste : ${duree(r.siesteMinutes)}` : null,
      r.humeur ? `Humeur : ${HUMEURS[r.humeur] ?? r.humeur}` : null,
      r.nombreActivites
        ? `${r.nombreActivites} activité${r.nombreActivites > 1 ? 's' : ''}`
        : null,
      r.nombrePhotos
        ? `${r.nombrePhotos} photo${r.nombrePhotos > 1 ? 's' : ''}`
        : null,
    ].filter(Boolean);
    const remarques = entrees
      .filter((e) => e.type === TypeEntree.REMARQUE)
      .map((e) => (e.donnees as Record<string, string>).texte)
      .filter(Boolean);
    for (const p of parents)
      await this.mail.envoyer(
        p.courriel,
        `La journée de ${enfant.prenom} — ${garderie.nom}`,
        [
          `Bonjour ${p.prenom},`,
          `Voici le résumé de la journée de ${enfant.prenom} :`,
          lignes.map((l) => `• ${l}`).join('\n'),
          remarques.length
            ? `Mot de l'équipe :\n${remarques.map((t) => `« ${t} »`).join('\n')}`
            : '',
          'Retrouvez le détail heure par heure et les photos dans votre espace parent.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        `${this.mail.frontendUrl}/parent/enfants/${enfant.id}`,
        'Voir la journée complète',
      );
  }
}
