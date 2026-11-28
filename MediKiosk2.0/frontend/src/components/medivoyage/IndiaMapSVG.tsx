import React, { useState, useMemo } from 'react';
import { Compass, Sparkles, Navigation } from 'lucide-react';
import { INDIA_SVG_MAP, type StateLocation } from './indiaMapData';

export interface MapHubPin {
  hubId: string;
  city: string;
  state: string;
  stateId: string;
  x: number;
  y: number;
  specialty: string;
  hospitalCount: number;
  isPopular?: boolean;
}

export interface OriginCity {
  city: string;
  stateCode: string;
  stateId: string;
  coords: [number, number];
}

// 1:1 Geographically Calibrated Hub Coordinates on the 612 x 696 Official Vector Map
export const INDIAN_MAP_HUBS: MapHubPin[] = [
  {
    hubId: 'delhi-ncr',
    city: 'Delhi-NCR',
    state: 'DL',
    stateId: 'dl',
    x: 186,
    y: 210,
    specialty: 'AIIMS, Medanta, BLK-Max Super Speciality',
    hospitalCount: 60,
    isPopular: true,
  },
  {
    hubId: 'chandigarh',
    city: 'Chandigarh',
    state: 'CH',
    stateId: 'ch',
    x: 180,
    y: 160,
    specialty: 'PGIMER, Fortis Mohali Apex Center',
    hospitalCount: 20,
  },
  {
    hubId: 'jaipur',
    city: 'Jaipur',
    state: 'RJ',
    stateId: 'rj',
    x: 156,
    y: 236,
    specialty: 'EHCC, Narayana Multispeciality',
    hospitalCount: 26,
  },
  {
    hubId: 'lucknow',
    city: 'Lucknow',
    state: 'UP',
    stateId: 'up',
    x: 272,
    y: 256,
    specialty: 'SGPGIMS, Medanta Lucknow, KGMU',
    hospitalCount: 34,
  },
  {
    hubId: 'ahmedabad',
    city: 'Ahmedabad',
    state: 'GJ',
    stateId: 'gj',
    x: 94,
    y: 342,
    specialty: 'IKDRC Kidney Institute, Zydus, CIMS',
    hospitalCount: 30,
  },
  {
    hubId: 'mumbai',
    city: 'Mumbai',
    state: 'MH',
    stateId: 'mh',
    x: 112,
    y: 442,
    specialty: 'Tata Memorial, Kokilaben, HN Reliance Foundation',
    hospitalCount: 35,
    isPopular: true,
  },
  {
    hubId: 'pune',
    city: 'Pune',
    state: 'MH',
    stateId: 'mh',
    x: 136,
    y: 462,
    specialty: 'Ruby Hall Clinic, Deenanath Mangeshkar',
    hospitalCount: 25,
  },
  {
    hubId: 'hyderabad',
    city: 'Hyderabad',
    state: 'TS',
    stateId: 'tg',
    x: 237,
    y: 457,
    specialty: 'AIG Hospitals, Apollo Jubilee Hills, Yashoda Hitec',
    hospitalCount: 45,
    isPopular: true,
  },
  {
    hubId: 'kolkata',
    city: 'Kolkata',
    state: 'WB',
    stateId: 'wb',
    x: 396,
    y: 350,
    specialty: 'Apollo Multispeciality, Tata Medical Center',
    hospitalCount: 28,
    isPopular: true,
  },
  {
    hubId: 'bengaluru',
    city: 'Bengaluru',
    state: 'KA',
    stateId: 'ka',
    x: 198,
    y: 556,
    specialty: 'Narayana Health City, Manipal, Aster CMI',
    hospitalCount: 38,
    isPopular: true,
  },
  {
    hubId: 'chennai',
    city: 'Chennai',
    state: 'TN',
    stateId: 'tn',
    x: 248,
    y: 542,
    specialty: 'Apollo Greams Road, MGM Healthcare, MIOT Int.',
    hospitalCount: 52,
    isPopular: true,
  },
  {
    hubId: 'vellore',
    city: 'Vellore',
    state: 'TN',
    stateId: 'tn',
    x: 232,
    y: 554,
    specialty: 'Christian Medical College (CMC Vellore Apex)',
    hospitalCount: 12,
    isPopular: true,
  },
  {
    hubId: 'kochi',
    city: 'Kochi',
    state: 'KL',
    stateId: 'kl',
    x: 172,
    y: 632,
    specialty: 'Aster Medcity, Amrita Institute, Rajagiri',
    hospitalCount: 22,
  },
  {
    hubId: 'coimbatore',
    city: 'Coimbatore',
    state: 'TN',
    stateId: 'tn',
    x: 196,
    y: 598,
    specialty: 'GEM Digestive Disease Centre, KMCH, GKNM',
    hospitalCount: 24,
  },
  {
    hubId: 'bhubaneswar',
    city: 'Bhubaneswar',
    state: 'OD',
    stateId: 'or',
    x: 365,
    y: 395,
    specialty: 'AIIMS Bhubaneswar, SUM Ultimate Medicare',
    hospitalCount: 18,
  },
  {
    hubId: 'guwahati',
    city: 'Guwahati',
    state: 'AS',
    stateId: 'as',
    x: 500,
    y: 270,
    specialty: 'Apollo Excelcare, GNRC Heart Institute',
    hospitalCount: 16,
  },
  {
    hubId: 'patna',
    city: 'Patna',
    state: 'BR',
    stateId: 'br',
    x: 356,
    y: 274,
    specialty: 'AIIMS Patna, Paras HMRI Super Speciality',
    hospitalCount: 22,
  },
];

