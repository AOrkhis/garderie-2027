import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnfantsModule } from '../enfants/enfants.module';
import {
  Enfant,
  EntreeJournal,
  Garderie,
  ParentEnfant,
  Utilisateur,
} from '../entities';
import { PhotosModule } from '../photos/photos.module';
import { JournalController } from './journal.controller';
import { JournalService } from './journal.service';
import { ResumeParentsService } from './resume-parents.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EntreeJournal,
      Enfant,
      Garderie,
      ParentEnfant,
      Utilisateur,
    ]),
    EnfantsModule,
    PhotosModule,
  ],
  controllers: [JournalController],
  providers: [JournalService, ResumeParentsService],
})
export class JournalModule {}
