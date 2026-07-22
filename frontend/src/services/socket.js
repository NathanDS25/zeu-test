import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

class SocketService {
  constructor() {
    this.socket = null;
    this.subscribedOrderId = null;
    this.listeners = {
      status: [],
      location: [],
      connectionChange: []
    };
    this.mockInterval = null;
  }

  /**
   * Initializes socket connection after initial REST fetch resolves.
   */
  connect() {
    if (this.socket) return;

    this.socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      transports: ['websocket', 'polling']
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected with ID:', this.socket.id);
      this._emitConnectionState(true, false);
    });

    this.socket.on('disconnect', (reason) => {
      console.warn('[Socket] Disconnected:', reason);
      this._emitConnectionState(false, true);
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
      this._emitConnectionState(false, true);
    });

    // Listen for server delta events
    this.socket.on('order_update', (event) => {
      this._handleServerEvent(event);
    });
  }

  /**
   * Subscribe to order room.
   * Note: Client MUST re-fetch REST state FIRST on reconnect before calling subscribeOrder.
   */
  subscribeOrder(orderId) {
    if (!orderId) return;
    this.subscribedOrderId = orderId;

    if (this.socket && this.socket.connected) {
      console.log(`[Socket] Emitting subscribe:order for #${orderId}`);
      this.socket.emit('subscribe:order', { order_id: orderId });
    }
  }

  /**
   * Teardown socket channel subscription to prevent battery/data waste.
   */
  unsubscribeOrder() {
    if (this.subscribedOrderId && this.socket && this.socket.connected) {
      console.log(`[Socket] Unsubscribing from #${this.subscribedOrderId}`);
      this.socket.emit('unsubscribe:order', { order_id: this.subscribedOrderId });
    }
    this.subscribedOrderId = null;
    this.stopMockStream();
  }

  disconnect() {
    this.unsubscribeOrder();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Listener registration
  onStatusUpdate(callback) {
    this.listeners.status.push(callback);
    return () => {
      this.listeners.status = this.listeners.status.filter((cb) => cb !== callback);
    };
  }

  onLocationUpdate(callback) {
    this.listeners.location.push(callback);
    return () => {
      this.listeners.location = this.listeners.location.filter((cb) => cb !== callback);
    };
  }

  onConnectionChange(callback) {
    this.listeners.connectionChange.push(callback);
    return () => {
      this.listeners.connectionChange = this.listeners.connectionChange.filter((cb) => cb !== callback);
    };
  }

  _emitConnectionState(isConnected, isReconnecting) {
    this.listeners.connectionChange.forEach((cb) => cb({ isConnected, isReconnecting }));
  }

  _handleServerEvent(event) {
    if (!event) return;
    if (event.type === 'status') {
      this.listeners.status.forEach((cb) => cb(event));
    } else if (event.type === 'location') {
      this.listeners.location.forEach((cb) => cb(event));
    }
  }

  /**
   * Mock Real-time Emitter for standalone dev testing (Step 7).
   * Simulates rider moving along Koramangala route towards customer.
   */
  startMockRiderStream(startLat = 12.9352, startLng = 77.6245) {
    this.stopMockStream();

    let step = 0;
    // Simulated GPS route points
    const route = [
      { lat: 12.9330, lng: 77.6210 },
      { lat: 12.9340, lng: 77.6225 },
      { lat: 12.9352, lng: 77.6245 },
      { lat: 12.9365, lng: 77.6260 },
      { lat: 12.9378, lng: 77.6278 },
      { lat: 12.9390, lng: 77.6295 }
    ];

    console.log('[DevMock] Started live rider GPS simulation stream (3.5s pings)');

    this.mockInterval = setInterval(() => {
      step = (step + 1) % route.length;
      const point = route[step];

      const locationEvent = {
        type: 'location',
        lat: point.lat,
        lng: point.lng,
        ts: Date.now()
      };

      this.listeners.location.forEach((cb) => cb(locationEvent));
    }, 3500);
  }

  stopMockStream() {
    if (this.mockInterval) {
      clearInterval(this.mockInterval);
      this.mockInterval = null;
      console.log('[DevMock] Stopped live rider GPS simulation');
    }
  }
}

export const socketService = new SocketService();
