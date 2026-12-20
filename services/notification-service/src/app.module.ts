import { Module, ValidationPipe } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { LoggingInterceptor } from './common/logging.interceptor';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    // every microservice owns its own MongoDB database
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shopverse_notifications', dbName: process.env.MONGO_DB || undefined }),
    }),
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, transform: true }) },
  ],
})
export class AppModule {}
