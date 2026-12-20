import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, interval, merge } from 'rxjs';
import { map } from 'rxjs/operators';

export interface StockEvent { productId: string; quantity: number; reason: string; at: string }

/**
 * Real-time feature (SSE): an in-memory event bus. InventoryService publishes
 * a StockEvent whenever stock changes and every connected EventSource client
 * receives it through GET /inventory/stream.
 */
@Injectable()
export class StockEventsService {
  private readonly bus = new Subject<StockEvent>();
  publish(e: Omit<StockEvent, 'at'>) { this.bus.next({ ...e, at: new Date().toISOString() }); }
  stream(): Observable<MessageEvent> {
    const stock = this.bus.pipe(map((e) => ({ type: 'stock', data: e }) as MessageEvent));
    const heartbeat = interval(15000).pipe(map(() => ({ type: 'heartbeat', data: { t: Date.now() } }) as MessageEvent));
    return merge(stock, heartbeat);
  }
}
