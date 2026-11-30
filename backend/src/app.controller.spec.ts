import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ageEnMois, groupePourAge } from './common/age';
import { ForfaitsService } from './common/forfaits.service';
import { GROUPES_PAR_DEFAUT } from './common/groupes-defaut';
import { Limiteur } from './common/limiteur';

describe('AppController — santé', () => {
  const controleur = (query: () => Promise<unknown>) =>
    new AppController(
      new AppService(),
      {} as ForfaitsService,
      { query } as unknown as DataSource,
    );

  it('répond ok quand la base répond', async () => {
    const r = await controleur(() => Promise.resolve([{ 1: 1 }])).sante();
    expect(r.ok).toBe(true);
  });

  it('renvoie 503 quand la base est en erreur', async () => {
    await expect(
      controleur(() => Promise.reject(new Error('down'))).sante(),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

describe('Limiteur', () => {
  it('bloque au-delà du maximum, par clé', () => {
    const l = new Limiteur(2, 60_000);
    l.verifier('a');
    l.verifier('a');
    expect(() => l.verifier('a')).toThrow(HttpException);
    expect(() => l.verifier('b')).not.toThrow();
  });

  it('se réinitialise après la fenêtre', () => {
    jest.useFakeTimers();
    const l = new Limiteur(1, 1_000);
    l.verifier('a');
    expect(() => l.verifier('a')).toThrow(HttpException);
    jest.advanceTimersByTime(1_001);
    expect(() => l.verifier('a')).not.toThrow();
    jest.useRealTimers();
  });
});

describe('Affectation par âge', () => {
  const groupes = GROUPES_PAR_DEFAUT.map((g, i) => ({ ...g, id: i + 1 }));
  const nom = (mois: number) => groupePourAge(groupes, mois)?.nom ?? null;

  it('calcule l’âge en mois révolus', () => {
    expect(ageEnMois('2024-05-15', '2026-05-14')).toBe(23);
    expect(ageEnMois('2024-05-15', '2026-05-15')).toBe(24);
  });

  it.each([
    [0, 'Pouponnière'],
    [17, 'Pouponnière'],
    [18, 'Petits Pas'],
    [23, 'Petits Pas'],
    [24, 'Explorateurs'],
    [47, 'Explorateurs'],
    [48, 'Pré-scolaires'],
    [71, 'Pré-scolaires'],
    [72, null],
  ])('%i mois → %s', (mois, attendu) => {
    expect(nom(mois)).toBe(attendu);
  });
});
