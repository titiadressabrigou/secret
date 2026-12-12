"use client";

import { PawPrint, Pause, Play, Settings2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimePetArt } from "@/components/anime-pets/pet-art";
import {
  ANIME_PET_DEFINITIONS,
  DEFAULT_ANIME_PET_RUNTIME_SETTINGS,
  DEFAULT_ANIME_PET_PREFERENCES,
  isAnimePetCriticalPath,
  isAnimePetRouteAllowed,
  normalizeAnimePetPreferences,
  normalizeAnimePetAdminSettings,
  resolveAnimePetCount,
  type AnimePetAdminSettings,
  type AnimePetId,
  type AnimePetPreferences,
  type AnimePetState,
} from "@/src/lib/anime-pets/contracts";
import { getAnimePetStateDuration, nextAnimePetState, type AnimePetEvent } from "@/src/lib/anime-pets/state-machine";

const PREFERENCES_KEY = "mdh3d:anime-pets:preferences:v1";

type AnimePetEngineProps = {
  enabled?: boolean;
  preview?: boolean;
  settings?: Partial<AnimePetAdminSettings>;
};

type PetRuntime = {
  id: AnimePetId;
  x: number;
  y: number;
  velocity: number;
  direction: 1 | -1;
  state: AnimePetState;
  stateUntil: number;
  groundY: number;
  pointerId: number | null;
  dragged: boolean;
};

function readPreferences(): AnimePetPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    return raw ? normalizeAnimePetPreferences(JSON.parse(raw) as Partial<AnimePetPreferences>) : DEFAULT_ANIME_PET_PREFERENCES;
  } catch {
    return DEFAULT_ANIME_PET_PREFERENCES;
  }
}

function writePreferences(preferences: AnimePetPreferences) {
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    return;
  }
}

