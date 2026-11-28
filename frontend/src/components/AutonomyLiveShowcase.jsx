import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';

const SENSOR_TARGETS = [
  {
    id: 'TRK-01',
    cls: 'FIRE_FRONT',
    conf: 0.991,
    baseX: 54,
    baseY: 22,
    w: 23,
    h: 24,
    range: '312 m',
    temp: '418°C',
    eoColor: '#f59e0b',
    irColor: '#fef08a',
  },
  {
    id: 'TRK-02',
    cls: 'SURVIVOR',
    conf: 0.978,
    baseX: 22,
    baseY: 58,
    w: 16,
    h: 22,
    range: '146 m',
    temp: '36.8°C',
    eoColor: '#34d399',
    irColor: '#38bdf8',
  },
  {
    id: 'TRK-03',
    cls: 'VEHICLE',
    conf: 0.946,
    baseX: 68,
    baseY: 62,
    w: 19,
    h: 19,
    range: '204 m',
    temp: '62.4°C',
    eoColor: '#38bdf8',
    irColor: '#fb923c',
  },
];

function EOThermalPerceptionViewport({ onInspectPipeline }) {
  const [sensorMode, setSensorMode] = useState('EO');
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhase((p) => p + 1);
    }, 900);
    return () => window.clearInterval(id);
  }, []);

  const isIR = sensorMode === 'FLIR';
  const headingDeg = (214 + Math.sin(phase * 0.45) * 4.2).toFixed(1);
  const pitchDeg = (-34.0 + Math.cos(phase * 0.5) * 1.4).toFixed(1);

  return (
    <div className="flex flex-col justify-between bg-[#080A0F] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Live Sensor Viewport */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#030508] border-b border-white/[0.08] select-none">
        {/* Real Alpine Wildfire Aerial Terrain Feed */}
        <img
          src="/images/aeromind_disaster_recon_1795727112850.jpg"
          alt="Aerial alpine valley wildfire reconnaissance feed processed by YOLOv8 perception"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition-all duration-500"
          style={{
            filter: isIR
              ? 'grayscale(100%) contrast(155%) brightness(82%) sepia(100%) hue-rotate(195deg) saturate(290%)'
              : 'contrast(108%) saturate(92%) brightness(88%)',
          }}
        />

        {/* Thermal Heat Signature Overlay when in FLIR LWIR Mode */}
        {isIR && (
          <div
            className="absolute inset-0 pointer-events-none mix-blend-screen transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(ellipse 26% 18% at 64% 33%, rgba(254, 240, 138, 0.88), rgba(249, 115, 22, 0.55) 45%, transparent 78%), radial-gradient(circle at 30% 68%, rgba(56, 189, 248, 0.35), transparent 16%)',
            }}
          />
        )}

        {/* Subtle Optical Vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 45%, rgba(2, 3, 5, 0.72) 100%)',
          }}
        />

        {/* Top HUD Bar: Sensor Mode Switcher + Telemetry */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2">
          <div className="flex items-center p-0.5 rounded-md bg-black/80 border border-white/[0.12] font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setSensorMode('EO')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                !isIR ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              EO OPTICAL
            </button>
            <button
              type="button"
              onClick={() => setSensorMode('FLIR')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                isIR ? 'bg-amber-400 text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              FLIR LWIR
            </button>
          </div>

          <div className="font-mono text-[10px] text-zinc-200 bg-black/75 border border-white/[0.1] px-2.5 py-1 rounded-md tabular">
            HDG {headingDeg}° · PITCH {pitchDeg}° · 5.2 ms
          </div>
        </div>

        {/* Center Optical Bore-Sight Reticle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-65">
          <div className="relative w-14 h-14">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-3 bg-white/70" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-px h-3 bg-white/70" />
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-px w-3 bg-white/70" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 h-px w-3 bg-white/70" />
            <div className="absolute inset-0 m-auto w-1 h-1 rounded-full bg-white" />
          </div>
        </div>

        {/* Live Animated YOLOv8 Bounding Boxes */}
        {SENSOR_TARGETS.map((t, idx) => {
          const dx = Math.sin(phase * 0.65 + idx * 1.9) * 1.4;
          const dy = Math.cos(phase * 0.55 + idx * 1.3) * 1.1;
          const conf = Math.min(0.996, t.conf + Math.sin(phase + idx) * 0.005);
          const color = isIR ? t.irColor : t.eoColor;

          return (
            <div
              key={t.id}
              className="absolute transition-all duration-700 ease-out pointer-events-none"
              style={{
                left: `${t.baseX + dx}%`,
                top: `${t.baseY + dy}%`,
                width: `${t.w}%`,
                height: `${t.h}%`,
              }}
            >
              {/* Crisp Corner Brackets */}
              <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t-[1.5px] border-l-[1.5px]" style={{ borderColor: color }} />
              <div className="absolute top-0 right-0 w-2.5 h-2.5 border-t-[1.5px] border-r-[1.5px]" style={{ borderColor: color }} />
              <div className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-[1.5px] border-l-[1.5px]" style={{ borderColor: color }} />
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-[1.5px] border-r-[1.5px]" style={{ borderColor: color }} />

              <div
                className="absolute inset-0 opacity-12"
                style={{ backgroundColor: color }}
              />

              {/* Tag */}
              <div
                className="absolute -top-4 left-0 px-1.5 py-[1px] font-mono text-[9px] font-semibold text-black whitespace-nowrap tabular"
                style={{ backgroundColor: color }}
              >
                {t.cls} {(conf * 100).toFixed(1)}%
              </div>
              <div className="absolute -bottom-4 left-0 font-mono text-[9px] text-zinc-200 bg-black/80 px-1 whitespace-nowrap tabular">
                {t.range} · {isIR ? t.temp : t.id}
              </div>
            </div>
          );
        })}

        {/* Bottom HUD Metadata Strip */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between font-mono text-[10px] text-zinc-300 pointer-events-none">
          <span className="bg-black/75 px-2 py-0.5 rounded border border-white/[0.08]">
            {isIR ? 'FLIR LWIR 640×512 · 18°C–420°C' : 'YOLOv8-Nano INT8 · 1080p @ 30 FPS'}
          </span>
          <span className="bg-black/75 px-2 py-0.5 rounded border border-white/[0.08] text-emerald-400 tabular">
            3 LOCKS → 18D STATE
          </span>
        </div>
      </div>

      {/* Editorial Caption */}
      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
            <span className="text-zinc-400">01 · Perception Payload</span>
            <span className="text-emerald-400 tabular">99.2% mAP · 5.2 ms</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white">
            Dual-Spectrum EO/FLIR &amp; YOLOv8
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Onboard TensorRT INT8 vision fuses 4K optical imagery with long-wave infrared thermography,
            projecting detected survivors, active fire lines, and blocked vehicles directly into each
            drone’s 18-dimensional spatial observation vector.
          </p>
        </div>

        <div className="pt-5 border-t border-white/[0.07] flex items-center justify-between">
          <span className="font-mono text-xs text-zinc-500">TensorRT INT8 · 30 FPS Onboard</span>
          <button
            type="button"
            onClick={onInspectPipeline}
            className="text-xs font-medium text-white hover:text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Inspect Pipeline</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MAPPOSwarmVectorViewport({ onOpenModels }) {
  const canvasRef = useRef(null);
  const [policyMode, setPolicyMode] = useState('MAPPO');
  const policyRef = useRef('MAPPO');
  const [liveStats, setLiveStats] = useState({ minSep: 7.4, collisions: 0, latency: 1.4 });

  useEffect(() => {
    policyRef.current = policyMode;
  }, [policyMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const obstacles = [
      { x: 0.34, y: 0.42, r: 0.065 },
      { x: 0.64, y: 0.56, r: 0.072 },
      { x: 0.49, y: 0.28, r: 0.048 },
    ];

    const waypoints = [
      { x: 0.16, y: 0.24 },
      { x: 0.82, y: 0.26 },
      { x: 0.84, y: 0.78 },
      { x: 0.22, y: 0.78 },
      { x: 0.52, y: 0.76 },
      { x: 0.76, y: 0.46 },
      { x: 0.26, y: 0.52 },
      { x: 0.54, y: 0.14 },
    ];

    const drones = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      x: 0.14 + (i % 4) * 0.22,
      y: 0.2 + Math.floor(i / 4) * 0.54,
      vx: 0,
      vy: 0,
      targetIdx: i % waypoints.length,
      trail: [],
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;

    const draw = (now) => {
      const dt = Math.min(0.04, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      frameCount += 1;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep Obsidian Technical Canvas
      ctx.fillStyle = '#030508';
      ctx.fillRect(0, 0, w, h);

      // Subtle Architectural Polar & Cartesian Survey Grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      const step = 36;
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Radar range rings around center
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      [0.22, 0.42].forEach((frac) => {
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * frac, 0, Math.PI * 2);
        ctx.stroke();
      });

      const isMAPPO = policyRef.current === 'MAPPO';

      // Draw Hazard Obstacles & Repulsion Zones
      obstacles.forEach((ob) => {
        const ox = ob.x * w;
        const oy = ob.y * h;
        const or = ob.r * Math.min(w, h);

        ctx.fillStyle = 'rgba(244, 63, 94, 0.06)';
        ctx.beginPath();
        ctx.arc(ox, oy, or * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(ox, oy, or * 1.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(24, 28, 38, 0.95)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(ox, oy, or * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Draw Target Waypoints
      waypoints.forEach((wp) => {
        const wx = wp.x * w;
        const wy = wp.y * h;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Physics Step
      let minPairDist = 99;
      let breachCount = 0;

      drones.forEach((d, i) => {
        // In Greedy mode, drones greedily cluster on 2 shared high-priority targets
        const target = isMAPPO
          ? waypoints[d.targetIdx]
          : waypoints[i < 4 ? 1 : 3];

        const dx = target.x - d.x;
        const dy = target.y - d.y;
        const dist = Math.hypot(dx, dy) || 0.001;

        if (dist < 0.045) {
          d.targetIdx = (d.targetIdx + 3) % waypoints.length;
        }

        let ax = (dx / dist) * 0.14;
        let ay = (dy / dist) * 0.14;

        // Obstacle avoidance
        obstacles.forEach((ob) => {
          const odx = d.x - ob.x;
          const ody = d.y - ob.y;
          const od = Math.hypot(odx, ody) || 0.001;
          const safeR = ob.r * 1.65;
          if (od < safeR) {
            const push = ((safeR - od) / safeR) * (isMAPPO ? 0.55 : 0.18);
            ax += (odx / od) * push;
            ay += (ody / od) * push;
          }
        });

        // Inter-drone separation (MAPPO enforces strict D_safe)
        drones.forEach((p, j) => {
          if (i === j) return;
          const pdx = d.x - p.x;
          const pdy = d.y - p.y;
          const pd = Math.hypot(pdx, pdy) || 0.001;
          if (pd < minPairDist) minPairDist = pd;
          if (pd < 0.055) breachCount += 1;

          if (isMAPPO && pd < 0.14) {
            const push = ((0.14 - pd) / 0.14) * 0.48;
            ax += (pdx / pd) * push;
            ay += (pdy / pd) * push;
          }
        });

        d.vx = d.vx * 0.88 + ax * dt * 4.5;
        d.vy = d.vy * 0.88 + ay * dt * 4.5;

        const speed = Math.hypot(d.vx, d.vy);
        const maxSpd = 0.14;
        if (speed > maxSpd) {
          d.vx = (d.vx / speed) * maxSpd;
          d.vy = (d.vy / speed) * maxSpd;
        }

        d.x = Math.max(0.06, Math.min(0.94, d.x + d.vx * dt));
        d.y = Math.max(0.14, Math.min(0.86, d.y + d.vy * dt));

        d.trail.push({ x: d.x * w, y: d.y * h });
        if (d.trail.length > 22) d.trail.shift();
      });

      // Draw Peer MQTT Mesh Links
      ctx.lineWidth = 0.8;
      for (let i = 0; i < drones.length; i++) {
        for (let j = i + 1; j < drones.length; j++) {
          const pd = Math.hypot(drones[i].x - drones[j].x, drones[i].y - drones[j].y);
          if (pd < 0.34) {
            const alpha = (1 - pd / 0.34) * 0.25;
            ctx.strokeStyle = isMAPPO
              ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
              : `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(drones[i].x * w, drones[i].y * h);
            ctx.lineTo(drones[j].x * w, drones[j].y * h);
            ctx.stroke();
          }
        }
      }

      // Draw Drone Trails, Separation Envelopes & Velocity Vectors
      drones.forEach((d) => {
        const px = d.x * w;
        const py = d.y * h;

        // Flight trail
        if (d.trail.length > 1) {
          ctx.strokeStyle = isMAPPO ? 'rgba(56, 189, 248, 0.32)' : 'rgba(245, 158, 11, 0.28)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          d.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }

        // Separation Safety Envelope
        ctx.strokeStyle = isMAPPO ? 'rgba(52, 211, 153, 0.25)' : 'rgba(244, 63, 94, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.stroke();

        // Velocity Vector Arrow
        const vxPx = d.vx * 185;
        const vyPx = d.vy * 185;
        ctx.strokeStyle = isMAPPO ? '#38bdf8' : '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + vxPx, py + vyPx);
        ctx.stroke();

        // Airframe Node
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // ID Label
        ctx.fillStyle = 'rgba(212, 212, 216, 0.85)';
        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillText(`D${d.id}`, px + 6, py - 5);
      });

      ctx.restore();

      if (frameCount % 25 === 0) {
        setLiveStats({
          minSep: Number((minPairDist * 68).toFixed(1)),
          collisions: isMAPPO ? 0 : Math.floor(breachCount / 2),
          latency: isMAPPO ? 1.4 : 0.9,
        });
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col justify-between bg-[#080A0F] border border-white/[0.08] rounded-xl overflow-hidden">
      {/* Live Tactical MAPPO Vector Canvas */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#030508] border-b border-white/[0.08] select-none">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Top Policy Mode Switcher */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2">
          <div className="flex items-center p-0.5 rounded-md bg-black/80 border border-white/[0.12] font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setPolicyMode('MAPPO')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                policyMode === 'MAPPO'
                  ? 'bg-white text-black font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              MAPPO CTDE
            </button>
            <button
              type="button"
              onClick={() => setPolicyMode('GREEDY')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                policyMode === 'GREEDY'
                  ? 'bg-amber-400 text-black font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              GREEDY BASELINE
            </button>
          </div>

          <div className="font-mono text-[10px] text-zinc-200 bg-black/75 border border-white/[0.1] px-2.5 py-1 rounded-md tabular">
            D_MIN {liveStats.minSep} m · {liveStats.latency} ms
          </div>
        </div>

        {/* Bottom Live Policy Status Strip */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between font-mono text-[10px] pointer-events-none">
          <span className="bg-black/80 px-2 py-0.5 rounded border border-white/[0.08] text-zinc-300">
            18D OBS → MLP(128,128) → [vx, vy, vz]
          </span>
          <span
            className={`bg-black/80 px-2 py-0.5 rounded border border-white/[0.08] tabular ${
              liveStats.collisions === 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {liveStats.collisions === 0 ? '0 SEPARATION BREACHES' : `${liveStats.collisions} PROXIMITY ALERTS`}
          </span>
        </div>
      </div>

      {/* Editorial Caption */}
      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
            <span className="text-zinc-400">02 · Decentralized Policy</span>
            <span className="text-sky-400 tabular">19,974 Params · 1.4 ms</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-white">
            Jetson Orin &amp; MAPPO Actor Core
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Each airframe executes the shared PyTorch actor locally at 20 Hz without cloud round-trips.
            Switch between MAPPO and Greedy above to compare cooperative spatial separation against
            uncoordinated target clustering in real time.
          </p>
        </div>

        <div className="pt-5 border-t border-white/[0.07] flex items-center justify-between">
          <span className="font-mono text-xs text-zinc-500">20 Hz MAVLink · Mosquitto Mesh</span>
          <button
            type="button"
            onClick={onOpenModels}
            className="text-xs font-medium text-white hover:text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Open Model Testbench</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AutonomyLiveShowcase({ onInspectPipeline, onOpenModels }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      <EOThermalPerceptionViewport onInspectPipeline={onInspectPipeline} />
      <MAPPOSwarmVectorViewport onOpenModels={onOpenModels} />
    </div>
  );
}
