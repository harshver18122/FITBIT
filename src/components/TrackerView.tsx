import React, { useEffect, useState } from 'react';
import { FitmindState } from '../store/useFitmindStore';
import { ActivitySession, ActivitySport, RouteItem } from '../types';
import { ActivityRingsCard } from './ActivityRingsCard';
import { SessionCard } from './SessionCard';

interface TrackerViewProps {
  state: FitmindState;
  initialSubView?: string;
  onQuickAdd15: () => void;
  onRecordSession: (session: Omit<ActivitySession, 'id' | 'kudosCount' | 'comments'>) => void;
  onToggleSaveRoute: (routeId: string) => void;
  onAddCustomRoute: (route: Omit<RouteItem, 'id'>) => void;
}

const SPORTS: { sport: ActivitySport; label: string; icon: string; baseSpeedKmh: number }[] = [
  { sport: 'Run', label: 'Run', icon: 'directions_run', baseSpeedKmh: 10.6 },
  { sport: 'Cycling', label: 'Cycling', icon: 'directions_bike', baseSpeedKmh: 23.4 },
  { sport: 'Walking', label: 'Walking', icon: 'directions_walk', baseSpeedKmh: 5.5 },
  { sport: 'Hiking', label: 'Hiking', icon: 'hiking', baseSpeedKmh: 4.2 },
  { sport: 'Swimming', label: 'Swimming', icon: 'pool', baseSpeedKmh: 2.8 },
  { sport: 'Workout', label: 'Workout', icon: 'fitness_center', baseSpeedKmh: 0 },
];

