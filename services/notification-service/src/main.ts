import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = Number(process.env.PORT) || 4007;
  await app.listen(port, '0.0.0.0');
  console.log(`[${process.env.SERVICE_NAME || 'notification-service'}] listening on port ${port}`);
}
bootstrap();
