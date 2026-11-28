import React, { useState, useEffect } from 'react';
import { Eye } from 'lucide-react';

export default function VisionHUD({ selectedDroneId = 1 }) {
  const [visionMode, setVisionMode] = useState('RGB');
  const [detections, setDetections] = useState([
    {
      id: 'det-1',
      label: 'Survivor',
      conf: 0.982,
      bbox: { top: '34%', left: '20%', width: '18%', height: '26%' },
      color: '#10b981',
      thermalColor: '#facc15',
      coords: '37.7749, -122.4194',
      elevation: '4.2 m',
    },
    {
      id: 'det-2',
      label: 'Wildfire Hotspot',
      conf: 0.965,
      bbox: { top: '18%', left: '52%', width: '24%', height: '28%' },
      color: '#f97316',
      thermalColor: '#fef08a',
      coords: '37.7758, -122.4182',
      elevation: '18.6 m',
    },
    {
      id: 'det-3',
      label: 'Stranded Vehicle',
      conf: 0.948,
      bbox: { top: '56%', left: '70%', width: '22%', height: '22%' },
      color: '#38bdf8',
      thermalColor: '#fb923c',
      coords: '37.7735, -122.4168',
      elevation: '2.1 m',
    },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      const t = Date.now();
      const droneOffset = (selectedDroneId - 1) * 1.4;
      setDetections([
        {
          id: 'det-1',
          label: 'Survivor',
          conf: Number((0.955 + Math.random() * 0.035).toFixed(3)),
          bbox: {
            top: `${32 + Math.sin(t / 1500 + droneOffset) * 3}%`,
            left: `${20 + Math.cos(t / 1500 + droneOffset) * 3}%`,
            width: '18%',
            height: '26%',
          },
          color: '#10b981',
          thermalColor: '#facc15',
          coords: `37.774${selectedDroneId}, -122.4194`,
          elevation: '4.2 m',
        },
        {
          id: 'det-2',
          label: 'Wildfire Hotspot',
          conf: Number((0.935 + Math.random() * 0.045).toFixed(3)),
          bbox: {
            top: `${18 + Math.cos(t / 1900 + droneOffset) * 3}%`,
            left: `${52 + Math.sin(t / 1900 + droneOffset) * 2}%`,
            width: '24%',
            height: '28%',
          },
          color: '#f97316',
          thermalColor: '#fef08a',
          coords: `37.775${selectedDroneId}, -122.4182`,
          elevation: '18.6 m',
        },
        {
          id: 'det-3',
          label: 'Stranded Vehicle',
          conf: Number((0.915 + Math.random() * 0.055).toFixed(3)),
          bbox: {
            top: `${56 + Math.sin(t / 1700 + droneOffset) * 2}%`,
            left: `${70 + Math.cos(t / 1700 + droneOffset) * 2}%`,
            width: '22%',
            height: '22%',
          },
          color: '#38bdf8',
          thermalColor: '#fb923c',
          coords: `37.773${selectedDroneId}, -122.4168`,
          elevation: '2.1 m',
        },
      ]);
    }, 1200);

    return () => clearInterval(interval);
  }, [selectedDroneId]);

  const isThermal = visionMode === 'THERMAL';

  return (
    <div className="panel p-5 flex flex-col justify-between gap-4 h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-zinc-200" />
          <h3 className="text-sm font-medium text-white">
            Drone {selectedDroneId} Optical Feed
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex p-0.5 rounded-md bg-[#030508] border border-white/[0.1] text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setVisionMode('RGB')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                !isThermal ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              RGB EO
            </button>
            <button
              type="button"
              onClick={() => setVisionMode('THERMAL')}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                isThermal ? 'bg-amber-400 text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              FLIR IR
            </button>
          </div>
          <span className="hidden sm:inline text-xs font-mono text-emerald-400 tabular">
            5.2 ms INT8
          </span>
        </div>
      </div>

      {/* Realistic EO / FLIR Sensor Viewport */}
      <div className="relative w-full h-[250px] rounded-lg border border-white/[0.08] overflow-hidden bg-[#030508]">
        <img
          src="/images/aeromind_disaster_recon_1795727112850.jpg"
          alt="Onboard drone aerial disaster reconnaissance optical feed"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition-all duration-500"
          style={{
            filter: isThermal
              ? 'grayscale(100%) contrast(155%) brightness(82%) sepia(100%) hue-rotate(195deg) saturate(290%)'
              : 'contrast(106%) brightness(86%)',
          }}
        />
        {isThermal && (
          <div
            className="absolute inset-0 pointer-events-none mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 30% 22% at 62% 30%, rgba(254, 240, 138, 0.8), rgba(249, 115, 22, 0.45) 48%, transparent 80%)',
            }}
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 50%, transparent 45%, rgba(2, 3, 5, 0.72) 100%)',
          }}
        />

        {/* Center Reticle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-45">
          <div className={`w-12 h-12 rounded-full border ${isThermal ? 'border-amber-300' : 'border-sky-400'} flex items-center justify-center`}>
            <div className={`w-1.5 h-1.5 rounded-full ${isThermal ? 'bg-amber-300' : 'bg-sky-400'}`} />
          </div>
          <div className={`absolute w-24 h-px ${isThermal ? 'bg-amber-300/70' : 'bg-sky-400/70'}`} />
          <div className={`absolute h-24 w-px ${isThermal ? 'bg-amber-300/70' : 'bg-sky-400/70'}`} />
        </div>

        {/* Pitch Scale */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 text-[9px] font-mono text-slate-400/80 pointer-events-none">
          <span>+20°</span>
          <span>+10°</span>
          <span className={isThermal ? 'text-amber-300 font-semibold' : 'text-sky-400 font-semibold'}>0°</span>
          <span>-10°</span>
          <span>-20°</span>
        </div>

        {/* Bounding Boxes */}
        {detections.map((det) => {
          const boxColor = isThermal ? det.thermalColor : det.color;
          return (
            <div
              key={det.id}
              className="absolute border transition-all duration-300 pointer-events-none"
              style={{
                top: det.bbox.top,
                left: det.bbox.left,
                width: det.bbox.width,
                height: det.bbox.height,
                borderColor: boxColor,
                backgroundColor: isThermal ? `${boxColor}1A` : 'transparent',
              }}
            >
              <div
                className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-950 flex items-center gap-1 whitespace-nowrap rounded-t-sm tabular"
                style={{ backgroundColor: boxColor }}
              >
                <span>{det.label}</span>
                <span>{(det.conf * 100).toFixed(1)}%</span>
              </div>
              <div className="absolute -bottom-4 left-0 text-[9px] font-mono text-slate-200 whitespace-nowrap bg-slate-950/85 px-1 rounded-b-sm tabular">
                {det.coords} · {det.elevation}
              </div>
            </div>
          );
        })}

        {/* Corner Metadata */}
        <div className="absolute top-2.5 left-3 text-[10px] font-mono text-slate-200 bg-slate-950/75 px-1.5 py-0.5 rounded">
          {isThermal ? 'FLIR LWIR 640×512' : 'EO 1080p · YOLOv8-Nano'}
        </div>
        <div className="absolute top-2.5 right-3 text-[10px] font-mono text-slate-300 bg-slate-950/75 px-1.5 py-0.5 rounded tabular">
          FOV 68° · Gimbal -45°
        </div>
        <div className="absolute bottom-2.5 left-3 text-[10px] font-mono text-slate-400">
          3 detections routed to 18D MAPPO observation
        </div>
      </div>

      {/* Footer Strip */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[#05070B] border border-white/[0.07] space-y-0.5">
          <div className="text-[11px] text-zinc-500">Perception Pipeline</div>
          <div className="font-medium text-white">YOLOv8 TensorRT</div>
          <div className="font-mono text-[11px] text-emerald-400">30 FPS · 99.2% mAP</div>
        </div>
        <div className="p-3 rounded-lg bg-[#05070B] border border-white/[0.07] space-y-0.5">
          <div className="text-[11px] text-zinc-500">State Injection</div>
          <div className="font-medium text-white">MAPPO Allocator</div>
          <div className="font-mono text-[11px] text-sky-400">20 Hz Local Loop</div>
        </div>
      </div>
    </div>
  );
}
