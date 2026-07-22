import React from 'react';
import { ORDER_STAGES } from '../mock/mockData';
import { RefreshCw, AlertTriangle, Navigation, WifiOff } from 'lucide-react';

export function DevController({
  currentStatus,
  onStatusChange,
  onSimulateError,
  onReload,
  isSimulatingStream,
  onToggleStream,
  isReconnecting,
  onToggleReconnecting
}) {
  return (
    <div className="dev-controls">
      <div className="dev-title">🛠️ Dev Controls (Steps 1–7)</div>
      
      {/* Stage Selectors */}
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

      {/* Live Stream & Socket Reconnect Controls */}
      <div className="dev-buttons" style={{ marginTop: '4px' }}>
        <button
          className={`dev-btn ${isSimulatingStream ? 'active' : ''}`}
          onClick={onToggleStream}
        >
          <Navigation size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          {isSimulatingStream ? 'Stop Rider GPS Stream' : 'Simulate Rider GPS Stream'}
        </button>

        <button
          className={`dev-btn ${isReconnecting ? 'active' : ''}`}
          onClick={onToggleReconnecting}
        >
          <WifiOff size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
          {isReconnecting ? 'Simulate Connected' : 'Simulate Socket Reconnect'}
        </button>
      </div>

      <div className="dev-buttons" style={{ marginTop: '2px' }}>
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
