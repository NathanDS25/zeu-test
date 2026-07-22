import React from 'react';
import { ShoppingBag } from 'lucide-react';

export function OrderItemsCard({ items, totalAmount, paymentMethod }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="info-card">
      <div className="card-title-row">
        <ShoppingBag size={16} color="#9CA3AF" />
        <span>ORDER ITEMS ({items.length})</span>
      </div>

      <div>
        {items.map((item, idx) => (
          <div key={idx} className="item-row">
            <div className="item-qty-name">
              <span className="item-qty">{item.qty}x</span>
              <span>{item.name}</span>
              {item.weight && <span style={{ color: '#6B7280', fontSize: '0.75rem', marginLeft: '6px' }}>({item.weight})</span>}
            </div>
            <div className="item-price">₹{item.price * item.qty}</div>
          </div>
        ))}
      </div>

      <div className="item-row" style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.1)', fontWeight: 700 }}>
        <div style={{ color: '#F9FAFB' }}>
          Total Bill <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 500 }}>({paymentMethod})</span>
        </div>
        <div className="item-price" style={{ color: '#10B981', fontSize: '1rem', fontWeight: 700 }}>
          ₹{totalAmount}
        </div>
      </div>
    </div>
  );
}
