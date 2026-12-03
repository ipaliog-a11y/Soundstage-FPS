import {
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Gauge,
  MapPin,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROOM_ORDER, ROOMS, TIME_PRESETS } from '../data/roomsData';
import { QualityMode, RoomId } from '../types/soundstage';

interface ControlDockProps {
  activeRoom: RoomId;
  timeOfDay: number;
  liveSync: boolean;
  audioMuted: boolean;
  waypointsVisible: boolean;
  qualityMode: QualityMode;
  collapsed: boolean;
  onSelectRoom: (roomId: RoomId) => void;
  onChangeTime: (hour: number) => void;
  onToggleLiveSync: () => void;
  onToggleAudio: () => void;
  onToggleWaypoints: () => void;
  onCycleQuality: () => void;
  onStartTour: () => void;
  onToggleCollapsed: () => void;
}

function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function ControlDock({
  activeRoom,
  timeOfDay,
  liveSync,
  audioMuted,
  waypointsVisible,
  qualityMode,
  collapsed,
  onSelectRoom,
  onChangeTime,
  onToggleLiveSync,
  onToggleAudio,
  onToggleWaypoints,
  onCycleQuality,
  onStartTour,
  onToggleCollapsed,
}: ControlDockProps) {
  const qualityLabel =
    qualityMode === 'auto' ? 'Auto' : qualityMode === 'high' ? 'High' : 'Balanced';

  return (
    <div
      className={`fixed bottom-0 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center w-[min(960px,95vw)] pb-3 transition-transform duration-200 ease-out pointer-events-none ${
        collapsed ? 'translate-y-[calc(100%-38px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#161412]/95 border border-b-0 border-[#F5F2EB]/14 text-[11px] font-medium text-[#A69F92] hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43]"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
      </button>

      {/* Main Unified Control Dock */}
      <div className="pointer-events-auto w-full rounded-xl bg-[#161412]/95 border border-[#F5F2EB]/14 shadow-[0_14px_40px_rgba(0,0,0,0.55)] px-3.5 py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
        {/* Zone 1: Room Switcher */}
        <div
          role="tablist"
          aria-label="Select room"
          className="flex items-center gap-1 p-1 rounded-lg bg-[#0E0D0C] border border-[#F5F2EB]/8 shrink-0"
        >
          {ROOM_ORDER.map((id) => {
            const room = ROOMS[id];
            const active = activeRoom === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectRoom(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43] ${
                  active
                    ? 'bg-[#D99B43] text-[#141311] font-semibold'
                    : 'text-[#C8C2B6] hover:text-[#F5F2EB]'
                }`}
              >
                {room.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Zone 2: Dynamic Time-of-Day Scrubber + Presets + Live Sync */}
        <div className="flex flex-1 min-w-[260px] items-center gap-2.5 px-1">
          <span
            className="text-xs text-[#F5F2EB] w-[42px] shrink-0 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
            title="Current scene lighting time"
          >
            {formatHour(timeOfDay)}
          </span>

          <input
            type="range"
            min={0}
            max={23.95}
            step={0.05}
            value={timeOfDay}
            onChange={(e) => onChangeTime(parseFloat(e.target.value))}
            aria-label="Time of day lighting"
            className="soundstage-slider flex-1 min-w-[78px]"
          />

          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {TIME_PRESETS.map((preset) => {
              const isNear = !liveSync && Math.abs(timeOfDay - preset.hour) < 0.7;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeTime(preset.hour)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43] ${
                    isNear
                      ? 'bg-[#F5F2EB]/16 text-[#F5F2EB]'
                      : 'text-[#A69F92] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                  }`}
                >
                  {preset.label === 'Golden Hour' ? 'Golden' : preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleLiveSync}
            title="Sync lighting to your local clock"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43] ${
              liveSync
                ? 'bg-[#D99B43]/22 text-[#EAB668] border border-[#D99B43]/40'
                : 'text-[#A69F92] hover:text-[#F5F2EB] bg-[#F5F2EB]/6 border border-transparent'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Live</span>
          </button>
        </div>

        {/* Zone 3: Spatial Audio, Waypoints, Tour & Quality */}
        <div className="flex items-center gap-1.5 shrink-0 border-l border-[#F5F2EB]/10 pl-2.5">
          <button
            type="button"
            onClick={onStartTour}
            title="Inspect room highlights"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#D6D0C4] hover:text-[#F5F2EB] bg-[#F5F2EB]/6 hover:bg-[#F5F2EB]/12 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43]"
          >
            <Compass className="w-3.5 h-3.5 text-[#D99B43]" />
            <span className="hidden md:inline">Highlights</span>
          </button>

          <button
            type="button"
            onClick={onToggleWaypoints}
            title={waypointsVisible ? 'Hide floor waypoints' : 'Show floor waypoints'}
            aria-pressed={waypointsVisible}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43] ${
              waypointsVisible
                ? 'bg-[#F5F2EB]/14 text-[#F5F2EB]'
                : 'text-[#A69F92] hover:text-[#F5F2EB] bg-[#F5F2EB]/5'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Waypoints</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioMuted ? 'Unmute spatial audio' : 'Mute spatial audio'}
            aria-pressed={!audioMuted}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43] ${
              !audioMuted
                ? 'bg-[#F5F2EB]/14 text-[#F5F2EB]'
                : 'text-[#A69F92] hover:text-[#F5F2EB] bg-[#F5F2EB]/5'
            }`}
          >
            {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{audioMuted ? 'Muted' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onCycleQuality}
            title="Render quality mode"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#A69F92] hover:text-[#F5F2EB] bg-[#F5F2EB]/5 hover:bg-[#F5F2EB]/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D99B43]"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>{qualityLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
