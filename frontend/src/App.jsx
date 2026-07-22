import React, { useState, useEffect, useCallback, useRef } from 'react';
import { fetchOrderById } from './services/api';
import { socketService } from './services/socket';
import { OrderHeader } from './components/OrderHeader';
import { StatusTimeline } from './components/StatusTimeline';
import { RiderCard } from './components/RiderCard';
import { OrderItemsCard } from './components/OrderItemsCard';
import { MapView } from './components/MapView';
import { DevController } from './components/DevController';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Real-time tracking states
  const [riderLocation, setRiderLocation] = useState(null);
  const [lastLocationTime, setLastLocationTime] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isSimulatingStream, setIsSimulatingStream] = useState(false);

  // Reference to track active order ID
  const orderIdRef = useRef('ord_1001');

  /**
   * Step 3: Reconnect & Resync Logic.
   * On mount and after reconnecting, client MUST re-fetch REST state FIRST before subscribing.
   */
  const loadOrderAndSubscribe = useCallback(async (simulateError = false) => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch REST ground truth state FIRST
      const data = await fetchOrderById(orderIdRef.current, simulateError);
      setOrder(data);
      if (data?.location) {
        setRiderLocation(data.location);
        setLastLocationTime(Date.now());
      }

      // 2. Connect socket and re-subscribe ONLY after REST state is verified
      if (data.status !== 'DELIVERED') {
        socketService.connect();
        socketService.subscribeOrder(data.id);
      } else {
        // Battery/Data efficiency: unsubscribe immediately if DELIVERED
        socketService.unsubscribeOrder();
      }
    } catch (err) {
      console.error('[App] Failed to fetch order:', err);
      setError(err.message || 'Failed to load order state');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial Mount
  useEffect(() => {
    loadOrderAndSubscribe(false);

    // Socket Event Listeners
    const unsubStatus = socketService.onStatusUpdate((event) => {
      console.log('[SocketDelta] Received status update:', event);
      setOrder((prev) => (prev ? { ...prev, status: event.status } : prev));

      if (event.status === 'DELIVERED') {
        socketService.unsubscribeOrder();
      }
    });

    const unsubLocation = socketService.onLocationUpdate((event) => {
      console.log('[SocketDelta] Received location ping:', event);
      setRiderLocation({ lat: event.lat, lng: event.lng });
      setLastLocationTime(Date.now());
    });

    const unsubConn = socketService.onConnectionChange(({ isConnected, isReconnecting }) => {
      setIsConnected(isConnected);
      setIsReconnecting(isReconnecting);

      // Re-fetch REST state on reconnect before subscribing
      if (isConnected) {
        console.log('[Socket] Reconnected! Resyncing REST state before resubscribing...');
        loadOrderAndSubscribe(false);
      }
    });

    return () => {
      unsubStatus();
      unsubLocation();
      unsubConn();
      socketService.unsubscribeOrder();
    };
  }, [loadOrderAndSubscribe]);

  // Dev Stage Switch Handler
  const handleStatusChange = (newStatus) => {
    if (!order) return;
    setOrder((prev) => ({
      ...prev,
      status: newStatus
    }));

    if (newStatus === 'DELIVERED') {
      socketService.unsubscribeOrder();
      setIsSimulatingStream(false);
    }
  };

  // Toggle Live Rider GPS Simulation (Step 7)
  const handleToggleStream = () => {
    if (isSimulatingStream) {
      socketService.stopMockStream();
      setIsSimulatingStream(false);
    } else {
      socketService.startMockRiderStream();
      setIsSimulatingStream(true);
    }
  };

  return (
    <div className="app-container">
      {loading ? (
        <div className="loading-container" style={{ minHeight: '60vh', justifyContent: 'center' }}>
          <div className="spinner"></div>
          <div style={{ fontWeight: 600, color: '#9CA3AF' }}>Fetching REST ground truth state...</div>
          
          <div style={{ width: '80%', height: '14px' }} className="skeleton" />
          <div style={{ width: '60%', height: '14px' }} className="skeleton" />
        </div>
      ) : error ? (
        <div className="error-card">
          <AlertCircle size={40} color="#EF4444" />
          <div className="error-title">Unable to Load Order</div>
          <div className="error-msg">{error}</div>
          <button className="btn-retry" onClick={() => loadOrderAndSubscribe(false)}>
            <RefreshCw size={16} />
            Retry REST Fetch
          </button>
        </div>
      ) : (
        <>
          <OrderHeader order={order} />

          {/* Live Map (Step 4 & 5) - Mounted when OUT_FOR_DELIVERY or DELIVERED */}
          {(order.status === 'OUT_FOR_DELIVERY' || order.status === 'DELIVERED') && (
            <MapView
              riderLocation={riderLocation}
              lastLocationTime={lastLocationTime}
              isReconnecting={isReconnecting}
            />
          )}

          <StatusTimeline currentStatus={order.status} />

          {(order.status === 'OUT_FOR_DELIVERY' || order.status === 'DELIVERED') && (
            <RiderCard rider={order.rider} />
          )}

          <OrderItemsCard
            items={order.items}
            totalAmount={order.totalAmount}
            paymentMethod={order.paymentMethod}
          />
        </>
      )}

      {/* Dev Controls */}
      <DevController
        currentStatus={order?.status}
        onStatusChange={handleStatusChange}
        onSimulateError={() => loadOrderAndSubscribe(true)}
        onReload={() => loadOrderAndSubscribe(false)}
        isSimulatingStream={isSimulatingStream}
        onToggleStream={handleToggleStream}
        isReconnecting={isReconnecting}
        onToggleReconnecting={() => setIsReconnecting((prev) => !prev)}
      />
    </div>
  );
}
