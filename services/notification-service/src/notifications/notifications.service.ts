import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { CreateNotificationDto } from './dto/notification.dto';
import { AuthUser } from '../common/current-user.decorator';

type Waiter = (n: any) => void;

@Injectable()
export class NotificationsService {
  /** Real-time feature (long polling): parked HTTP requests, keyed by the id they are waiting for. */
  private readonly waiters = new Map<string, Set<Waiter>>();
  constructor(@InjectModel(Notification.name) private readonly model: Model<NotificationDocument>) {}

  private idsFor(user: AuthUser) { return user.role === 'admin' ? [user.sub, 'admin'] : [user.sub]; }

  async create(dto: CreateNotificationDto) {
    const n = await this.model.create(dto);
    const set = this.waiters.get(dto.userId);
    if (set) { for (const wake of [...set]) wake(n); }   // release every parked long-poll request of that user
    return n;
  }

  list(user: AuthUser, limit = 30) {
    return this.model.find({ userId: { $in: this.idsFor(user) } }).sort({ createdAt: -1 }).limit(limit).lean();
  }

  async unreadCount(user: AuthUser) {
    return { count: await this.model.countDocuments({ userId: { $in: this.idsFor(user) }, read: false }) };
  }

  async markRead(id: string, user: AuthUser) {
    const n = await this.model.findOneAndUpdate({ _id: id, userId: { $in: this.idsFor(user) } }, { read: true }, { new: true });
    if (!n) throw new NotFoundException('Notification not found');
    return n;
  }

  async markAllRead(user: AuthUser) {
    const r = await this.model.updateMany({ userId: { $in: this.idsFor(user) }, read: false }, { read: true });
    return { updated: r.modifiedCount };
  }

  /**
   * LONG POLLING: if notifications newer than `since` exist they are returned immediately;
   * otherwise the request is held open until one arrives or the timeout (default 25s) expires.
   * The client then immediately issues the next poll using the returned `timestamp`.
   */
  async poll(user: AuthUser, since: Date, timeoutSec: number) {
    const ids = this.idsFor(user);
    const existing = await this.model.find({ userId: { $in: ids }, createdAt: { $gt: since } }).sort({ createdAt: 1 }).limit(50).lean();
    if (existing.length) return { notifications: existing, timestamp: new Date((existing[existing.length - 1] as any).createdAt).toISOString(), timedOut: false };

    return new Promise<any>((resolve) => {
      const cleanup = () => ids.forEach((id) => { const s = this.waiters.get(id); s?.delete(wake); if (s && s.size === 0) this.waiters.delete(id); });
      const timer = setTimeout(() => { cleanup(); resolve({ notifications: [], timestamp: since.toISOString(), timedOut: true }); }, timeoutSec * 1000);
      const wake: Waiter = (n) => { clearTimeout(timer); cleanup(); resolve({ notifications: [n], timestamp: new Date(n.createdAt).toISOString(), timedOut: false }); };
      ids.forEach((id) => { if (!this.waiters.has(id)) this.waiters.set(id, new Set()); this.waiters.get(id)!.add(wake); });
    });
  }
}
