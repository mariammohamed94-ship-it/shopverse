import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto, PollQueryDto } from './dto/notification.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** called by other services (internal key) */
  @Post('internal') @Roles('admin')
  create(@Body() dto: CreateNotificationDto) { return this.notifications.create(dto); }

  @Get() list(@CurrentUser() u: AuthUser) { return this.notifications.list(u); }
  @Get('unread-count') unread(@CurrentUser() u: AuthUser) { return this.notifications.unreadCount(u); }

  @Get('poll')
  poll(@CurrentUser() u: AuthUser, @Query() q: PollQueryDto) {
    return this.notifications.poll(u, q.since ? new Date(q.since) : new Date(), q.timeout ?? Number(process.env.POLL_TIMEOUT_SEC || 25));
  }

  @Patch('read-all') readAll(@CurrentUser() u: AuthUser) { return this.notifications.markAllRead(u); }
  @Patch(':id/read') read(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() u: AuthUser) { return this.notifications.markRead(id, u); }
}
