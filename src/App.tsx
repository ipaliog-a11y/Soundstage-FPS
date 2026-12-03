import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { PropTriviaCard } from './components/PropTriviaCard';
import { ROOMS } from './data/roomsData';
import { SoundstageEngine } from './engine/SoundstageEngine';
import { HoverInfo, QualityMode, RoomId } from './types/soundstage';

function getLocalClockHour(): number {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SoundstageEngine | null>(null);

  const [activeRoom, setActiveRoom] = useState<RoomId>('central-perk');
  const [timeOfDay, setTimeOfDay] = useState<number>(13.75);
  const [liveSync, setLiveSync] = useState<boolean>(false);
  const [audioMuted, setAudioMuted] = useState<boolean>(false);
  const [waypointsVisible, setWaypointsVisible] = useState<boolean>(true);
  const [qualityMode, setQualityMode] = useState<QualityMode>('auto');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [showNavHint, setShowNavHint] = useState<boolean>(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Mount Three.js engine once in isolated container (never tears down on React UI updates)
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    try {
      const engine = new SoundstageEngine(
        mount,
        {
          onHoverProp: (info) => setHoverInfo(info),
          onSelectProp: (propId) => setSelectedPropId(propId),
          onUserNavigated: () => setShowNavHint(false),
          onAudioUnlocked: () => {
            // Audio context unlocked smoothly on first gesture
          },
        },
        13.75
      );
      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError('WebGL is unavailable in this browser session. Enable hardware acceleration to explore the 3D rooms.');
      return undefined;
    }
  }, []);

  // Live clock sync interval when enabled
  useEffect(() => {
    if (!liveSync) return;
    const syncNow = () => {
      const h = getLocalClockHour();
      setTimeOfDay(h);
      engineRef.current?.setTargetHour(h);
    };
    syncNow();
    const timer = window.setInterval(syncNow, 15000);
    return () => window.clearInterval(timer);
  }, [liveSync]);

  // Keyboard shortcut 'H' to toggle HUD visibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const roomMeta = ROOMS[activeRoom];

  const selectedPropIndex = useMemo(() => {
    if (!selectedPropId) return -1;
    return roomMeta.props.findIndex((p) => p.id === selectedPropId);
  }, [roomMeta.props, selectedPropId]);

  const selectedProp = selectedPropIndex >= 0 ? roomMeta.props[selectedPropIndex] : null;

  const handleSelectRoom = useCallback((roomId: RoomId) => {
    setActiveRoom(roomId);
    setSelectedPropId(null);
    setHoverInfo(null);
    engineRef.current?.switchRoom(roomId);
  }, []);

  const handleChangeTime = useCallback((hour: number) => {
    setLiveSync(false);
    setTimeOfDay(hour);
    engineRef.current?.setTargetHour(hour);
  }, []);

  const handleToggleLiveSync = useCallback(() => {
    setLiveSync((prev) => {
      const next = !prev;
      if (next) {
        const h = getLocalClockHour();
        setTimeOfDay(h);
        engineRef.current?.setTargetHour(h);
      }
      return next;
    });
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioMuted((prev) => {
      const next = !prev;
      engineRef.current?.setAudioMuted(next);
      return next;
    });
  }, []);

  const handleToggleWaypoints = useCallback(() => {
    setWaypointsVisible((prev) => {
      const next = !prev;
      engineRef.current?.setWaypointsVisible(next);
      return next;
    });
  }, []);

  const handleCycleQuality = useCallback(() => {
    setQualityMode((prev) => {
      const next: QualityMode = prev === 'auto' ? 'high' : prev === 'high' ? 'balanced' : 'auto';
      engineRef.current?.setQualityMode(next);
      return next;
    });
  }, []);

  const handleStartTour = useCallback(() => {
    const props = ROOMS[activeRoom].props;
    if (props.length === 0) return;
    if (selectedPropIndex >= 0) {
      const nextIdx = (selectedPropIndex + 1) % props.length;
      engineRef.current?.focusProp(props[nextIdx].id);
    } else {
      engineRef.current?.focusProp(props[0].id);
    }
    setShowNavHint(false);
  }, [activeRoom, selectedPropIndex]);

  const handlePrevProp = useCallback(() => {
    const props = roomMeta.props;
    if (props.length === 0) return;
    const prevIdx = (selectedPropIndex - 1 + props.length) % props.length;
    engineRef.current?.focusProp(props[prevIdx].id);
  }, [roomMeta.props, selectedPropIndex]);

  const handleNextProp = useCallback(() => {
    const props = roomMeta.props;
    if (props.length === 0) return;
    const nextIdx = (selectedPropIndex + 1) % props.length;
    engineRef.current?.focusProp(props[nextIdx].id);
  }, [roomMeta.props, selectedPropIndex]);

  const handleCloseProp = useCallback(() => {
    engineRef.current?.exitFocus();
  }, []);

  const handleTriggerPropAction = useCallback(() => {
    if (!selectedProp) return;
    engineRef.current?.triggerPropAction(selectedProp.id);
  }, [selectedProp]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#141311]">
      {/* Dedicated WebGL Mount Container (isolated from React HUD state) */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#141311] p-6">
          <div className="max-w-md rounded-xl border border-[#F5F2EB]/14 bg-[#1C1A17] p-6 text-center">
            <h1
              className="text-xl font-medium text-[#F5F2EB]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Soundstage
            </h1>
            <p className="mt-2 text-sm text-[#A69F92] leading-relaxed">{webglError}</p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Brand & Room Header (Zero pill badges, zero clutter) */}
      <header className="fixed top-4 left-5 z-20 pointer-events-none select-none">
        <div className="inline-flex flex-col rounded-lg bg-[#161412]/88 border border-[#F5F2EB]/10 px-3.5 py-2.5">
          <div className="flex items-baseline gap-2.5">
            <span
              className="text-base sm:text-lg font-medium tracking-tight text-[#F5F2EB] whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Soundstage
            </span>
            <span className="text-[#F5F2EB]/25" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-medium text-[#EAB668] whitespace-nowrap">
              {roomMeta.title}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#A69F92]">
            <span>{roomMeta.series}</span>
            <span aria-hidden="true">·</span>
            <span>{roomMeta.eraLocation}</span>
          </div>
        </div>
      </header>

      {/* Cursor-Anchored Interactive Prop Tooltip */}
      {hoverInfo && !selectedProp && (
        <div
          className="fixed z-20 pointer-events-none rounded-lg bg-[#161412]/95 border border-[#D99B43]/45 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.48)]"
          style={{
            left: Math.min(hoverInfo.x + 16, window.innerWidth - 220),
            top: Math.max(hoverInfo.y - 44, 16),
          }}
        >
          <div className="text-xs font-semibold text-[#F5F2EB] whitespace-nowrap">
            {hoverInfo.title}
          </div>
          <div className="text-[11px] text-[#D99B43] whitespace-nowrap">
            Click to inspect · {hoverInfo.category}
          </div>
        </div>
      )}

      {/* Discreet First-Visit Navigation Cue */}
      {showNavHint && !selectedProp && !dockCollapsed && (
        <div className="fixed bottom-[94px] left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden sm:block">
          <p className="rounded-lg bg-[#161412]/86 border border-[#F5F2EB]/10 px-3.5 py-1.5 text-xs text-[#C8C2B6] whitespace-nowrap">
            WASD or Arrows to walk · Drag to look · Click objects or floor rings
          </p>
        </div>
      )}

      {/* Compact Prop Trivia Card (when an interactive prop is focused) */}
      {selectedProp && (
        <PropTriviaCard
          prop={selectedProp}
          index={selectedPropIndex}
          total={roomMeta.props.length}
          dockCollapsed={dockCollapsed}
          onTriggerAction={handleTriggerPropAction}
          onPrev={handlePrevProp}
          onNext={handleNextProp}
          onClose={handleCloseProp}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        activeRoom={activeRoom}
        timeOfDay={timeOfDay}
        liveSync={liveSync}
        audioMuted={audioMuted}
        waypointsVisible={waypointsVisible}
        qualityMode={qualityMode}
        collapsed={dockCollapsed}
        onSelectRoom={handleSelectRoom}
        onChangeTime={handleChangeTime}
        onToggleLiveSync={handleToggleLiveSync}
        onToggleAudio={handleToggleAudio}
        onToggleWaypoints={handleToggleWaypoints}
        onCycleQuality={handleCycleQuality}
        onStartTour={handleStartTour}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
      />
    </main>
  );
}
