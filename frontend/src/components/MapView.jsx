import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertCircle, SignalHigh, WifiOff } from 'lucide-react';

// Custom SVG Rider Bike Marker Icon
const riderIconSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" fill="#00E599">
    <circle cx="12" cy="12" r="11" fill="#0F1117" stroke="#00E599" stroke-width="2"/>
    <path fill="#00E599" d="M19 12h-2.58l-1.3-3.47A1.5 1.5 0 0 0 13.72 7.5H9.5A1.5 1.5 0 0 0 8 9v3H5a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1h.5a2.5 2.5 0 0 0 4.9 0h5.2a2.5 2.5 0 0 0 4.9 0H20a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1zm-11.5 4a1 1 0 1 1 1-1 1 1 0 0 1-1 1zm9 0a1 1 0 1 1 1-1 1 1 0 0 1-1 1z"/>
  </svg>
`;

// Custom SVG Destination Customer Pin Icon
const destIconSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="34" height="34" fill="#EF4444">
    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>
  </svg>
`;

const createCustomIcon = (svgString) => {
  return L.divIcon({
    html: svgString,
    className: 'custom-leaflet-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });
};

export function MapView({
  riderLocation,
  destLocation = { lat: 12.9390, lng: 77.6295 },
  lastLocationTime,
  isReconnecting
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const riderMarkerRef = useRef(null);
  const animFrameRef = useRef(null);

  // Stale Location Check State (Step 5)
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [isStale, setIsStale] = useState(false);

  // 1. Initialize Leaflet Map once on mount
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = riderLocation?.lat || 12.9352;
    const initialLng = riderLocation?.lng || 77.6245;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView([initialLat, initialLng], 15);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(map);

    // Destination Pin
    L.marker([destLocation.lat, destLocation.lng], {
      icon: createCustomIcon(destIconSvg)
    }).addTo(map);

    // Rider Marker
    const riderMarker = L.marker([initialLat, initialLng], {
      icon: createCustomIcon(riderIconSvg)
    }).addTo(map);

    mapInstanceRef.current = map;
    riderMarkerRef.current = riderMarker;

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Smooth Marker Position Interpolation (Step 4)
  // Interpolates rider position from old (lat, lng) to new (lat, lng) over ~3.5s pings using rAF
  useEffect(() => {
    if (!riderMarkerRef.current || !riderLocation) return;

    const marker = riderMarkerRef.current;
    const startPos = marker.getLatLng();
    const targetPos = { lat: riderLocation.lat, lng: riderLocation.lng };

    const startTime = performance.now();
    const duration = 3200; // 3.2 seconds interpolation window to match ping frequency

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    const animateMarker = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Linear Interpolation (lerp)
      const currentLat = startPos.lat + (targetPos.lat - startPos.lat) * progress;
      const currentLng = startPos.lng + (targetPos.lng - startPos.lng) * progress;

      marker.setLatLng([currentLat, currentLng]);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animateMarker);
      } else {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo([targetPos.lat, targetPos.lng], { animate: true, duration: 1 });
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(animateMarker);
  }, [riderLocation]);

  // 3. Stale Location Timer Check (>15s) (Step 5)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!lastLocationTime) return;
      const diffSec = Math.floor((Date.now() - lastLocationTime) / 1000);
      setSecondsAgo(diffSec);
      setIsStale(diffSec > 15);
    }, 1000);

    return () => clearInterval(interval);
  }, [lastLocationTime]);

  return (
    <div className="map-view-card">
      <div className="map-header-bar">
        <div className="map-title">LIVE RIDER TRACKING</div>
        
        {isReconnecting ? (
          <div className="reconnecting-badge">
            <WifiOff size={12} className="pulse-icon" />
            <span>Reconnecting...</span>
          </div>
        ) : isStale ? (
          <div className="stale-badge">
            <AlertCircle size={12} />
            <span>Last update {secondsAgo}s ago</span>
          </div>
        ) : (
          <div className="live-gps-badge">
            <SignalHigh size={12} color="#00E599" />
            <span>GPS Active</span>
          </div>
        )}
      </div>

      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="leaflet-canvas-container" />

      {isStale && (
        <div className="stale-overlay-banner">
          ⚠️ Rider location signal delayed. Showing last known position ({secondsAgo}s ago).
        </div>
      )}
    </div>
  );
}
