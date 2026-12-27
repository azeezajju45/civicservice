import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { RAICHUR_CENTER, RAICHUR_WARDS, getServiceMeta } from '../data/raichurCatalog';
import { ComplaintRecord, Language } from '../types/civic';
import { isComplaintOverdue } from '../utils/workflowEngine';
import { ExternalLink, LocateFixed, Map as MapIcon, MapPin, ShieldAlert } from 'lucide-react';

type MapStyleId = 'google_streets' | 'google_hybrid' | 'osm';

function createBaseTileLayer(style: MapStyleId): L.TileLayer {
  if (style === 'google_streets') {
    return L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Maps',
      maxZoom: 20,
    });
  }
  if (style === 'google_hybrid') {
    return L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Satellite',
      maxZoom: 20,
    });
  }
  return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  });
}

interface PickerProps {
  mode: 'picker';
  lang: Language;
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

interface OverviewProps {
  mode: 'overview';
  lang: Language;
  complaints: ComplaintRecord[];
  selectedComplaintId?: string | null;
  onSelectComplaint?: (complaint: ComplaintRecord) => void;
  heightClass?: string;
}

type RaichurMapProps = PickerProps | OverviewProps;

export const RaichurMap: React.FC<RaichurMapProps> = (props) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyleId>('google_streets');
  const [tileNotice, setTileNotice] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat =
      props.mode === 'picker' && props.lat !== null ? props.lat : RAICHUR_CENTER.lat;
    const initialLng =
      props.mode === 'picker' && props.lng !== null ? props.lng : RAICHUR_CENTER.lng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: RAICHUR_CENTER.zoom,
      zoomControl: true,
    });

    // Add subtle Raichur ward reference circles so spatial context works even if tiles are slow/offline
    const wardGroup = L.layerGroup().addTo(map);
    for (const ward of RAICHUR_WARDS) {
      L.circle([ward.centerLat, ward.centerLng], {
        radius: 230,
        color: '#0f5132',
        weight: 1,
        opacity: 0.3,
        fillColor: '#c6922c',
        fillOpacity: 0.05,
      })
        .bindTooltip(`W${ward.number}: ${ward.nameEn.split('–')[1]?.trim() ?? ward.nameEn}`, {
          direction: 'center',
          permanent: false,
        })
        .addTo(wardGroup);
    }

    const dynamicGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = dynamicGroup;

    // Ensure proper sizing after mount
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync active map base layer (Google Maps Streets / Satellite / OpenStreetMap fallback)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    setTileNotice(false);
    let errorCount = 0;
    const layer = createBaseTileLayer(mapStyle);
    layer.on('tileerror', () => {
      errorCount += 1;
      if (mapStyle !== 'osm' && errorCount >= 3) {
        setMapStyle('osm');
      } else if (mapStyle === 'osm' && errorCount >= 3) {
        setTileNotice(true);
      }
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Picker interactions & marker sync
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || props.mode !== 'picker') return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      props.onChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    };
    map.on('click', handleMapClick);

    group.clearLayers();
    if (props.lat !== null && props.lng !== null) {
      const pinIcon = L.divIcon({
        className: 'custom-civic-pin',
        html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0f5132;border:3px solid #f6e7c3;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });

      const marker = L.marker([props.lat, props.lng], {
        draggable: true,
        icon: pinIcon,
      }).addTo(group);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        props.onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      markerRef.current = marker;

      map.setView([props.lat, props.lng], Math.max(map.getZoom(), 15), { animate: true });
    }

    return () => {
      map.off('click', handleMapClick);
    };
  }, [props.mode, props.mode === 'picker' ? props.lat : null, props.mode === 'picker' ? props.lng : null]);

  // Overview marker rendering
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || props.mode !== 'overview') return;

    group.clearLayers();
    const bounds: L.LatLngTuple[] = [];

    for (const cmp of props.complaints) {
      const overdue = isComplaintOverdue(cmp);
      const escalated = cmp.escalationLevel > 0;
      const isSelected = cmp.id === props.selectedComplaintId;
      const meta = getServiceMeta(cmp.serviceCategory);

      let color = '#0f5132'; // Resolved / Closed
      if (cmp.status === 'Rejected') color = '#64748b';
      else if (overdue || cmp.status === 'Reopened') color = '#b91c1c';
      else if (escalated) color = '#d97706';
      else if (cmp.status === 'In Progress') color = '#4338ca';
      else if (cmp.status === 'Assigned' || cmp.status === 'Submitted') color = '#c6922c';
      else if (cmp.status === 'Acknowledged') color = '#0284c7';

      const size = isSelected ? 22 : 16;
      const ringHtml =
        overdue || escalated
          ? `<span style="position:absolute;inset:-6px;border-radius:999px;border:2px solid ${color};opacity:0.7;"></span>`
          : '';

      const icon = L.divIcon({
        className: 'civic-overview-pin',
        html: `<div style="position:relative;width:${size}px;height:${size}px;border-radius:999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${ringHtml}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([cmp.location.lat, cmp.location.lng], { icon }).addTo(group);
      marker.bindTooltip(
        `<div style="font-size:12px;"><strong>${cmp.trackingNumber}</strong> · ${
          props.lang === 'kn' ? meta.nameKn : meta.nameEn
        }<br/>${cmp.wardName}${overdue ? ' · OVERDUE' : ''}</div>`,
        { direction: 'top' }
      );
      marker.on('click', () => {
        props.onSelectComplaint?.(cmp);
      });
      bounds.push([cmp.location.lat, cmp.location.lng]);
    }

    if (props.selectedComplaintId) {
      const sel = props.complaints.find((c) => c.id === props.selectedComplaintId);
      if (sel) {
        map.setView([sel.location.lat, sel.location.lng], Math.max(map.getZoom(), 15), {
          animate: true,
        });
      }
    } else if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    }
  }, [
    props.mode,
    props.mode === 'overview' ? props.complaints : null,
    props.mode === 'overview' ? props.selectedComplaintId : null,
    props.lang,
  ]);

  const activeFocusCoords = (() => {
    if (props.mode === 'picker') {
      return {
        lat: props.lat ?? RAICHUR_CENTER.lat,
        lng: props.lng ?? RAICHUR_CENTER.lng,
      };
    }
    const sel =
      (props.selectedComplaintId &&
        props.complaints.find((c) => c.id === props.selectedComplaintId)) ||
      props.complaints[0];
    if (sel) {
      return { lat: sel.location.lat, lng: sel.location.lng };
    }
    return { lat: RAICHUR_CENTER.lat, lng: RAICHUR_CENTER.lng };
  })();

  const googleMapsOpenUrl = `https://www.google.com/maps/search/?api=1&query=${activeFocusCoords.lat},${activeFocusCoords.lng}`;

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#d9ceb8] bg-[#efe7d6]">
      {/* Google Maps Layer Switcher & Direct Open Link */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2d8c5] bg-white/90 px-3 py-1.5 text-[11px]">
        <div className="inline-flex items-center gap-1" role="group" aria-label="Map layer switcher">
          <MapIcon className="mr-1 h-3.5 w-3.5 text-[#0f5132]" />
          {(
            [
              {
                id: 'google_streets',
                labelEn: 'Google Maps',
                labelKn: 'ಗೂಗಲ್ ನಕ್ಷೆ',
              },
              {
                id: 'google_hybrid',
                labelEn: 'Satellite',
                labelKn: 'ಉಪಗ್ರಹ',
              },
              {
                id: 'osm',
                labelEn: 'Street Map',
                labelKn: 'ರಸ್ತೆ ನಕ್ಷೆ',
              },
            ] as Array<{ id: MapStyleId; labelEn: string; labelKn: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMapStyle(opt.id)}
              className={`rounded-md px-2 py-1 font-bold transition ${
                mapStyle === opt.id
                  ? 'bg-[#0f5132] text-white'
                  : 'bg-[#f4efe4] text-[#3f4f47] hover:bg-[#e8f3ed]'
              }`}
            >
              {props.lang === 'kn' ? opt.labelKn : opt.labelEn}
            </button>
          ))}
        </div>

        <a
          href={googleMapsOpenUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-[#cfc3aa] bg-white px-2.5 py-1 font-bold text-[#0f5132] hover:bg-[#e8f3ed]"
        >
          <ExternalLink className="h-3 w-3" />
          <span>{props.lang === 'kn' ? 'Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ' : 'Open in Google Maps'}</span>
        </a>
      </div>

      <div
        ref={containerRef}
        className={`w-full ${props.heightClass ?? 'h-72 sm:h-80'}`}
        aria-label={
          props.lang === 'kn' ? 'ರಾಯಚೂರು ನಗರ ದೂರು ನಕ್ಷೆ' : 'Interactive Raichur City civic map'
        }
      />

      {props.mode === 'picker' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2d8c5] bg-[#faf6ee] px-3 py-2 text-xs text-[#3f4f47]">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#0f5132]" />
            <span>
              {props.lang === 'kn'
                ? 'ನಕ್ಷೆಯ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ ಅಥವಾ ಪಿನ್ ಎಳೆದು ಸ್ಥಳ ಸರಿಹೊಂದಿಸಿ'
                : 'Tap anywhere on the map or drag the green pin to adjust exact spot'}
            </span>
          </div>
          {props.lat !== null && props.lng !== null ? (
            <span className="font-mono font-semibold text-[#0f5132]">
              {props.lat.toFixed(5)}° N, {props.lng.toFixed(5)}° E
            </span>
          ) : (
            <span className="font-medium text-[#7f1d1d]">
              {props.lang === 'kn' ? 'ಸ್ಥಳ ಇನ್ನೂ ಆಯ್ಕೆಯಾಗಿಲ್ಲ' : 'No pin placed yet'}
            </span>
          )}
        </div>
      )}

      {props.mode === 'overview' && (
        <div className="flex flex-wrap items-center gap-3 border-t border-[#e2d8c5] bg-[#faf6ee] px-3 py-2 text-xs text-[#3f4f47]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#b91c1c]" />
            {props.lang === 'kn' ? 'ಗಡುವು ಮೀರಿದ / ಮರುತೆರೆದ' : 'Overdue / Reopened'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
            {props.lang === 'kn' ? 'ಮೇಲ್ಮಟ್ಟಕ್ಕೆ ವರ್ಗಾಯಿತ' : 'Escalated'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4338ca]" />
            {props.lang === 'kn' ? 'ಪ್ರಗತಿಯಲ್ಲಿದೆ' : 'In Progress'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0f5132]" />
            {props.lang === 'kn' ? 'ಪರಿಹರಿಸಲಾಗಿದೆ / ಮುಕ್ತಾಯ' : 'Resolved / Closed'}
          </span>
        </div>
      )}

      {tileNotice && (
        <div className="pointer-events-none absolute right-2 top-2 z-[400] flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-medium text-[#4b5a53] shadow-sm border border-[#d9ceb8]">
          <ShieldAlert className="h-3.5 w-3.5 text-[#c6922c]" />
          <span>
            {props.lang === 'kn'
              ? 'ಬಾಹ್ಯ ನಕ್ಷೆ ಟೈಲ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ — ರಾಯಚೂರು ವಾರ್ಡ್ ಗ್ರಿಡ್ ಸಕ್ರಿಯವಾಗಿದೆ'
              : 'Map tiles slow/offline — Raichur ward overlays active'}
          </span>
        </div>
      )}

      {props.mode === 'picker' && (
        <button
          type="button"
          onClick={() => {
            const targetLat = props.lat ?? RAICHUR_CENTER.lat;
            const targetLng = props.lng ?? RAICHUR_CENTER.lng;
            mapRef.current?.setView([targetLat, targetLng], 15, { animate: true });
          }}
          className="absolute bottom-12 right-2 z-[400] inline-flex items-center gap-1 rounded-lg border border-[#d9ceb8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#17211d] shadow hover:bg-[#faf6ee]"
        >
          <LocateFixed className="h-3.5 w-3.5 text-[#0f5132]" />
          {props.lang === 'kn' ? 'ರಾಯಚೂರು ಕೇಂದ್ರ' : 'Center Map'}
        </button>
      )}
    </div>
  );
};