function clampPosition(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function isFormElement(target: EventTarget | null) {
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement || (target instanceof HTMLElement && target.isContentEditable);
}

export function AnimePetEngine({ enabled = false, preview = false, settings: inputSettings }: AnimePetEngineProps) {
  const pathname = usePathname();
  const laneRef = useRef<HTMLDivElement | null>(null);
  const petRefs = useRef<Partial<Record<AnimePetId, HTMLButtonElement | null>>>({});
  const runtimes = useRef<Partial<Record<AnimePetId, PetRuntime>>>({});
  const timers = useRef<number[]>([]);
  const [preferences, setPreferences] = useState<AnimePetPreferences>(DEFAULT_ANIME_PET_PREFERENCES);
  const [stateByPet, setStateByPet] = useState<Partial<Record<AnimePetId, AnimePetState>>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [formFocused, setFormFocused] = useState(false);
  const [viewport, setViewport] = useState({ coarse: false });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [remoteSettings, setRemoteSettings] = useState<Partial<AnimePetAdminSettings>>({});
  const settings = useMemo(() => normalizeAnimePetAdminSettings({ ...DEFAULT_ANIME_PET_RUNTIME_SETTINGS, ...remoteSettings, ...inputSettings }), [inputSettings, remoteSettings]);

  useEffect(() => {
    setPreferences(readPreferences());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(pointer: coarse)");
    const updateMedia = () => {
      setReducedMotion(motion.matches);
      setViewport({ coarse: pointer.matches });
    };
    updateMedia();
    motion.addEventListener?.("change", updateMedia);
    pointer.addEventListener?.("change", updateMedia);
    return () => {
      motion.removeEventListener?.("change", updateMedia);
      pointer.removeEventListener?.("change", updateMedia);
    };
  }, []);

  useEffect(() => {
    if (!enabled || preview) return;
    let cancelled = false;
    fetch("/api/anime-pets/settings", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { settings?: Partial<AnimePetAdminSettings> } | null) => {
        if (!cancelled && payload?.settings) setRemoteSettings(payload.settings);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, preview]);

  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => setFormFocused(isFormElement(event.target));
    const onFocusOut = () => setFormFocused(isFormElement(document.activeElement));
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  const allowed = Boolean(preview || (enabled && settings.enabled)) && !preferences.hidden && !formFocused && !isAnimePetCriticalPath(pathname || "") && (preview || isAnimePetRouteAllowed(pathname || "/", settings.allowedRoutes));
  const selectedPetIds = useMemo(() => {
    const selected = preferences.selectedPetIds.filter((id) => settings.enabledPetIds.includes(id));
    const candidates = selected.length ? selected : settings.enabledPetIds;
    return candidates.slice(0, resolveAnimePetCount(viewport.coarse, settings));
  }, [preferences.selectedPetIds, settings, viewport.coarse]);
  const definitions = useMemo(() => selectedPetIds.map((id) => ANIME_PET_DEFINITIONS.find((definition) => definition.id === id)).filter(Boolean), [selectedPetIds]);

  const persist = useCallback((next: AnimePetPreferences) => {
    const normalized = normalizeAnimePetPreferences(next);
    setPreferences(normalized);
    writePreferences(normalized);
  }, []);

  const emitState = useCallback((id: AnimePetId, event: AnimePetEvent) => {
    const runtime = runtimes.current[id];
    if (!runtime) return;
    const next = nextAnimePetState(runtime.state, event);
    runtime.state = next;
    runtime.stateUntil = performance.now() + getAnimePetStateDuration(next);
    setStateByPet((current) => ({ ...current, [id]: next }));
  }, []);

  const positionPet = useCallback((runtime: PetRuntime) => {
    const element = petRefs.current[runtime.id];
    if (!element) return;
    element.style.transform = `translate3d(${runtime.x}px, ${runtime.y}px, 0) scaleX(${runtime.direction})`;
  }, []);

  useEffect(() => {
    if (!allowed) return;
    const lane = laneRef.current;
    if (!lane) return;
    const width = Math.max(240, lane.clientWidth - preferences.size);
    const height = Math.max(36, lane.clientHeight - preferences.size);
    const nextRuntimes: Partial<Record<AnimePetId, PetRuntime>> = {};
    selectedPetIds.forEach((id, index) => {
      const direction = index % 2 === 0 ? 1 : -1;
      const runtime: PetRuntime = {
        id,
        x: clampPosition(24 + index * 86, 0, width),
        y: clampPosition(index % 2 ? 4 : 18, 0, height),
        velocity: (18 + index * 4) * preferences.speed,
        direction,
        state: reducedMotion || preferences.paused ? "IDLE" : "WALK",
        stateUntil: 0,
        groundY: clampPosition(index % 2 ? 4 : 18, 0, height),
        pointerId: null,
        dragged: false,
      };
      nextRuntimes[id] = runtime;
      setStateByPet((current) => ({ ...current, [id]: runtime.state }));
    });
    runtimes.current = nextRuntimes;
    Object.values(nextRuntimes).forEach((runtime) => runtime && positionPet(runtime));
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    };
  }, [allowed, positionPet, preferences.paused, preferences.size, preferences.speed, reducedMotion, selectedPetIds]);

  useEffect(() => {
    if (!allowed || reducedMotion || preferences.paused) return;
    let frame: number | null = null;
    let active = true;
    let last = performance.now();
    const tick = (now: number) => {
      frame = null;
      if (!active || document.hidden) return;
      const delta = Math.min(48, now - last);
      last = now;
      const lane = laneRef.current;
      if (lane) {
        const width = Math.max(240, lane.clientWidth - preferences.size);
        const height = Math.max(36, lane.clientHeight - preferences.size);
        Object.values(runtimes.current).forEach((runtime) => {
          if (!runtime || runtime.pointerId !== null || runtime.state === "HIDDEN") return;
          if (runtime.stateUntil && now >= runtime.stateUntil) {
            runtime.state = nextAnimePetState(runtime.state, "TICK");
            runtime.stateUntil = 0;
            setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
          }
          if (["IDLE", "WALK", "RUN"].includes(runtime.state)) {
            runtime.x += runtime.velocity * runtime.direction * (delta / 1000);
            if (runtime.x <= 0 || runtime.x >= width) {
              runtime.x = clampPosition(runtime.x, 0, width);
              runtime.direction = runtime.direction === 1 ? -1 : 1;
              runtime.state = "WALK";
              setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
            }
            if (runtime.state === "IDLE" && Math.random() < 0.0005) {
              runtime.state = "SLEEP";
              runtime.stateUntil = now + 3500;
              setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
            } else if (runtime.state === "WALK" && Math.random() < 0.001) {
              runtime.state = "RUN";
              runtime.stateUntil = now + 900;
              setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
            } else if (Math.random() < 0.0025) {
              runtime.state = "JUMP";
              runtime.stateUntil = now + 480;
              setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
            }
          } else if (runtime.state === "JUMP") {
            runtime.y = clampPosition(runtime.y - delta * 0.07, 0, height);
          } else if (runtime.state === "FALL") {
            runtime.y = clampPosition(runtime.y + delta * 0.1, 0, runtime.groundY);
            if (runtime.y >= runtime.groundY) {
              runtime.state = "LAND";
              runtime.stateUntil = now + 320;
              setStateByPet((current) => ({ ...current, [runtime.id]: runtime.state }));
            }
          }
          positionPet(runtime);
        });
        const activeRuntimes = Object.values(runtimes.current).filter((runtime): runtime is PetRuntime => Boolean(runtime && runtime.pointerId === null));
        for (let index = 0; index < activeRuntimes.length; index += 1) {
          for (let otherIndex = index + 1; otherIndex < activeRuntimes.length; otherIndex += 1) {
            const first = activeRuntimes[index];
            const second = activeRuntimes[otherIndex];
            if (Math.abs(first.x - second.x) < preferences.size * 0.72 && Math.abs(first.y - second.y) < preferences.size * 0.6 && first.state === "WALK" && second.state === "WALK") {
              emitState(first.id, "INTERACTION");
              emitState(second.id, "INTERACTION");
            }
          }
        }
      }
      schedule();
    };
    const schedule = () => {
      if (!active || document.hidden || frame !== null) return;
      frame = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      const visible = !document.hidden;
      setDocumentVisible(visible);
      if (!visible) {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        return;
      }
      last = performance.now();
      schedule();
    };
    document.addEventListener("visibilitychange", onVisibility);
    setDocumentVisible(!document.hidden);
    schedule();
    return () => {
      active = false;
      if (frame !== null) cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [allowed, emitState, positionPet, preferences.paused, preferences.size, reducedMotion]);

  useEffect(() => {
    if (!allowed || !settings.commercialEvents) return;
    const onCommerceEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string }>).detail;
      if (!detail?.name || !/(add_to_cart|purchase|begin_checkout)/i.test(detail.name)) return;
      const firstPet = selectedPetIds[0];
      if (firstPet) emitState(firstPet, detail.name === "purchase" ? "CELEBRATE" : "CLICK");
    };
    window.addEventListener("mdh:commerce-event", onCommerceEvent);
    return () => window.removeEventListener("mdh:commerce-event", onCommerceEvent);
  }, [allowed, emitState, selectedPetIds, settings.commercialEvents]);

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>, id: AnimePetId) => {
    const runtime = runtimes.current[id];
    const lane = laneRef.current;
    if (!runtime || !lane) return;
    const rect = lane.getBoundingClientRect();
    runtime.pointerId = event.pointerId;
    runtime.dragged = false;
    runtime.x = clampPosition(event.clientX - rect.left - preferences.size / 2, 0, Math.max(0, rect.width - preferences.size));
    runtime.y = clampPosition(event.clientY - rect.top - preferences.size / 2, 0, Math.max(0, rect.height - preferences.size));
    event.currentTarget.setPointerCapture(event.pointerId);
    emitState(id, "DRAG_START");
    positionPet(runtime);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>, id: AnimePetId) => {
    const runtime = runtimes.current[id];
    const lane = laneRef.current;
    if (!runtime || runtime.pointerId !== event.pointerId || !lane) return;
    const rect = lane.getBoundingClientRect();
    const nextX = clampPosition(event.clientX - rect.left - preferences.size / 2, 0, Math.max(0, rect.width - preferences.size));
    const nextY = clampPosition(event.clientY - rect.top - preferences.size / 2, 0, Math.max(0, rect.height - preferences.size));
    runtime.dragged = runtime.dragged || Math.abs(nextX - runtime.x) > 4 || Math.abs(nextY - runtime.y) > 4;
    runtime.x = nextX;
    runtime.y = nextY;
    positionPet(runtime);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>, id: AnimePetId) => {
    const runtime = runtimes.current[id];
    if (!runtime || runtime.pointerId !== event.pointerId) return;
    runtime.pointerId = null;
    emitState(id, "DRAG_END");
    if (runtime.dragged) {
      const timer = window.setTimeout(() => {
        runtime.dragged = false;
      }, 50);
      timers.current.push(timer);
    }
  };

  const handleClick = (id: AnimePetId) => {
    const runtime = runtimes.current[id];
    if (!runtime || runtime.dragged) return;
    emitState(id, "CLICK");
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLButtonElement>, id: AnimePetId) => {
    event.preventDefault();
    emitState(id, "DOUBLE_CLICK");
  };

  if (!allowed) {
    if (!enabled && !preview) return null;
    return preferences.hidden && !isAnimePetCriticalPath(pathname || "") ? (
      <button type="button" className="anime-pets-reopen" onClick={() => persist({ ...preferences, hidden: false })} aria-label="Mostrar mascotes MDH3D">
        <PawPrint aria-hidden="true" />
      </button>
    ) : null;
  }

  return (
    <div className={`anime-pets-layer${preferences.paused ? " is-paused" : ""}${documentVisible ? "" : " is-background"}`} data-testid="anime-pet-engine" data-preview={preview ? "true" : "false"} data-paused={String(preferences.paused)} data-page-visible={String(documentVisible)} aria-label="Mascotes visuais opcionais da MDH3D">
      <div ref={laneRef} className="anime-pets-lane" data-pet-count={definitions.length}>
        {definitions.map((definition) => {
          if (!definition) return null;
          const state = stateByPet[definition.id] || "IDLE";
          return (
            <button
              key={definition.id}
              ref={(element) => { petRefs.current[definition.id] = element; }}
              type="button"
              className={`anime-pet-button anime-pet-state-${state.toLowerCase()}`}
              style={{ width: preferences.size, height: preferences.size }}
              onPointerDown={(event) => handlePointerDown(event, definition.id)}
              onPointerMove={(event) => handlePointerMove(event, definition.id)}
              onPointerUp={(event) => handlePointerUp(event, definition.id)}
              onPointerCancel={(event) => handlePointerUp(event, definition.id)}
              onClick={() => handleClick(definition.id)}
              onDoubleClick={(event) => handleDoubleClick(event, definition.id)}
              onContextMenu={(event) => { event.preventDefault(); setMenuOpen(true); }}
              aria-label={`${definition.name}, ${definition.role}. Clique para interagir; arraste para mover.`}
              title={`${definition.name} · ${definition.role}`}
            >
              <AnimePetArt id={definition.id} state={state} />
            </button>
          );
        })}
      </div>
      <button type="button" className="anime-pets-settings-trigger" onClick={() => setMenuOpen((current) => !current)} aria-label="Configurar mascotes MDH3D" aria-expanded={menuOpen}>
        <Settings2 aria-hidden="true" />
      </button>
      {menuOpen ? (
        <div className="anime-pets-menu" role="dialog" aria-label="Preferências dos mascotes MDH3D">
          <div className="anime-pets-menu-header"><strong>Mascotes MDH</strong><button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar preferências"><X aria-hidden="true" /></button></div>
          <p>Pequenos, opcionais e fora do checkout.</p>
          <div className="anime-pets-menu-row">
            <button type="button" onClick={() => persist({ ...preferences, paused: !preferences.paused })}>{preferences.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}{preferences.paused ? "Retomar" : "Pausar"}</button>
            <button type="button" onClick={() => persist({ ...preferences, hidden: true })}>Ocultar</button>
          </div>
          <div className="anime-pets-menu-row">
            <button type="button" onClick={() => persist({ ...preferences, size: preferences.size - 8 })}>Menor</button>
            <span aria-label={`Tamanho ${preferences.size} pixels`}>{preferences.size}px</span>
            <button type="button" onClick={() => persist({ ...preferences, size: preferences.size + 8 })}>Maior</button>
          </div>
          <div className="anime-pets-choice-list" aria-label="Escolher personagem">
            {ANIME_PET_DEFINITIONS.map((definition) => {
              const selected = preferences.selectedPetIds.includes(definition.id);
              return <button key={definition.id} type="button" className={selected ? "is-selected" : ""} onClick={() => persist({ ...preferences, selectedPetIds: selected ? preferences.selectedPetIds.filter((id) => id !== definition.id) : [...preferences.selectedPetIds, definition.id] })}>{definition.name}<small>{definition.role}</small></button>;
            })}
          </div>
          <small className="anime-pets-rights-note">Arte original MDH3D · sem personagem de franquia.</small>
        </div>
      ) : null}
    </div>
  );
}
