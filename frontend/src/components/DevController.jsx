import React from 'react';
import { ORDER_STAGES } from '../mock/mockData';
import { RefreshCw, AlertTriangle } from 'lucide-react';

export function DevController({ currentStatus, onStatusChange, onSimulateError, onReload }) {
  return (
    <div className="dev-controls">
      <div className="dev-title">🛠️ Step 1 Dev Controls</div>
      
      <div className="dev-buttons">
        {ORDER_STAGES.map((stage) => (
          <button
            key={stage}
            className={`dev-btn ${currentStatus === stage ? 'active' : ''}`}
            onClick={() => onStatusChange(stage)}
          >
            {stage}
          </button>
        ))}
      </div>

      <div className="dev-buttons" style={{ marginTop: '4px' }}>
        <button className="dev-btn" onClick={onReload}>
          <RefreshCw size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          Refetch REST
        </button>

        <button className="dev-btn danger" onClick={onSimulateError}>
          <AlertTriangle size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          Simulate REST Error
        </button>
      </div>
    </div>
  );
}
