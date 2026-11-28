import React, { useState } from 'react';
import {
  Cpu, Eye, Target, Battery, AlertTriangle, ShieldCheck,
  Zap, Cloud, CheckCircle2, Users, Compass, ChevronLeft, ChevronRight
} from 'lucide-react';

const STEPS = [
  { id: 1, short: 'Problem', title: 'The Multi-Drone Problem' },
  { id: 2, short: 'Vision', title: 'YOLOv8 Visual Perception' },
  { id: 3, short: 'State S_t', title: '18D State Vector' },
  { id: 4, short: 'MAPPO', title: 'MAPPO Actor-Critic Brain' },
  { id: 5, short: 'Rewards', title: 'Multi-Objective Reward Engine' },
  { id: 6, short: 'Dilemma', title: 'Nearest-Neighbor vs. MAPPO' },
  { id: 7, short: 'Handoff', title: 'Low-Battery Task Reallocation' },
  { id: 8, short: 'Failover', title: 'Fault-Tolerant Failure Recovery' },
  { id: 9, short: 'Planner', title: 'Natural Language Mission Planner' },
  { id: 10, short: 'Cloud/Edge', title: 'Cloud Training vs. Edge Control' },
];

export default function AIWorkflowExplainer() {
  const [activeStep, setActiveStep] = useState(1);
  const [dilemmaAlgorithm, setDilemmaAlgorithm] = useState('MAPPO');
  const [batteryReallocTriggered, setBatteryReallocTriggered] = useState(false);
  const [failureReallocTriggered, setFailureReallocTriggered] = useState(false);

  return (
    <div className="panel p-5 sm:p-6 space-y-6">
      {/* Header & Step Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="space-y-1">
          <div className="text-xs font-mono text-sky-400">
            Interactive Decision Pipeline · Step {activeStep} of 10
          </div>
          <h3 className="text-xl font-semibold text-slate-100">
            How the Multi-Agent AI Works
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveStep((prev) => Math.max(1, prev - 1))}
            disabled={activeStep === 1}
            className="px-3 py-1.5 rounded-lg bg-[#090D15] border border-slate-800 text-xs text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveStep((prev) => Math.min(10, prev + 1))}
            disabled={activeStep === 10}
            className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs disabled:opacity-40 cursor-pointer flex items-center gap-1"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 10-Step Navigation Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
        {STEPS.map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => setActiveStep(step.id)}
            className={`px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer font-mono text-[11px] ${
              activeStep === step.id
                ? 'bg-sky-400 text-slate-950 border-sky-400 font-semibold'
                : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <span className="tabular">{step.id}.</span> {step.short}
          </button>
        ))}
      </div>

      {/* Interactive Stage */}
      <div className="p-5 sm:p-6 rounded-lg bg-[#090D15] border border-slate-800/80 space-y-5">
        {activeStep === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100">
                1. The Multi-Drone Coordination Problem
              </h4>
              <span className="font-mono text-xs text-sky-400">8 Drones · 20 Disaster Targets</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              In a disaster zone combining active wildfires and collapsed infrastructure, 8 autonomous quadcopters must inspect 20 critical sites—locating survivors, mapping fire fronts, and clearing evacuation corridors under tight battery limits.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                ['Fleet Size', '8 Quadcopters', 'Homogeneous edge airframes', 'text-sky-400'],
                ['Objectives', '20 Critical Sites', 'Survivors, fires, roadblocks', 'text-emerald-400'],
                ['Constraints', 'Battery & Obstacles', 'Limited endurance and no-fly plumes', 'text-amber-400'],
                ['Core Challenge', 'Dynamic Allocation', 'Prevent clustering and mid-air crashes', 'text-slate-100'],
              ].map(([k, v, sub, color]) => (
                <div key={k} className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-1">
                  <div className="text-xs text-slate-400">{k}</div>
                  <div className={`text-sm font-semibold font-mono ${color}`}>{v}</div>
                  <div className="text-xs text-slate-500">{sub}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span>2. Model 1: YOLOv8 Vision — &ldquo;What is in front of me?&rdquo;</span>
              </h4>
              <span className="font-mono text-xs text-emerald-400">Perception Only · 5.2 ms</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="relative h-[210px] rounded-lg bg-[#060910] border border-slate-800 p-4 overflow-hidden">
                <div className="absolute top-10 left-8 p-2 border border-emerald-400 bg-emerald-950/60 rounded text-xs font-mono">
                  <div className="text-emerald-300 font-semibold">Survivor · 94%</div>
                  <div className="text-[11px] text-slate-300 tabular">(x=125, y=240)</div>
                </div>
                <div className="absolute top-6 right-8 p-2 border border-amber-400 bg-amber-950/60 rounded text-xs font-mono">
                  <div className="text-amber-300 font-semibold">Wildfire Front · 89%</div>
                  <div className="text-[11px] text-slate-300 tabular">(x=430, y=180)</div>
                </div>
                <div className="absolute bottom-9 left-1/2 -translate-x-1/2 p-2 border border-sky-400 bg-sky-950/60 rounded text-xs font-mono">
                  <div className="text-sky-300 font-semibold">Stranded Vehicle · 91%</div>
                  <div className="text-[11px] text-slate-300 tabular">(x=310, y=410)</div>
                </div>
                <div className="absolute bottom-2 left-3 text-[11px] font-mono text-slate-500">
                  1080p @ 30 FPS · TensorRT INT8
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-3 text-sm text-slate-300 leading-relaxed">
                <p>
                  YOLO does not pilot the drone or compute rotor thrust. Its sole responsibility is real-time perception: projecting optical and thermal detections into geo-referenced 3D targets for the RL state vector.
                </p>
                <div className="code-block text-xs space-y-1">
                  <div>Model 1 (YOLO): <span className="text-emerald-400">&ldquo;What is in front of me?&rdquo;</span></div>
                  <div>Model 2 (MAPPO): <span className="text-sky-400">&ldquo;What velocity should I fly?&rdquo;</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-400" />
                <span>3. The 18-Dimensional Observation Vector (S_t)</span>
              </h4>
              <span className="font-mono text-xs text-sky-400">20 Hz Sensor Fusion</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 font-mono text-xs space-y-2 tabular">
                {[
                  ['Position (x, y, z)', '[80.4, 120.2, 18.5] m', 'text-slate-100'],
                  ['Velocity (vx, vy, vz)', '[5.1, 2.3, 0.2] m/s', 'text-sky-300'],
                  ['Battery Reserve', '67.4%', 'text-amber-400'],
                  ['Nearest Target', '120.5 m', 'text-emerald-400'],
                  ['Obstacle Clearance', '14.2 m (Safe > 3m)', 'text-slate-200'],
                  ['Mesh Peer Count', '2 active neighbors', 'text-slate-200'],
                  ['Remaining Targets', '13 / 20 unvisited', 'text-slate-100'],
                ].map(([label, val, color]) => (
                  <div key={label} className="flex justify-between py-1 border-b border-slate-800/50 last:border-none">
                    <span className="text-slate-400">{label}</span>
                    <span className={color}>{val}</span>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">Mathematical Formulation</div>
                  <div className="code-block text-sky-300">
                    S_t = [p_i, v_i, battery_i, d_target, d_obstacle, peer_deltas, priority, detections]
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Compressing camera detections and telemetry into a compact 18D vector enables 1.4 ms Actor inference on embedded edge silicon.
                  </p>
                </div>
                <div className="text-xs font-mono text-emerald-400">
                  Cycle time: 50 ms (20 Hz continuous flight loop)
                </div>
              </div>
            </div>
          </div>
        )}

        {activeStep === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100">
                4. Model 2: MAPPO Actor-Critic Architecture
              </h4>
              <span className="font-mono text-xs text-sky-400">CTDE Parameter Sharing</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                  <Target className="w-4 h-4" />
                  <span>Local Actor Policy (π_θ)</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Runs onboard each drone, converting its local 18D observation into continuous 3D velocity commands.
                </p>
                <div className="code-block text-xs space-y-1 tabular">
                  <div>vx: <span className="text-sky-300">+2.4 m/s</span> · vy: <span className="text-sky-300">-0.8 m/s</span> · vz: <span className="text-sky-300">+0.5 m/s</span></div>
                  <div>Mode: <span className="text-emerald-400">INSPECT_TARGET</span></div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Centralized Critic (V_φ)</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Used strictly during offline GPU training on the 144D concatenated swarm state to stabilize gradient updates via GAE.
                </p>
                <div className="code-block text-xs text-emerald-300 space-y-1 tabular">
                  <div>V_φ(S_global) = +48.2 pts</div>
                  <div>Advantage A_t = R_t - V_φ(S) = +12.4 pts</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeStep === 5 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>5. Multi-Objective Reward Engine</span>
              </h4>
              <span className="font-mono text-xs text-amber-400">Dense Safety Shaping</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-emerald-500/25 space-y-2.5">
                <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Positive Rewards</span>
                </div>
                {[
                  ['Survivor identified & logged', '+50'],
                  ['Sector sweep completed', '+100'],
                  ['Unmapped cell explored', '+20'],
                  ['Safe peer separation (> 3 m)', '+10'],
                ].map(([desc, pts]) => (
                  <div key={desc} className="flex justify-between text-xs py-1.5 border-b border-slate-800/60 last:border-none">
                    <span className="text-slate-300">{desc}</span>
                    <span className="font-mono text-emerald-400 font-semibold tabular">{pts}</span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-lg bg-[#0E131D] border border-rose-500/25 space-y-2.5">
                <div className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Safety Penalties</span>
                </div>
                {[
                  ['Peer or obstacle collision', '-100'],
                  ['Mid-flight battery exhaustion', '-30'],
                  ['Restricted smoke plume breach', '-20'],
                  ['Excessive throttle jitter', '-5'],
                ].map(([desc, pts]) => (
                  <div key={desc} className="flex justify-between text-xs py-1.5 border-b border-slate-800/60 last:border-none">
                    <span className="text-slate-300">{desc}</span>
                    <span className="font-mono text-rose-400 font-semibold tabular">{pts}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeStep === 6 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-400" />
                <span>6. Nearest-Neighbor vs. MAPPO Cooperation</span>
              </h4>
              <div className="flex p-0.5 rounded-lg bg-[#070A10] border border-slate-800 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setDilemmaAlgorithm('NEAREST')}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    dilemmaAlgorithm === 'NEAREST' ? 'bg-rose-500 text-white font-semibold' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Nearest-Neighbor
                </button>
                <button
                  type="button"
                  onClick={() => setDilemmaAlgorithm('MAPPO')}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    dilemmaAlgorithm === 'MAPPO' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  MAPPO Cooperative
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Scenario: A wildfire hotspot appears. <span className="font-mono text-sky-300">Drone 1</span> is 50 m away with <strong>15% battery</strong>, while <span className="font-mono text-sky-300">Drone 2</span> is 95 m away with <strong>90% battery</strong>.
            </p>

            {dilemmaAlgorithm === 'NEAREST' ? (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/35 space-y-1.5 text-sm text-slate-200">
                <div className="font-semibold text-rose-400">Nearest-Neighbor Heuristic Failure</div>
                <p className="text-xs sm:text-sm text-slate-300">
                  Fixed distance rules dispatch Drone 1 (50 m &lt; 95 m). Drone 1 depletes its pack mid-approach and forces an emergency landing, leaving the fire unmapped.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/35 space-y-1.5 text-sm text-slate-200">
                <div className="font-semibold text-emerald-400">MAPPO Cooperative Allocation</div>
                <p className="text-xs sm:text-sm text-slate-300">
                  MAPPO factors joint battery and distance state—routing Drone 1 safely back to the charging pad while dispatching Drone 2 (90% battery) to complete the hotspot sweep with zero casualties.
                </p>
              </div>
            )}
          </div>
        )}

        {activeStep === 7 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Battery className="w-4 h-4 text-amber-400" />
                <span>7. Low-Battery Dynamic Task Handoff</span>
              </h4>
              <button
                type="button"
                onClick={() => setBatteryReallocTriggered((v) => !v)}
                className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer transition-colors"
              >
                {batteryReallocTriggered ? 'Reset Assignments' : 'Simulate D2 at 15% Battery'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-2">
                <div className="text-slate-400 pb-2 border-b border-slate-800/80">Initial Sector Assignment</div>
                <div className="text-slate-300">D1 → Zone A (Perimeter Patrol)</div>
                <div className={batteryReallocTriggered ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                  D2 → Zone B (Survivor Sweep) {batteryReallocTriggered ? '· 15% RTH' : ''}
                </div>
                <div className="text-slate-300">D3 → Zone C (Wildfire Front)</div>
                <div className="text-slate-300">D4 → Zone D (Reserve Relay)</div>
              </div>

              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-2">
                <div className="text-slate-400 pb-2 border-b border-slate-800/80">Autonomous Handoff Response</div>
                {batteryReallocTriggered ? (
                  <div className="space-y-2">
                    <div className="text-amber-400">D2 aborts Zone B → Return-to-Home pad</div>
                    <div className="text-sky-400">D4 promoted → Assumes Zone B waypoints</div>
                    <div className="text-emerald-400">MQTT handoff completed in 8.4 ms</div>
                  </div>
                ) : (
                  <div className="text-slate-500 font-sans py-3">
                    Trigger the low-battery event above to inspect zero-downtime task reallocation.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeStep === 8 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span>8. Fault-Tolerant Failure Recovery</span>
              </h4>
              <button
                type="button"
                onClick={() => setFailureReallocTriggered((v) => !v)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer transition-colors"
              >
                {failureReallocTriggered ? 'Restore Drone 3' : 'Inject Motor Fault on D3'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-xs">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => {
                const failed = id === 3 && failureReallocTriggered;
                return (
                  <div
                    key={id}
                    className={`px-3 py-1.5 rounded-lg border tabular ${
                      failed
                        ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 font-semibold'
                        : 'bg-[#0E131D] border-slate-800 text-emerald-400'
                    }`}
                  >
                    D{id} · {failed ? 'Offline' : 'OK'}
                  </div>
                );
              })}
            </div>

            {failureReallocTriggered ? (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/35 space-y-1.5 text-xs sm:text-sm text-slate-200">
                <div className="font-semibold text-rose-300">Autonomous Failover Active</div>
                <p className="text-slate-300">
                  1. Missing MQTT heartbeat detected from D3 (&gt; 250 ms timeout). 2. D3&apos;s unvisited Zone C waypoints enter the orphan queue. 3. Nearest high-battery peers (D4 + D5) split the corridor with 0% task loss.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Inject a motor failure on Drone 3 to observe heartbeat timeout detection and peer corridor redistribution.
              </p>
            )}
          </div>
        )}

        {activeStep === 9 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <span>9. High-Level Mission Planner</span>
              </h4>
              <span className="font-mono text-xs text-sky-400">Natural Language → Constraints</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-2.5">
                <div className="text-xs font-mono text-slate-400">Operator Directive</div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  &ldquo;Search Sector A for survivors first and prioritize active fire containment. Keep 25% battery reserve and strictly avoid restricted toxic plumes.&rdquo;
                </p>
              </div>
              <pre className="code-block text-sky-300/90 text-xs">
{`{
  "mission": "search_and_rescue",
  "priority_target": "PERSON",
  "priority_weights": { "PERSON": 2.5, "FIRE": 2.2 },
  "min_battery_reserve_pct": 25.0,
  "avoid_restricted_zones": true,
  "swarm_mode": "COOPERATIVE_MAPPO"
}`}
              </pre>
            </div>
          </div>
        )}

        {activeStep === 10 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h4 className="text-base sm:text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Cloud className="w-4 h-4 text-indigo-400" />
                <span>10. Cloud Training vs. Edge Execution</span>
              </h4>
              <span className="font-mono text-xs text-sky-400">AWS EC2 GPU + Jetson Orin</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-2.5">
                <div className="text-sm font-semibold text-indigo-400">Cloud (AWS EC2 / SageMaker)</div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>· 1,000,000-step MAPPO training on NVIDIA A10G GPUs</li>
                  <li>· Parallelized multi-agent simulation rollouts</li>
                  <li>· Versioned S3 checkpoints &amp; ONNX INT8 export</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-[#0E131D] border border-slate-800/80 space-y-2.5">
                <div className="text-sm font-semibold text-sky-400">Edge (NVIDIA Jetson Orin Nano)</div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>· On-board YOLOv8 perception (5.2 ms INT8)</li>
                  <li>· Decentralized 20 Hz MAPPO Actor inference (1.4 ms)</li>
                  <li>· Direct PX4 MAVLink velocity actuation with zero cloud lag</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
