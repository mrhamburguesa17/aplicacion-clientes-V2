import { EventEmitter } from 'events';

type OrderEvent =
  | { type: 'order_created'; payload: { id: number } }
  | { type: 'order_status_changed'; payload: { id: number; status: string } };

class Bus extends EventEmitter {
  emitEvent(e: OrderEvent) {
    this.emit('event', e);
  }
  onEvent(cb: (e: OrderEvent) => void) {
    this.on('event', cb);
  }
  offEvent(cb: (e: OrderEvent) => void) {
    this.off('event', cb);
  }
}

export const bus = new Bus();

