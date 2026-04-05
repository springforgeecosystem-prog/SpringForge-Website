import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.enableCors({ origin: '*' });
  app.setGlobalPrefix('api');
  
  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  console.log(`SpringForge backend running on http://localhost:${port}`);
}
bootstrap();
