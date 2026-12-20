import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = Number(process.env.PORT) || 4003;
  await app.listen(port, '0.0.0.0');
  console.log(`[${process.env.SERVICE_NAME || 'cart-service'}] listening on port ${port}`);
}
bootstrap();
