import { setDefaultResultOrder } from 'node:dns';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { validationPipe } from './common/validation';

// Préférer IPv4 : sur certains hébergeurs (Railway…), l'IPv6 vers des services
// externes comme SMTP Gmail se bloque et fait patienter les requêtes.
setDefaultResultOrder('ipv4first');

async function bootstrap() {
  // rawBody : requis pour vérifier la signature des webhooks Stripe.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  // Derrière le proxy Railway : vraie IP du client (limiteur d'inscriptions).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
  });
  app.useGlobalPipes(validationPipe);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
