import React from 'react';
import { Package, CheckCircle2, ShoppingBag, Truck, Check } from 'lucide-react';
import { ORDER_STAGES, STAGE_CONFIG } from '../mock/mockData';

const ICON_MAP = {
  Package: Package,
  CheckCircle2: CheckCircle2,
  ShoppingBag: ShoppingBag,
  Truck: Truck
};

export function StatusTimeline({ currentStatus }) {
  const currentIndex = ORDER_STAGES.indexOf(currentStatus);

  return (
    <div className="timeline-container">
      <div className="timeline-title">Order Status</div>
      <div className="timeline">
        {ORDER_STAGES.map((stage, idx) => {
          const config = STAGE_CONFIG[stage];
          const isCompleted = idx < currentIndex;
          const isActive = idx === currentIndex;
          const IconComponent = ICON_MAP[config.icon] || Package;

          let stepClass = 'timeline-step';
          if (isCompleted) stepClass += ' completed';
          if (isActive) stepClass += ' active';

          return (
            <div key={stage} className={stepClass}>
              <div className="step-icon-wrapper">
                {isCompleted ? (
                  <Check size={18} strokeWidth={3} />
                ) : (
                  <IconComponent size={18} />
                )}
              </div>

              <div className="step-content">
                <div className="step-header">
                  <span className="step-label">{config.label}</span>
                  {(isCompleted || isActive) && (
                    <span className="step-time">{config.time}</span>
                  )}
                </div>
                <div className="step-description">{config.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