export const TrackerView: React.FC<TrackerViewProps> = ({
  state,
  initialSubView,
  onQuickAdd15,
  onRecordSession,
  onToggleSaveRoute,
  onAddCustomRoute,
}) => {
  const [subTab, setSubTab] = useState<'record' | 'routes'>(
    initialSubView === 'routes' ? 'routes' : 'record'
  );
  const [selectedSport, setSelectedSport] = useState<ActivitySport>('Run');
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [autoPause, setAutoPause] = useState(state.settings.autoPause);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveDistanceKm, setLiveDistanceKm] = useState(0);
  const [liveHr, setLiveHr] = useState(128);
  const [liveElevationM, setLiveElevationM] = useState(0);
  const [selectedRouteId, setSelectedRouteId] = useState<string>(state.routes[0]?.id || '');

  // Route Builder state
  const [routeFilter, setRouteFilter] = useState<'all' | 'popular' | 'recommended' | 'saved' | 'heatmap'>('all');
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteCity, setNewRouteCity] = useState('');
  const [customPoints, setCustomPoints] = useState<[number, number][]>([]);

  useEffect(() => {
    if (initialSubView === 'routes') setSubTab('routes');
  }, [initialSubView]);

  useEffect(() => {
    if (!isRecording || isPaused) return;
    const sportMeta = SPORTS.find((s) => s.sport === selectedSport)!;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setLiveDistanceKm((prev) => Number((prev + sportMeta.baseSpeedKmh / 3600).toFixed(3)));
      setLiveHr((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2;
        return Math.min(176, Math.max(112, prev + delta));
      });
      setLiveElevationM((prev) => (Math.random() > 0.72 ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording, isPaused, selectedSport]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const sportMeta = SPORTS.find((s) => s.sport === selectedSport)!;
  const liveSpeedKmh = isRecording && !isPaused ? sportMeta.baseSpeedKmh : 0;
  const livePaceStr =
    liveSpeedKmh > 0
      ? `${Math.floor(60 / liveSpeedKmh)}:${String(Math.round(((60 / liveSpeedKmh) % 1) * 60)).padStart(2, '0')} /km`
      : '--:-- /km';
  const estCalories = Math.max(12, Math.round((elapsedSec / 60) * (selectedSport === 'Cycling' ? 9.5 : 10.2)));

  const handleSaveRecording = () => {
    const durationMin = Math.max(15, Math.round(elapsedSec / 60));
    const finalDist = liveDistanceKm > 0.1 ? Number(liveDistanceKm.toFixed(2)) : Number(((sportMeta.baseSpeedKmh * durationMin) / 60).toFixed(2));
    const chosenRoute = state.routes.find((r) => r.id === selectedRouteId);

    onRecordSession({
      title: `${selectedSport} Session${chosenRoute ? ` · ${chosenRoute.name.split(' ')[0]}` : ''}`,
      sport: selectedSport,
      timeLabel: 'Just now',
      location: chosenRoute ? chosenRoute.city : 'GPS Tracked · India',
      distanceKm: finalDist,
      durationMin,
      avgPace: sportMeta.baseSpeedKmh > 0 ? livePaceStr : 'Steady',
      avgSpeedKmh: sportMeta.baseSpeedKmh,
      elevationM: liveElevationM || (chosenRoute?.elevationM ?? 14),
      avgHr: liveHr,
      calories: Math.max(110, estCalories),
      moveMinutes: durationMin,
      heartPoints: Math.round(durationMin * 0.7),
      relativeEffort: Math.round(durationMin * 1.6),
      isPR: finalDist >= 5,
      segmentName: chosenRoute?.segment,
      routeId: chosenRoute?.id,
      hrZones: { z1: 15, z2: 25, z3: 32, z4: 20, z5: 8 },
      shared: true,
    });

    setIsRecording(false);
    setIsPaused(false);
    setElapsedSec(0);
    setLiveDistanceKm(0);
    setLiveElevationM(0);
  };

  const activeRoute = state.routes.find((r) => r.id === selectedRouteId) || state.routes[0];

  const filteredRoutes = state.routes.filter((r) => {
    if (routeFilter === 'popular') return r.popular;
    if (routeFilter === 'recommended') return r.recommended;
    if (routeFilter === 'saved') return r.saved;
    return true;
  });

  const handleSvgMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setCustomPoints((prev) => [...prev.slice(-7), [x, y]]);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Sub-navigation between Category A (Activity Tracking) & Category E (Maps & Routes) */}
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => setSubTab('record')}
          className={`flex-1 min-h-[40px] rounded-full text-label-sm transition-colors duration-state-change ${
            subTab === 'record'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
          }`}
        >
          Live Activity &amp; GPS
        </button>
        <button
          type="button"
          onClick={() => setSubTab('routes')}
          className={`flex-1 min-h-[40px] rounded-full text-label-sm transition-colors duration-state-change ${
            subTab === 'routes'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
          }`}
        >
          Maps, Routes &amp; Heatmaps
        </button>
      </div>

      {subTab === 'record' ? (
        <>
          <ActivityRingsCard
            moveMinutesToday={state.moveMinutesToday}
            moveGoalMin={state.settings.moveGoalMin}
            heartPointsToday={state.heartPointsToday}
            heartPointsGoal={state.settings.heartPointsGoal}
            stepsToday={state.stepsToday}
            caloriesBurnedToday={state.caloriesBurnedToday}
            weeklyConsistency={state.weeklyConsistency}
            onQuickAdd15={onQuickAdd15}
          />

          {/* Live Activity Recorder (Category A: 17 modules) */}
          <section className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <h2 className="font-headline text-title-md text-on-surface">Live Activity Recording</h2>
                <span className="text-label-sm text-on-surface-variant">
                  GPS · Route · Pace · HR · Elevation · Auto-Pause
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAutoPause((v) => !v)}
                className={`px-gutter-md py-gutter-xs rounded-full border text-label-sm transition-colors duration-state-change ${
                  autoPause
                    ? 'bg-primary-container border-primary text-on-primary-container'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant'
                }`}
              >
                Auto-Pause: {autoPause ? 'ON' : 'OFF'}
              </button>
            </header>

            {/* Sport Selector */}
            <div className="grid grid-cols-3 gap-gutter-xs">
              {SPORTS.map((item) => {
                const active = selectedSport === item.sport;
                return (
                  <button
                    key={item.sport}
                    type="button"
                    disabled={isRecording}
                    onClick={() => setSelectedSport(item.sport)}
                    className={`flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-sm rounded-md border text-label-sm transition-colors duration-state-change ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                    } disabled:opacity-60`}
                  >
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Route Selection & Live GPS Preview */}
            {state.routes.length > 0 && (
              <div className="flex flex-col gap-gutter-xs">
                <label className="text-label-sm text-on-surface-variant">GPS Route &amp; Segment Map</label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => setSelectedRouteId(e.target.value)}
                  className="w-full rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-body-md text-on-surface focus:outline-none focus:border-primary"
                >
                  {state.routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.city} · {r.distanceKm} km)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeRoute && (
              <div className="relative h-36 rounded-md bg-surface-container-lowest border border-outline-variant overflow-hidden p-gutter-sm">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <pattern id="grid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
                      <path d="M 12.5 0 L 0 0 0 12.5" fill="none" stroke="#242A38" strokeWidth="0.6" />
                    </pattern>
                  </defs>
                  <rect width="100" height="100" fill="url(#grid)" />
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={activeRoute.points.map((p) => `${p[0]},${p[1]}`).join(' ')}
                  />
                  {/* Segment highlight */}
                  {activeRoute.points.length >= 3 && (
                    <polyline
                      fill="none"
                      stroke="#FF6B35"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      points={activeRoute.points
                        .slice(1, 4)
                        .map((p) => `${p[0]},${p[1]}`)
                        .join(' ')}
                    />
                  )}
                  <circle cx={activeRoute.points[0][0]} cy={activeRoute.points[0][1]} r="3" fill="#38BDF8" />
                  <circle
                    cx={activeRoute.points[activeRoute.points.length - 1][0]}
                    cy={activeRoute.points[activeRoute.points.length - 1][1]}
                    r="3.2"
                    fill="#FF6B35"
                  />
                </svg>
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-gutter-sm py-gutter-xs rounded-sm bg-surface-container/90 border border-outline-variant text-label-sm">
                  <span className="text-on-surface truncate">Segment: {activeRoute.segment}</span>
                  <span className="font-mono text-primary tabular-nums">{activeRoute.elevationM}m elev</span>
                </div>
              </div>
            )}

            {/* Live Telemetry Grid */}
            <div className="grid grid-cols-3 gap-gutter-sm p-gutter-md rounded-md bg-surface-container border border-outline-variant">
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">Duration</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {formatTimer(elapsedSec)}
                </span>
              </div>
              <div className="flex flex-col border-l border-outline-variant pl-gutter-sm">
                <span className="text-label-sm text-on-surface-variant">Distance</span>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {liveDistanceKm.toFixed(2)} km
                </span>
              </div>
              <div className="flex flex-col border-l border-outline-variant pl-gutter-sm">
                <span className="text-label-sm text-on-surface-variant">Heart Rate</span>
                <span className="font-mono text-mono-sm text-secondary tabular-nums">{liveHr} bpm</span>
              </div>
              <div className="flex flex-col pt-gutter-xs border-t border-outline-variant">
                <span className="text-label-sm text-on-surface-variant">Pace</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">{livePaceStr}</span>
              </div>
              <div className="flex flex-col pt-gutter-xs border-t border-l border-outline-variant pl-gutter-sm">
                <span className="text-label-sm text-on-surface-variant">Speed</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {liveSpeedKmh.toFixed(1)} km/h
                </span>
              </div>
              <div className="flex flex-col pt-gutter-xs border-t border-l border-outline-variant pl-gutter-sm">
                <span className="text-label-sm text-on-surface-variant">Calories</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {isRecording ? estCalories : 0} kcal
                </span>
              </div>
            </div>

            {/* Recorder Controls */}
            <div className="flex items-center gap-gutter-sm">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsRecording(true);
                    setIsPaused(false);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg hover:bg-on-primary-container transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    play_arrow
                  </span>
                  <span>Start {selectedSport}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] rounded-full bg-surface-container-highest border border-outline-variant text-on-surface text-label-lg"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {isPaused ? 'play_arrow' : 'pause'}
                    </span>
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRecording}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] rounded-full bg-secondary text-on-secondary text-label-lg"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      stop_circle
                    </span>
                    <span>Finish &amp; Save</span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Recent Tracked Sessions */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">Recent GPS &amp; Gym Sessions</h2>
            {state.sessions.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                No sessions recorded yet. Press Start above to log your first activity.
              </p>
            ) : (
              state.sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            )}
          </section>
        </>
      ) : (
        /* Category E: Maps and Routes (9 Modules) */
        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs no-scrollbar">
            {[
              { id: 'all', label: 'Route Discovery' },
              { id: 'popular', label: 'Popular' },
              { id: 'recommended', label: 'Recommended' },
              { id: 'saved', label: 'Saved Routes' },
              { id: 'heatmap', label: 'Heatmaps' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setRouteFilter(pill.id as typeof routeFilter)}
                className={`shrink-0 min-h-[34px] px-gutter-md rounded-full text-label-sm ${
                  routeFilter === pill.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Interactive Route Builder & Heatmap Canvas */}
          <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  {routeFilter === 'heatmap' ? 'Community Activity Heatmap' : 'Interactive Route Builder'}
                </h2>
                <span className="text-label-sm text-on-surface-variant">
                  {routeFilter === 'heatmap'
                    ? 'Density overlay across Indian running & cycling corridors'
                    : 'Tap the GPS canvas to plot waypoints & save a custom route'}
                </span>
              </div>
              <span className="font-mono text-mono-sm text-primary tabular-nums">
                {(customPoints.length * 1.15).toFixed(1)} km
              </span>
            </header>

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              onClick={handleSvgMapClick}
              className="w-full h-44 rounded-md bg-surface-container-lowest border border-outline-variant cursor-crosshair"
            >
              <defs>
                <pattern id="routeGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1A1F2D" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#routeGrid)" />

              {/* Heatmap corridors */}
              {state.routes.map((r) => (
                <polyline
                  key={r.id}
                  fill="none"
                  stroke={routeFilter === 'heatmap' ? '#FF6B35' : '#3E484F'}
                  strokeOpacity={routeFilter === 'heatmap' ? 0.55 : 0.45}
                  strokeWidth={routeFilter === 'heatmap' ? 4.5 : 1.5}
                  strokeLinecap="round"
                  points={r.points.map((p) => `${p[0]},${p[1]}`).join(' ')}
                />
              ))}

              {/* Custom plotted route */}
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={customPoints.map((p) => `${p[0]},${p[1]}`).join(' ')}
              />
              {customPoints.map((pt, i) => (
                <circle
                  key={`${pt[0]}-${pt[1]}-${i}`}
                  cx={pt[0]}
                  cy={pt[1]}
                  r="2.4"
                  fill={i === customPoints.length - 1 ? '#FF6B35' : '#38BDF8'}
                />
              ))}
            </svg>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <input
                type="text"
                value={newRouteName}
                onChange={(e) => setNewRouteName(e.target.value)}
                placeholder="New route name..."
                className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
              <input
                type="text"
                value={newRouteCity}
                onChange={(e) => setNewRouteCity(e.target.value)}
                placeholder="City"
                className="rounded-md bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCustomPoints([])}
                className="px-gutter-lg min-h-[40px] rounded-full bg-surface-container border border-outline-variant text-label-sm text-on-surface-variant"
              >
                Reset Path
              </button>
              <button
                type="button"
                disabled={customPoints.length < 2}
                onClick={() => {
                  const name = newRouteName.trim() || `Custom ${selectedSport} Route`;
                  onAddCustomRoute({
                    name,
                    city: newRouteCity.trim() || 'India',
                    sport: selectedSport,
                    distanceKm: Number((customPoints.length * 1.15).toFixed(2)),
                    elevationM: customPoints.length * 8,
                    popular: false,
                    recommended: true,
                    saved: true,
                    segment: 'Custom Plotted Segment',
                    points: customPoints,
                  });
                  setNewRouteName('');
                  setCustomPoints([]);
                }}
                className="flex-1 min-h-[40px] rounded-full bg-primary text-on-primary text-label-sm disabled:opacity-50"
              >
                Save Route
              </button>
            </div>
          </article>

          {/* Route Cards */}
          {filteredRoutes.map((route) => (
            <article
              key={route.id}
              className="p-gutter-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-title-md text-on-surface">{route.name}</h3>
                  <span className="text-label-sm text-on-surface-variant">
                    {route.city} · {route.sport} · Segment: {route.segment}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSaveRoute(route.id)}
                  className={`px-gutter-md py-gutter-xs rounded-full border text-label-sm ${
                    route.saved
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-surface-container border-outline-variant text-on-surface-variant'
                  }`}
                >
                  {route.saved ? 'Saved' : 'Save'}
                </button>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant text-label-sm">
                <span className="font-mono text-primary tabular-nums">{route.distanceKm} km</span>
                <span className="font-mono text-on-surface-variant tabular-nums">
                  {route.elevationM}m elev
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRouteId(route.id);
                    setSubTab('record');
                  }}
                  className="text-primary hover:underline"
                >
                  Use Route →
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
