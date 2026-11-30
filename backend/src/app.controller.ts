import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppService } from './app.service';
import { Public } from './common/auth.decorators';
import { ForfaitsService } from './common/forfaits.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly forfaitsService: ForfaitsService,
    private readonly dataSource: DataSource,
  ) {}

  /** Santé : vérifie que la base répond (diagnostic et sonde Railway). */
  @Public()
  @Get('sante')
  async sante() {
    const debut = Date.now();
    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise((_, r) => setTimeout(() => r(new Error('délai')), 5_000)),
      ]);
    } catch {
      throw new ServiceUnavailableException('Base de données injoignable.');
    }
    return { ok: true, baseMs: Date.now() - debut };
  }

  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  /** Grille tarifaire publique (page d'accueil, paramètres). */
  @Public()
  @Get('forfaits')
  forfaits() {
    return this.forfaitsService.public();
  }
}
