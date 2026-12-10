import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const icon = (cls, text, size) => L.divIcon({ className: '', html: `<div class="pin ${cls}" style="width:${size}px;height:${size}px">${text}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

function Fit({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length) map.fitBounds(points, { padding: [40, 40], maxZoom: 13 });
  }, [map, JSON.stringify(points)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapView({ requests = [], donors = [], focus, height = 520 }) {
  const pts = [...requests, ...donors].filter((x) => x.lat != null).map((x) => [x.lat, x.lng]);
  const dark = !document.documentElement.classList.contains('light');
  return (
    <div className="glass overflow-hidden rounded-2xl" style={{ height }}>
      <MapContainer center={[31.52, 74.35]} zoom={11} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        {/* Standard OpenStreetMap tiles: free, no API key. Dark mode is done with a CSS filter on the tile layer. */}
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} className={dark ? 'tiles-dark' : ''} />
        <Fit points={pts} />
        {focus && donors.filter((d) => d.lat != null).slice(0, 8).map((d) => (
          <Polyline key={`l${d.id}`} positions={[[focus.lat, focus.lng], [d.lat, d.lng]]} pathOptions={{ color: '#E11D48', weight: 1.5, dashArray: '4 6', opacity: 0.7 }} />
        ))}
        {donors.filter((d) => d.lat != null).map((d) => (
          <Marker key={`d${d.id}`} position={[d.lat, d.lng]} icon={icon('pin-donor', d.blood_group, 30)}>
            <Popup><b>{d.name}</b> · {d.blood_group}<br />{d.area}, {d.city}{d.match && <><br />Match {d.match.score}/100 · {d.match.km} km</>}<br /><a href={`tel:${d.phone}`}>{d.phone}</a></Popup>
          </Marker>
        ))}
        {requests.filter((r) => r.lat != null).map((r) => (
          <Marker key={`r${r.id}`} position={[r.lat, r.lng]} icon={icon('pin-req', r.blood_group, r.urgency === 'Critical' ? 38 : 32)} zIndexOffset={1000}>
            <Popup><b>{r.urgency}: {r.units}× {r.blood_group}</b><br />{r.hospital}, {r.area}<br />Status: {r.status}<br /><Link to={`/requests/${r.id}`}>Open request →</Link></Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
