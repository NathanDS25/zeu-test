import React from 'react';
import { Phone, Star, ShieldCheck, Bike } from 'lucide-react';

export function RiderCard({ rider }) {
  if (!rider) return null;

  return (
    <div className="info-card rider-card-container">
      <div className="card-header-clean">
        <div className="card-title-text">DELIVERY PARTNER</div>
        <div className="safety-badge">
          <ShieldCheck size={12} />
          <span>Safety Verified</span>
        </div>
      </div>
      
      <div className="rider-profile">
        <div className="rider-info">
          <div className="rider-avatar">
            {rider.name.charAt(0)}
          </div>
          <div className="rider-details">
            <div className="rider-name">{rider.name}</div>
            <div className="rider-subtext">
              <span className="rating-pill">
                <Star size={11} fill="#F59E0B" color="#F59E0B" />
                {rider.rating}
              </span>
              <span className="dot-divider">•</span>
              <span className="vehicle-text">{rider.vehicle}</span>
            </div>
          </div>
        </div>

        <a href={`tel:${rider.phone}`} className="btn-call" title="Call Delivery Partner">
          <Phone size={16} />
          <span>Call</span>
        </a>
      </div>
    </div>
  );
}
