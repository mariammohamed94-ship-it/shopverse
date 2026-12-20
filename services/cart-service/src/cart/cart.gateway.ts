import { ConnectedSocket, OnGatewayConnection, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';

/**
 * Real-time feature (WebSockets, socket.io).
 * A client connects with its JWT (handshake.auth.token), joins a private room
 * "user:<id>" and receives `cart:updated` every time its cart changes -
 * from any tab or device.
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class CartGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    try {
      const token = (client.handshake.auth as any)?.token || String(client.handshake.headers.authorization || '').replace('Bearer ', '');
      const user: any = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
      client.data.user = user;
      client.join(`user:${user.sub}`);
      client.emit('cart:connected', { userId: user.sub });
    } catch {
      client.emit('cart:error', 'Unauthorized');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('cart:ping')
  ping(@ConnectedSocket() client: Socket) { return { event: 'cart:pong', data: { t: Date.now(), userId: client.data.user?.sub } }; }

  emitCart(userId: string, cart: unknown) { this.server?.to(`user:${userId}`).emit('cart:updated', cart); }
}
