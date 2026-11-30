import { debutSession, durees, inactiviteS, resteSession } from './session';

describe('Session', () => {
  const JOUR = 24 * 3600;
  beforeEach(() =>
    jest.useFakeTimers().setSystemTime(new Date('2026-11-30T12:00:00Z')),
  );
  afterEach(() => jest.useRealTimers());

  it('inactivité par défaut : 30 minutes', () => {
    expect(inactiviteS()).toBe(30 * 60);
  });

  it('jetons : accès 15 min, rafraîchissement 30 min en début de session', () => {
    expect(durees(debutSession())).toEqual({
      acces: 15 * 60,
      rafraichissement: 30 * 60,
    });
  });

  it('les jetons ne dépassent jamais la fin de la session (7 jours)', () => {
    const debut = debutSession() - 7 * JOUR + 10 * 60; // il reste 10 minutes
    expect(durees(debut)).toEqual({
      acces: 10 * 60,
      rafraichissement: 10 * 60,
    });
  });

  it('session expirée après 7 jours, même active', () => {
    expect(resteSession(debutSession() - 7 * JOUR - 1)).toBeLessThanOrEqual(0);
    expect(resteSession(debutSession() - 6 * JOUR)).toBeGreaterThan(0);
  });

  it('ancien jeton sans début de session : considéré expiré', () => {
    expect(resteSession(undefined)).toBe(0);
  });
});
