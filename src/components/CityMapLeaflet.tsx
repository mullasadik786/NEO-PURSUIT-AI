import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, ShieldAlert, Target } from 'lucide-react';
import { CITY_ARTWORK, CITY_LOCATIONS } from '../data/cityData';
import { useGame } from '../context/GameContext';
import { CityLocation } from '../types/game';

export function CityMapLeaflet() {
  const { profile, incidents, missions, setDistrict } = useGame();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<CityLocation>(
    () => CITY_LOCATIONS.find((l) => l.name === profile.currentDistrict) ?? CITY_LOCATIONS[0]
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [1000, 1000],
    ];

    const map = L.map(mapContainerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -1,
      maxZoom: 2,
      zoomControl: true,
      attributionControl: false,
      maxBounds: [
        [-100, -100],
        [1100, 1100],
      ],
    });

    // Fictional city schematic SVG grid base layer
    const svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgElement.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svgElement.setAttribute('viewBox', '0 0 1000 1000');
    svgElement.innerHTML = `
      <defs>
        <pattern id="neoGrid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(59,130,246,0.10)" stroke-width="1"/>
        </pattern>
        <radialGradient id="cityGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#1E293B" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#060911" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1000" fill="url(#cityGlow)"/>
      <rect width="1000" height="1000" fill="url(#neoGrid)"/>
      <!-- Fictional Coastal River / Bay -->
      <path d="M 0 180 Q 260 220 460 150 T 1000 190 L 1000 0 L 0 0 Z" fill="rgba(14,116,144,0.18)" stroke="rgba(56,189,248,0.25)" stroke-width="2"/>
      <!-- Primary Metro Highways -->
      <path d="M 100 500 L 900 500" stroke="rgba(148,163,184,0.32)" stroke-width="8" stroke-linecap="round"/>
      <path d="M 500 120 L 500 900" stroke="rgba(148,163,184,0.32)" stroke-width="8" stroke-linecap="round"/>
      <path d="M 180 240 Q 500 480 820 760" fill="none" stroke="rgba(99,102,241,0.28)" stroke-width="5" stroke-dasharray="10 8"/>
      <circle cx="500" cy="500" r="115" fill="none" stroke="rgba(59,130,246,0.22)" stroke-width="3"/>
    `;

    L.svgOverlay(svgElement, bounds).addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    map.fitBounds(bounds);
    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // Render 8 fictional districts & key landmarks
    CITY_LOCATIONS.forEach((loc) => {
      const isCurrent = loc.name === profile.currentDistrict;
      const districtIncidents = incidents.filter((i) => i.district === loc.name && i.severity >= 1);
      const districtMissions = missions.filter(
        (m) => m.district === loc.name && m.status === 'active'
      );

      const rect = L.rectangle(loc.bounds, {
        color: isCurrent ? '#60A5FA' : loc.color,
        weight: isCurrent ? 2.5 : 1.2,
        fillColor: loc.color,
        fillOpacity: isCurrent ? 0.22 : 0.1,
      }).addTo(layerGroup);

      rect.on('click', () => {
        setSelectedLocation(loc);
      });

      const markerHtml = `
        <div style="display:flex;align-items:center;gap:6px;background:rgba(10,16,32,0.92);border:1px solid ${
          isCurrent ? '#60A5FA' : loc.color
        };color:#F8FAFC;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.45);">
          <span style="width:8px;height:8px;border-radius:50%;background:${loc.color};display:inline-block;"></span>
          <span>${loc.name}</span>
          ${
            districtIncidents.length > 0
              ? `<span style="color:#F87171;">(${districtIncidents.length})</span>`
              : ''
          }
        </div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: '',
        iconSize: [140, 28],
        iconAnchor: [70, 14],
      });

      const marker = L.marker(loc.coords, { icon }).addTo(layerGroup);
      marker.bindPopup(
        `<div style="min-width:190px;font-size:12px;">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${loc.name}</div>
          <div style="color:#94A3B8;margin-bottom:6px;">${loc.description}</div>
          <div style="color:#60A5FA;">Status: ${loc.baseStatus}</div>
          <div style="color:#CBD5E1;margin-top:4px;">Active Missions: ${districtMissions.length} · Incidents: ${districtIncidents.length}</div>
        </div>`
      );
      marker.on('click', () => {
        setSelectedLocation(loc);
      });
    });

    // Player live marker
    const playerLoc =
      CITY_LOCATIONS.find((l) => l.name === profile.currentDistrict) ?? CITY_LOCATIONS[0];
    const playerIcon = L.divIcon({
      html: `<div style="width:18px;height:18px;border-radius:50%;background:#3B82F6;border:3px solid #FFFFFF;box-shadow:0 0 14px rgba(59,130,246,0.95);"></div>`,
      className: '',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([playerLoc.coords[0] + 24, playerLoc.coords[1] - 24], { icon: playerIcon })
      .addTo(layerGroup)
      .bindPopup(`<b>Player: ${profile.nickname}</b><br/>District: ${profile.currentDistrict}`);

    // Active Mission Markers
    missions
      .filter((m) => m.status === 'active')
      .forEach((m, idx) => {
        const loc = CITY_LOCATIONS.find((l) => l.name === m.district);
        if (!loc) return;
        const mIcon = L.divIcon({
          html: `<div style="width:14px;height:14px;transform:rotate(45deg);background:#10B981;border:2px solid #ECFDF5;box-shadow:0 0 10px rgba(16,185,129,0.85);"></div>`,
          className: '',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([loc.coords[0] - 26 - idx * 10, loc.coords[1] + 26], { icon: mIcon })
          .addTo(layerGroup)
          .bindPopup(`<b>Mission: ${m.title}</b><br/>${m.description}`);
      });

    // Recent Incident Markers
    incidents
      .filter((i) => i.severity >= 1)
      .slice(0, 6)
      .forEach((inc, idx) => {
        const loc = CITY_LOCATIONS.find((l) => l.name === inc.district);
        if (!loc) return;
        const incIcon = L.divIcon({
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#EF4444;border:2px solid #FEE2E2;box-shadow:0 0 10px rgba(239,68,68,0.85);"></div>`,
          className: '',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([loc.coords[0] + 18 + idx * 8, loc.coords[1] + 28], { icon: incIcon })
          .addTo(layerGroup)
          .bindPopup(
            `<b>${inc.incidentType}</b> (Severity ${inc.severity}/5)<br/>${inc.eventDescription}`
          );
      });
  }, [profile.currentDistrict, profile.nickname, incidents, missions]);

  const activeMissionsInSelected = missions.filter(
    (m) => m.district === selectedLocation.name && m.status === 'active'
  );
  const incidentsInSelected = incidents.filter(
    (i) => i.district === selectedLocation.name && i.severity >= 1
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-white">
            Interactive City Map
          </h1>
          <p className="text-sm text-slate-400">
            Click any fictional district, patrol landmark, incident, or mission marker to inspect status or relocate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-white inline-block" />
            Player Location
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
            Active Incident
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rotate-45 bg-emerald-500 inline-block" />
            Mission Target
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#0B1222] border border-slate-800/80 rounded-xl overflow-hidden">
          <div ref={mapContainerRef} className="w-full h-[460px] lg:h-[560px]" />
        </div>

        <div className="lg:col-span-4 bg-[#0D1528] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="relative h-36 rounded-lg overflow-hidden border border-slate-800">
              <img
                src={
                  selectedLocation.type === 'police'
                    ? CITY_ARTWORK.policeHq
                    : CITY_ARTWORK.downtownSkyline
                }
                alt={selectedLocation.name}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <div className="text-xs text-blue-300 font-medium">
                  {selectedLocation.baseStatus}
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {selectedLocation.name}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {selectedLocation.description}
            </p>

            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                  Logged Incidents Here
                </span>
                <span className="font-mono-tabular font-semibold text-slate-100">
                  {incidentsInSelected.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Active Missions Here
                </span>
                <span className="font-mono-tabular font-semibold text-slate-100">
                  {activeMissionsInSelected.length}
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {CITY_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocation(loc)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                    selectedLocation.id === loc.id
                      ? 'bg-blue-600/20 border border-blue-500/40 text-white'
                      : 'bg-slate-900/50 hover:bg-slate-800/70 text-slate-300 border border-transparent'
                  }`}
                >
                  <span className="truncate">{loc.name}</span>
                  {profile.currentDistrict === loc.name && (
                    <span className="text-blue-400 font-medium shrink-0 ml-2">Here</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDistrict(selectedLocation.name)}
            disabled={profile.currentDistrict === selectedLocation.name}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
          >
            {profile.currentDistrict === selectedLocation.name ? (
              <>
                <MapPin className="w-4 h-4" />
                Current District
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4" />
                Relocate to {selectedLocation.name}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
