import React, { useState, useEffect, useCallback } from 'react';
import { fetchOrderById } from './services/api';
import { OrderHeader } from './components/OrderHeader';
import { StatusTimeline } from './components/StatusTimeline';
import { RiderCard } from './components/RiderCard';
import { OrderItemsCard } from './components/OrderItemsCard';
import { DevController } from './components/DevController';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrder = useCallback(async (simulateError = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrderById('ord_1001', simulateError);
      setOrder(data);
    } catch (err) {
      console.error('[App] Failed to fetch order:', err);
      setError(err.message || 'Failed to load order state');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  const handleStatusChange = (newStatus) => {
    if (!order) return;
    setOrder((prev) => ({
      ...prev,
      status: newStatus
    }));
  };

  return (
    <div className="app-container">
      {loading ? (
        <div className="loading-container" style={{ minHeight: '60vh', justifyContent: 'center' }}>
          <div className="spinner"></div>
          <div style={{ fontWeight: 600, color: '#9CA3AF' }}>Fetching order state from REST API...</div>
          
          <div style={{ width: '80%', height: '14px' }} className="skeleton" />
          <div style={{ width: '60%', height: '14px' }} className="skeleton" />
        </div>
      ) : error ? (
        <div className="error-card">
          <AlertCircle size={40} color="#EF4444" />
          <div className="error-title">Unable to Load Order</div>
          <div className="error-msg">{error}</div>
          <button className="btn-retry" onClick={() => loadOrder(false)}>
            <RefreshCw size={16} />
            Retry REST Fetch
          </button>
        </div>
      ) : (
        <>
          <OrderHeader order={order} />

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

      {/* Dev Controller to test different status stages & REST loading/error states */}
      <DevController
        currentStatus={order?.status}
        onStatusChange={handleStatusChange}
        onSimulateError={() => loadOrder(true)}
        onReload={() => loadOrder(false)}
      />
    </div>
  );
}
