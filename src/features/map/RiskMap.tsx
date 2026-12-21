import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  LocateFixed,
  Compass,
  MoveUp,
  MoveDown,
  MoveLeft,
  MoveRight,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useToast } from '../../components/ui/toastContext';
import { Badge } from '../../components/ui/Badge';
import { formatCoords } from '../../lib/format';
import type { ThemeMode, ZoneSeverity } from '../../types/safety';

const ZONE_STYLE: Record<ZoneSeverity, { color: string; fillColor: string; dashArray?: string }> = {
  SAFE: { color: '#10b981', fillColor: '#10b981' },
  CAUTION: { color: '#f59e0b', fillColor: '#f59e0b', dashArray: '6 4' },
  RESTRICTED: { color: '#ef4444', fillColor: '#ef4444', dashArray: '4 4' },
};

const TILE_OSM =
  import.meta.env.VITE_TILE_URL_LIGHT ||
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_DARK = import.meta.env.VITE_TILE_URL_DARK || TILE_OSM;
const TILE_LIGHT = TILE_OSM;

export function RiskMap({
  theme,
  compact = false,
  className = '',
}: {
  theme: ThemeMode;
  compact?: boolean;
  className?: string;
}) {
  const { destination, tourist, effectiveZones, riskBreakdown, moveTourist } = useSafety();
  const { locate, locating } = useGeolocation();
  const { pushToast } = useToast();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const facilitiesLayerRef = useRef<L.LayerGroup | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [tileWarning, setTileWarning] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [destination.center.lat, destination.center.lng],
      zoom: destination.zoom,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tileUrl = theme === 'dark' ? TILE_DARK : TILE_LIGHT;
    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });

    tileLayer.on('tileerror', () => setTileWarning(true));
    tileLayer.on('tileload', () => setTileWarning(false));
    tileLayer.addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      moveTourist(event.latlng.lat, event.latlng.lng, 'SIMULATED', true);
    });

    zonesLayerRef.current = L.layerGroup().addTo(map);
    facilitiesLayerRef.current = L.layerGroup().addTo(map);
    tileLayerRef.current = tileLayer;
    mapRef.current = map;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      zonesLayerRef.current = null;
      facilitiesLayerRef.current = null;
      markerRef.current = null;
    };
    // Intentionally initialize map once; updates handled in reactive effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update tile layer URL if custom env theme URLs differ
  useEffect(() => {
    const layer = tileLayerRef.current;
    if (!layer) return;
    layer.setUrl(theme === 'dark' ? TILE_DARK : TILE_LIGHT);
  }, [theme]);

  // Smoothly fly to destination center when destination preset changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([destination.center.lat, destination.center.lng], destination.zoom, {
      animate: true,
      duration: 0.6,
    });
  }, [destination.id, destination.center.lat, destination.center.lng, destination.zoom]);

  // Render geofence polygons dynamically
  useEffect(() => {
    const group = zonesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const zone of effectiveZones) {
      if (!zone.active) continue;
      const style = ZONE_STYLE[zone.severity];
      const polygon = L.polygon(zone.points, {
        color: style.color,
        fillColor: style.fillColor,
        fillOpacity: zone.severity === 'SAFE' ? 0.14 : 0.2,
        weight: 2,
        dashArray: style.dashArray,
      });

      polygon.bindTooltip(
        `<div style="font-size:11px;line-height:1.3"><strong>${zone.name}</strong><br/><span style="opacity:0.8">${zone.severity} · Penalty -${zone.riskPenalty}</span></div>`,
        { sticky: true }
      );
      polygon.on('click', (event: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(event);
        moveTourist(event.latlng.lat, event.latlng.lng, 'SIMULATED', true);
      });
      polygon.addTo(group);
    }
  }, [effectiveZones, moveTourist]);

  // Render emergency facility markers (police, hospital, helpdesk)
  useEffect(() => {
    const group = facilitiesLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const fac of destination.facilities) {
      const badgeColor =
        fac.type === 'POLICE' ? '#0284c7' : fac.type === 'HOSPITAL' ? '#10b981' : '#8b5cf6';
      const glyph = fac.type === 'POLICE' ? 'P' : fac.type === 'HOSPITAL' ? '+' : 'i';

      const icon = L.divIcon({
        className: 'kavach-facility-icon',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `<div style="width:24px;height:24px;border-radius:8px;background:${badgeColor};color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35)">${glyph}</div>`,
      });

      L.marker([fac.lat, fac.lng], { icon })
        .bindPopup(
          `<div style="font-size:12px;min-width:160px">
            <div style="font-weight:700;margin-bottom:2px">${fac.name}</div>
            <div style="opacity:0.75;font-size:11px">${fac.type} · ${fac.open24h ? 'Open 24×7' : 'Daytime hours'}</div>
            <div style="margin-top:4px;font-family:monospace;font-size:11px">Tel: ${fac.phone}</div>
          </div>`
        )
        .addTo(group);
    }
  }, [destination.facilities]);

  // Update draggable tourist marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const statusColor =
      tourist.status === 'SOS' ? '#ef4444' : tourist.status === 'WRN' ? '#f59e0b' : '#0ea5e9';

    const icon = L.divIcon({
      className: 'kavach-tourist-icon',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      html: `
        <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center">
          ${
            tourist.status === 'SOS'
              ? `<span class="kavach-marker-pulse" style="position:absolute;inset:0;border-radius:9999px;background:${statusColor};opacity:0.45"></span>`
              : ''
          }
          <span style="width:16px;height:16px;border-radius:9999px;background:${statusColor};border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,0.45)"></span>
        </div>
      `,
    });

    if (!markerRef.current) {
      const marker = L.marker([tourist.lat, tourist.lng], {
        icon,
        draggable: true,
        title: `${tourist.name} (drag to simulate movement)`,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        moveTourist(pos.lat, pos.lng, 'SIMULATED', true);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([tourist.lat, tourist.lng]);
      markerRef.current.setIcon(icon);
    }
  }, [tourist.lat, tourist.lng, tourist.status, tourist.name, moveTourist]);

  const handleUseDeviceGPS = () => {
    locate(
      (coords) => {
        moveTourist(coords.lat, coords.lng, 'GPS', true);
        mapRef.current?.setView([coords.lat, coords.lng], 14, { animate: true });
        pushToast({
          title: 'Device GPS locked',
          description: formatCoords(coords.lat, coords.lng),
          tone: 'success',
        });
      },
      () => {
        moveTourist(destination.center.lat, destination.center.lng, 'SIMULATED', false);
        mapRef.current?.setView([destination.center.lat, destination.center.lng], destination.zoom, {
          animate: true,
        });
        pushToast({
          title: 'Using demo preset coordinates',
          description: `Geolocation unavailable — centered on ${destination.name}.`,
          tone: 'warning',
        });
      }
    );
  };

  const nudge = (dLat: number, dLng: number) => {
    moveTourist(tourist.lat + dLat, tourist.lng + dLng, 'SIMULATED', true);
  };

  const jumpToZoneCenter = (severity: ZoneSeverity) => {
    const zone = effectiveZones.find((z) => z.active && z.severity === severity);
    if (!zone || zone.points.length === 0) return;
    const avgLat = zone.points.reduce((sum, p) => sum + p[0], 0) / zone.points.length;
    const avgLng = zone.points.reduce((sum, p) => sum + p[1], 0) / zone.points.length;
    moveTourist(avgLat, avgLng, 'SIMULATED', true);
    mapRef.current?.panTo([avgLat, avgLng], { animate: true });
    pushToast({
      title: `Moved into ${zone.name}`,
      description:
        severity === 'RESTRICTED'
          ? 'Automatic geofence breach alert dispatched to Command Center.'
          : `${severity} zone safety calculation updated.`,
      tone: severity === 'RESTRICTED' ? 'danger' : severity === 'CAUTION' ? 'warning' : 'success',
    });
  };

  return (
    <div className={`panel overflow-hidden flex flex-col ${className}`}>
      {/* Map Header */}
      <div className="px-4 py-3 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-brand shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-ink-primary truncate">
              Geofencing & Risk Intelligence Map — {destination.name}
            </h2>
            <p className="text-[11px] font-mono text-ink-muted truncate">
              {formatCoords(tourist.lat, tourist.lng)} ·{' '}
              {tourist.locationSource === 'GPS' ? 'Live GPS' : 'Interactive Demo'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={riskBreakdown.level === 'SAFE' ? 'safe' : riskBreakdown.level === 'CAUTION' ? 'caution' : 'danger'}>
            Safety {riskBreakdown.score}/100
          </Badge>
          <button
            type="button"
            onClick={handleUseDeviceGPS}
            disabled={locating}
            aria-label="Use browser geolocation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-muted border border-line-strong text-[11px] font-semibold text-ink-primary transition-colors disabled:opacity-60"
          >
            <LocateFixed className={`w-3.5 h-3.5 text-brand ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Locating…' : 'Use GPS'}
          </button>
        </div>
      </div>

      {/* Leaflet Canvas */}
      <div className={`relative w-full ${compact ? 'h-[310px]' : 'h-[380px] sm:h-[430px]'}`}>
        <div
          ref={containerRef}
          className="w-full h-full"
          aria-label={`Interactive risk map of ${destination.name}`}
        />

        {tileWarning && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-surface-panel/95 border border-amber-500/40 rounded-lg px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5 shadow-md">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Map tiles offline — geofence vectors remain active.
          </div>
        )}

        {/* Legend Overlay */}
        <div className="hidden sm:flex items-center gap-3 absolute bottom-3 left-3 z-[500] bg-surface-panel/90 backdrop-blur-md border border-line-subtle rounded-lg px-2.5 py-1.5 text-[11px] text-ink-secondary shadow-sm">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-500" />
            Safe
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 border border-amber-500" />
            Caution
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-500/40 border border-red-500" />
            Restricted
          </span>
          <span className="inline-flex items-center gap-1 text-ink-muted border-l border-line-subtle pl-2">
            <Layers className="w-3 h-3" /> P Police · + Hospital
          </span>
        </div>
      </div>

      {/* Interactive Simulator Control Bar */}
      <div className="px-4 py-2.5 bg-surface-elevated/60 border-t border-line-subtle flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-ink-muted font-medium mr-1">Simulate zone:</span>
          <button
            type="button"
            onClick={() => jumpToZoneCenter('SAFE')}
            className="px-2 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-500/20 transition-colors"
          >
            Safe Zone
          </button>
          <button
            type="button"
            onClick={() => jumpToZoneCenter('CAUTION')}
            className="px-2 py-1 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-500/20 transition-colors"
          >
            Caution Zone
          </button>
          <button
            type="button"
            onClick={() => jumpToZoneCenter('RESTRICTED')}
            className="px-2 py-1 rounded-md border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 font-semibold hover:bg-red-500/20 transition-colors"
          >
            Restricted (Triggers Alert)
          </button>
        </div>

        {/* Keyboard-accessible directional nudge buttons */}
        <div className="flex items-center gap-1" role="group" aria-label="Move tourist marker">
          <span className="text-ink-muted mr-1 hidden md:inline">Nudge:</span>
          <button
            type="button"
            onClick={() => nudge(0.0025, 0)}
            aria-label="Move tourist north"
            className="p-1.5 rounded-md border border-line-strong bg-surface-panel hover:bg-surface-muted text-ink-primary"
          >
            <MoveUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => nudge(-0.0025, 0)}
            aria-label="Move tourist south"
            className="p-1.5 rounded-md border border-line-strong bg-surface-panel hover:bg-surface-muted text-ink-primary"
          >
            <MoveDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => nudge(0, -0.0025)}
            aria-label="Move tourist west"
            className="p-1.5 rounded-md border border-line-strong bg-surface-panel hover:bg-surface-muted text-ink-primary"
          >
            <MoveLeft className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => nudge(0, 0.0025)}
            aria-label="Move tourist east"
            className="p-1.5 rounded-md border border-line-strong bg-surface-panel hover:bg-surface-muted text-ink-primary"
          >
            <MoveRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