// Comprehensive origin coordinates across India
export const ORIGIN_CITIES: Record<string, OriginCity> = {
  WB: { city: 'Kolkata', stateCode: 'WB', stateId: 'wb', coords: [396, 350] },
  AS: { city: 'Guwahati', stateCode: 'AS', stateId: 'as', coords: [500, 270] },
  BR: { city: 'Patna', stateCode: 'BR', stateId: 'br', coords: [356, 274] },
  UP: { city: 'Varanasi', stateCode: 'UP', stateId: 'up', coords: [308, 282] },
  OD: { city: 'Bhubaneswar', stateCode: 'OD', stateId: 'or', coords: [365, 395] },
  JH: { city: 'Ranchi', stateCode: 'JH', stateId: 'jh', coords: [365, 320] },
  MP: { city: 'Bhopal', stateCode: 'MP', stateId: 'mp', coords: [220, 320] },
  RJ: { city: 'Jaipur', stateCode: 'RJ', stateId: 'rj', coords: [156, 236] },
  PB: { city: 'Amritsar', stateCode: 'PB', stateId: 'pb', coords: [150, 160] },
  DL: { city: 'Delhi', stateCode: 'DL', stateId: 'dl', coords: [186, 210] },
  MH: { city: 'Mumbai', stateCode: 'MH', stateId: 'mh', coords: [112, 442] },
  KA: { city: 'Bengaluru', stateCode: 'KA', stateId: 'ka', coords: [198, 556] },
  TN: { city: 'Chennai', stateCode: 'TN', stateId: 'tn', coords: [248, 542] },
  TS: { city: 'Hyderabad', stateCode: 'TS', stateId: 'tg', coords: [237, 457] },
  KL: { city: 'Kochi', stateCode: 'KL', stateId: 'kl', coords: [172, 632] },
  GJ: { city: 'Ahmedabad', stateCode: 'GJ', stateId: 'gj', coords: [94, 342] },
};

// State ID to standard State Code mapping
const STATE_ID_TO_CODE: Record<string, string> = {
  wb: 'WB',
  as: 'AS',
  br: 'BR',
  up: 'UP',
  or: 'OD',
  jh: 'JH',
  mp: 'MP',
  rj: 'RJ',
  pb: 'PB',
  dl: 'DL',
  mh: 'MH',
  ka: 'KA',
  tn: 'TN',
  tg: 'TS',
  kl: 'KL',
  gj: 'GJ',
  ch: 'CH',
  ct: 'CT',
  ut: 'UK',
  hp: 'HP',
  jk: 'JK',
  ga: 'GA',
  ar: 'AR',
  mn: 'MN',
  ml: 'ML',
  mz: 'MZ',
  nl: 'NL',
  sk: 'SK',
  tr: 'TR',
  an: 'AN',
  ap: 'AP',
};

