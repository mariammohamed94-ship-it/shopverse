import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() { return { service: 'auth-service', status: 'ok' }; }

  @Get('health')
  health() { return { service: 'auth-service', status: 'ok', time: new Date().toISOString() }; }
}
