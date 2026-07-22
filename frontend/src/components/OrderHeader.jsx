import React from 'react';
import { MapPin, Navigation, Radio } from 'lucide-react';

export function OrderHeader({ order }) {
  if (!order) return null;

  const isDelivered = order.status === 'DELIVERED';

  return (
    <>
      <header className="app-header">
        <div className="brand-badge">
          <div className="brand-logo">ZEU</div>
          <span className="express-tag">EXPRESS 10M</span>
        </div>
        <div className="live-pill">
          <span className="live-dot"></span>
          <span className="order-id-text">#{order.id}</span>
        </div>
      </header>

      <div className="eta-card">
        {isDelivered ? (
          <div className="delivered-banner">
            <div className="status-label">ORDER COMPLETED</div>
            <div className="eta-time delivered-text">Order Delivered</div>
            <div className="eta-subtitle">Thank you for ordering with ZEU Express</div>
          </div>
        ) : (
          <div>
            <div className="status-label">ESTIMATED ARRIVAL</div>
            <div className="eta-time">{order.eta}</div>
            
            {/* Visual ETA Progress Bar */}
            <div className="eta-progress-bar">
              <div className="eta-progress-fill"></div>
            </div>

            <div className="address-row">
              <MapPin size={15} className="address-icon" />
              <span className="address-text">{order.deliveryAddress}</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