// Secondary background network arcs for national care grid
const NETWORK_GRID_ARCS: Array<[[number, number], [number, number]]> = [
  [[396, 350], [237, 457]], // Kolkata -> Hyderabad
  [[396, 350], [232, 554]], // Kolkata -> Vellore
  [[500, 270], [248, 542]], // Guwahati -> Chennai
  [[356, 274], [186, 210]], // Patna -> Delhi
  [[308, 282], [112, 442]], // Varanasi -> Mumbai
  [[365, 395], [237, 457]], // Bhubaneswar -> Hyderabad
  [[396, 350], [198, 556]], // Kolkata -> Bengaluru
  [[186, 210], [94, 342]],  // Delhi -> Ahmedabad
];

export interface IndiaMapSVGProps {
  selectedHubId?: string | null;
  onSelectHub?: (hubId: string) => void;
  selectedSourceState?: string | null;
  onSelectSource?: (stateCode: string) => void;
  activeCorridorId?: string | null;
  className?: string;
}

export const IndiaMapSVG: React.FC<IndiaMapSVGProps> = ({
  selectedHubId = 'hyderabad',
  onSelectHub,
  selectedSourceState = 'WB',
  onSelectSource,
  className = '',
}) => {
  const [hoveredHub, setHoveredHub] = useState<MapHubPin | null>(null);
  const [hoveredState, setHoveredState] = useState<StateLocation | null>(null);

  // Active Destination Hub
  const activeHub = useMemo(() => {
    return INDIAN_MAP_HUBS.find((h) => h.hubId === selectedHubId) || INDIAN_MAP_HUBS[7]; // default Hyderabad
  }, [selectedHubId]);

  // Active Origin City
  const originInfo = useMemo(() => {
    const code = (selectedSourceState || 'WB').toUpperCase();
    return ORIGIN_CITIES[code] || ORIGIN_CITIES.WB;
  }, [selectedSourceState]);

  // Highlighting State IDs
  const activeDestStateId = activeHub.stateId;
  const activeOriginStateId = originInfo.stateId;

  // Dynamically compute the active quadratic trajectory arc
  const activeTrajectory = useMemo(() => {
    const [x1, y1] = originInfo.coords;
    const x2 = activeHub.x;
    const y2 = activeHub.y;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);

    // Arch deflection: bend gracefully outward and upward
    const curvature = Math.min(55, Math.max(28, dist * 0.22));
    const midX = (x1 + x2) / 2 + (dx > 0 ? -15 : 15);
    const midY = (y1 + y2) / 2 - curvature;

    const pathD = `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;
    return {
      pathD,
      midX,
      midY,
      distKm: Math.round(dist * 3.4), // approximate km scale
      flightHours: (dist / 110).toFixed(1),
    };
  }, [originInfo, activeHub]);

  return (
    <div
      className={`relative w-full bg-white rounded-2xl border border-zinc-200 p-3 sm:p-4 overflow-hidden shadow-2xs ${className}`}
    >
      {/* Animated Dash Styling injected directly into SVG defs */}
      <style>{`
        @keyframes corridorDashFlow {
          to {
            stroke-dashoffset: -32;
          }
        }
        .anim-corridor-dash {
          stroke-dasharray: 8 5;
          animation: corridorDashFlow 1.8s linear infinite;
        }
        @keyframes beaconRadarPing {
          0% {
            r: 5px;
            opacity: 0.9;
          }
          100% {
            r: 28px;
            opacity: 0;
          }
        }
        .anim-beacon-ping {
          animation: beaconRadarPing 2s cubic-bezier(0, 0.2, 0.8, 1) infinite;
        }
      `}</style>

      {/* Map Header Bar */}
      <div className="flex items-center justify-between mb-3 border-b border-zinc-200 pb-2.5 gap-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-xl bg-zinc-950 text-white border border-zinc-900">
            <Compass className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-zinc-950 tracking-wide flex flex-wrap items-center gap-1.5">
              <span>National Medical Hubs & Corridors</span>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-emerald-600" /> 1:1 Vector SVG
              </span>
            </h3>
            <p className="text-[11px] text-zinc-600">
              Interactive PM-JAY nationwide network · Click any state or city pin to inspect clinical facilities
            </p>
          </div>
        </div>

        {/* Live Active Route Badge */}
        <div className="hidden sm:flex items-center gap-2 bg-zinc-950 text-white border border-zinc-900 rounded-xl px-3 py-1.5 text-xs shrink-0">
          <span className="text-zinc-200 font-semibold flex items-center gap-1">
            <Navigation className="w-3 h-3 text-emerald-400" />
            {originInfo.city} ({originInfo.stateCode})
          </span>
          <span className="text-emerald-400 font-black">➔</span>
          <span className="text-white font-bold">
            {activeHub.city} ({activeHub.state})
          </span>
        </div>
      </div>

      {/* ── 1:1 Pure Vector SVG Map Canvas (Razor-sharp, non-pixelated) ── */}
      <div className="relative flex justify-center items-center py-1 bg-zinc-50 rounded-xl border border-zinc-200">
        <svg
          viewBox={INDIA_SVG_MAP.viewBox}
          shapeRendering="geometricPrecision"
          textRendering="geometricPrecision"
          className="w-full max-w-[540px] h-auto select-none"
        >
          <defs>
            {/* Crisp Clinical Alabaster Gradient for Base States */}
            <linearGradient id="baseStateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f4f4f5" />
              <stop offset="100%" stopColor="#e4e4e7" />
            </linearGradient>

            {/* Obsidian Destination State Gradient */}
            <linearGradient id="destStateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>

            {/* Charcoal Origin State Gradient */}
            <linearGradient id="originStateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#52525b" />
              <stop offset="100%" stopColor="#3f3f46" />
            </linearGradient>

            {/* Hovered State Gradient */}
            <linearGradient id="hoverStateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d4d4d8" />
              <stop offset="100%" stopColor="#a1a1aa" />
            </linearGradient>

            {/* Linear gradient for active corridor arc */}
            <linearGradient id="activeArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#09090B" />
              <stop offset="50%" stopColor="#059669" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>

            {/* Background Atmosphere Radial Glow */}
            <radialGradient id="mapCanvasAtmosphere" cx="45%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FAFAFA" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ambient Lighting Behind India Vector */}
          <rect x="0" y="0" width="612" height="696" fill="url(#mapCanvasAtmosphere)" rx="20" />

          {/* ── 1:1 Vector State Boundaries (All 36 States & UTs with crisp white outlines) ── */}
          <g id="india-states-vector-layer">
            {INDIA_SVG_MAP.locations.map((loc) => {
              const isDestState = loc.id === activeDestStateId;
              const isOriginState = loc.id === activeOriginStateId;
              const isStateHovered = hoveredState?.id === loc.id;

              let fillColor = 'url(#baseStateGrad)';
              let strokeColor = '#FFFFFF';
              let strokeWidth = '1.2';
              let strokeOpacity = 0.95;

              if (isDestState) {
                fillColor = 'url(#destStateGrad)';
                strokeColor = '#09090B';
                strokeWidth = '2.2';
                strokeOpacity = 1;
              } else if (isOriginState) {
                fillColor = 'url(#originStateGrad)';
                strokeColor = '#18181B';
                strokeWidth = '2.0';
                strokeOpacity = 1;
              } else if (isStateHovered) {
                fillColor = 'url(#hoverStateGrad)';
                strokeColor = '#09090B';
                strokeWidth = '1.6';
                strokeOpacity = 1;
              }

              return (
                <path
                  key={loc.id}
                  id={`state-${loc.id}`}
                  d={loc.path}
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="transition-colors duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredState(loc)}
                  onMouseLeave={() => setHoveredState(null)}
                  onClick={() => {
                    // Check if this state has a hub
                    const matchHub = INDIAN_MAP_HUBS.find((h) => h.stateId === loc.id);
                    if (matchHub && onSelectHub) {
                      onSelectHub(matchHub.hubId);
                      return;
                    }

                    // Otherwise if it's an origin state, select it
                    const stateCode = STATE_ID_TO_CODE[loc.id];
                    if (stateCode && onSelectSource) {
                      onSelectSource(stateCode);
                    }
                  }}
                />
              );
            })}
          </g>

          {/* ── Secondary Network Corridor Arcs (Faint All-India Medical Network) ── */}
          <g id="secondary-corridor-grid">
            {NETWORK_GRID_ARCS.map(([src, dst], idx) => {
              const mx = (src[0] + dst[0]) / 2 + (src[0] > dst[0] ? -12 : 12);
              const my = (src[1] + dst[1]) / 2 - 25;
              const d = `M ${src[0]} ${src[1]} Q ${mx} ${my} ${dst[0]} ${dst[1]}`;
              return (
                <path
                  key={`bg-arc-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#71717A"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  opacity="0.28"
                />
              );
            })}
          </g>

          {/* ── Active Trajectory Arc (City Path & Corridor Trajectory Animation) ── */}
          <g id="active-corridor-trajectory">
            {/* 1. Underlying subtle emerald ribbon */}
            <path
              d={activeTrajectory.pathD}
              fill="none"
              stroke="#10B981"
              strokeWidth="6"
              opacity="0.2"
              strokeLinecap="round"
            />

            {/* 2. Main Animated Trajectory Arc */}
            <path
              d={activeTrajectory.pathD}
              fill="none"
              stroke="url(#activeArcGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="anim-corridor-dash"
            />

            {/* 3. Real-time Traveling Beacon Particle along active path */}
            <circle r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.6">
              <animateMotion
                dur="2.4s"
                repeatCount="indefinite"
                path={activeTrajectory.pathD}
              />
            </circle>

            {/* 4. Secondary Traveling Beacon Halo Ring */}
            <circle r="9" fill="none" stroke="#09090B" strokeWidth="1.3" opacity="0.55">
              <animateMotion
                dur="2.4s"
                repeatCount="indefinite"
                path={activeTrajectory.pathD}
              />
            </circle>

            {/* 5. Trajectory Midpoint Badge (Flight & Rail Info) */}
            <g
              transform={`translate(${activeTrajectory.midX - 32}, ${
                activeTrajectory.midY - 14
              })`}
            >
              <rect
                width="64"
                height="20"
                rx="6"
                fill="#FFFFFF"
                stroke="#09090B"
                strokeWidth="1.2"
                fillOpacity="0.98"
              />
              <text
                x="32"
                y="13"
                textAnchor="middle"
                fill="#09090B"
                fontSize="9"
                fontWeight="bold"
              >
                ✈️ ~{activeTrajectory.flightHours}h
              </text>
            </g>
          </g>

          {/* ── Active Origin City Pin & Beacon ── */}
          <g id="origin-city-pin">
            {/* Concentric Radar Ring */}
            <circle
              cx={originInfo.coords[0]}
              cy={originInfo.coords[1]}
              r={12}
              fill="none"
              stroke="#09090B"
              strokeWidth="1.8"
              className="anim-beacon-ping"
            />
            {/* Origin Pin Core */}
            <circle
              cx={originInfo.coords[0]}
              cy={originInfo.coords[1]}
              r={5.5}
              fill="#09090B"
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            {/* Origin City Badge */}
            <g transform={`translate(${originInfo.coords[0] - 38}, ${originInfo.coords[1] + 9})`}>
              <rect
                width="76"
                height="15"
                rx="4"
                fill="#FFFFFF"
                stroke="#09090B"
                strokeWidth="1"
                fillOpacity="0.98"
              />
              <text
                x="38"
                y="11"
                textAnchor="middle"
                fill="#09090B"
                fontSize="8.5"
                fontWeight="bold"
              >
                📍 {originInfo.city} (Origin)
              </text>
            </g>
          </g>

          {/* ── Geographically Accurate Medical Hub Pins & Interactive Beacons ── */}
          <g id="city-pins-layer">
            {INDIAN_MAP_HUBS.map((hub) => {
              const isSelected = selectedHubId === hub.hubId;
              const isHovered = hoveredHub?.hubId === hub.hubId;
              const isWesternCity =
                hub.hubId === 'ahmedabad' || hub.hubId === 'mumbai' || hub.hubId === 'pune';
              const isSouthernCluster =
                hub.hubId === 'bengaluru' || hub.hubId === 'coimbatore' || hub.hubId === 'kochi';

              return (
                <g
                  key={hub.hubId}
                  className="cursor-pointer transition-all duration-200 outline-none"
                  onClick={() => onSelectHub && onSelectHub(hub.hubId)}
                  onMouseEnter={() => setHoveredHub(hub)}
                  onMouseLeave={() => setHoveredHub(null)}
                >
                  {/* Concentric Emerald Radar Ping for Selected Destination Hub */}
                  {isSelected && (
                    <>
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r={14}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.2"
                        className="anim-beacon-ping"
                      />
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r={24}
                        fill="none"
                        stroke="#09090B"
                        strokeWidth="1.5"
                        opacity="0.35"
                      />
                    </>
                  )}

                  {/* Popular Hub Subtle Pulse Ring */}
                  {hub.isPopular && !isSelected && (
                    <circle
                      cx={hub.x}
                      cy={hub.y}
                      r={8}
                      fill="#18181B"
                      opacity={0.14}
                    />
                  )}

                  {/* City Pin Core Dot */}
                  <circle
                    cx={hub.x}
                    cy={hub.y}
                    r={isSelected ? 6.5 : isHovered ? 5.5 : 4.2}
                    fill={isSelected ? '#10B981' : hub.isPopular ? '#09090B' : '#52525B'}
                    stroke="#FFFFFF"
                    strokeWidth={isSelected ? '2' : '1.5'}
                  />

                  {/* High-Contrast City Name Tag */}
                  {isSelected ? (
                    <g
                      transform={`translate(${
                        isWesternCity ? hub.x - 72 : hub.x + 8
                      }, ${isSouthernCluster ? hub.y + 7 : hub.y - 8})`}
                    >
                      <rect
                        width="68"
                        height="17"
                        rx="4"
                        fill="#09090B"
                        stroke="#10B981"
                        strokeWidth="1.2"
                        fillOpacity="0.98"
                      />
                      <text
                        x="34"
                        y="12"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9.5"
                        fontWeight="bold"
                      >
                        ★ {hub.city}
                      </text>
                    </g>
                  ) : (
                    <text
                      x={isWesternCity ? hub.x - 7 : hub.x + 8}
                      y={isSouthernCluster ? hub.y + 11 : hub.y + 3.5}
                      textAnchor={isWesternCity ? 'end' : 'start'}
                      fill={isHovered ? '#09090B' : '#18181B'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      paintOrder="stroke"
                      fontSize="9.5"
                      fontWeight="600"
                      className="pointer-events-none"
                    >
                      {hub.city}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Hover State / Hub Floating Tooltip Card */}
        {(hoveredHub || hoveredState) && (
          <div className="absolute bottom-2 left-2 right-2 sm:left-auto sm:right-3 sm:max-w-xs bg-white/95 border border-zinc-200 rounded-xl p-2.5 shadow-lg backdrop-blur-md pointer-events-none z-20 animate-in fade-in zoom-in-95 duration-150">
            {hoveredHub ? (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-zinc-950">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {hoveredHub.city} ({hoveredHub.state})
                  </span>
                  <span className="text-[10px] text-white font-semibold px-1.5 py-0.5 rounded bg-zinc-950">
                    {hoveredHub.hospitalCount}+ Hospitals
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 mt-1 line-clamp-2">
                  {hoveredHub.specialty}
                </p>
              </>
            ) : (
              <div className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-900" />
                <span>{hoveredState?.name}</span>
                <span className="text-[10px] text-zinc-500 font-normal">
                  · Click to inspect PM-JAY care
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Map Legend & Interaction Guidance */}
      <div className="mt-2.5 pt-2.5 border-t border-zinc-200 flex flex-wrap items-center justify-between text-[11px] text-zinc-600 gap-2">
        <span className="flex items-center gap-1">
          <span className="font-semibold text-zinc-900">Click any state or city pin</span> to
          inspect travel routes, empanelled centers & lodging.
        </span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-zinc-950 font-semibold">Destination ({activeHub.city})</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-zinc-950" />
            <span className="text-zinc-700 font-semibold">Origin ({originInfo.city})</span>
          </span>
        </div>
      </div>
    </div>
  );
};
