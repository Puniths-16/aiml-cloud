import React, { useState, useEffect } from 'react';
import {
  Radio, Zap, Cpu, Cloud, Layers,
  Eye, Play, BarChart3, ArrowUpRight, ArrowRight
} from 'lucide-react';
import AnimatedDroneHero from './components/AnimatedDroneHero';
import AutonomyLiveShowcase from './components/AutonomyLiveShowcase';
import DroneSimulator3D from './components/DroneSimulator3D';
import VisionHUD from './components/VisionHUD';
import LLMDirectivePanel from './components/LLMDirectivePanel';
import BenchmarkView from './components/BenchmarkView';
import SystemArchitectureMatrix from './components/SystemArchitectureMatrix';
import AIWorkflowExplainer from './components/AIWorkflowExplainer';
import TrainedModelsStudio from './components/TrainedModelsStudio';
import { checkBackendHealth } from './services/api';

const NAV_TABS = [
  { id: 'OVERVIEW',     label: 'Overview' },
  { id: 'MISSION_TWIN', label: 'Mission Twin' },
  { id: 'AI_MODELS',    label: 'Models' },
  { id: 'ARCHITECTURE', label: 'Architecture' },
  { id: 'BENCHMARKS',   label: 'Benchmarks' },
];

const ARCH_SUBTABS = [
  { id: 'MATRIX',   label: 'System Matrix' },
  { id: 'WORKFLOW', label: 'AI Workflow' },
  { id: 'MAPPO',    label: 'MAPPO Policy' },
  { id: 'CLOUD',    label: 'Cloud & Edge' },
];

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="space-y-3 max-w-2xl">
      {eyebrow && (
        <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-400">
          {eyebrow}
        </div>
      )}
      <h2 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-medium tracking-[-0.03em] text-white leading-[1.08]">
        {title}
      </h2>
      {description && (
        <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed max-w-xl">
          {description}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [archSubTab, setArchSubTab] = useState('MATRIX');
  const [selectedDroneId, setSelectedDroneId] = useState(1);
  const [activeAlgorithm, setActiveAlgorithm] = useState('MAPPO');
  const [backendStatus, setBackendStatus] = useState({ status: 'CONNECTING', torch_version: '2.14.1' });
  const [rewardWeights, setRewardWeights] = useState({
    target: 2.5,
    collision: -5.0,
    battery: -1.2,
    formation: 0.8,
  });

  useEffect(() => {
    let isMounted = true;
    async function poll() {
      const res = await checkBackendHealth();
      if (isMounted) setBackendStatus(res);
    }
    poll();
    const interval = setInterval(poll, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const navigateToArchitecture = (subTab) => {
    setArchSubTab(subTab);
    setActiveTab('ARCHITECTURE');
  };

  // Live computed policy profile from reward weights
  const safetyScore = Math.min(99, Math.round(52 + Math.abs(rewardWeights.collision) * 4.7));
  const discoveryScore = Math.min(99, Math.round(48 + rewardWeights.target * 10.2));
  const enduranceScore = Math.min(99, Math.round(46 + Math.abs(rewardWeights.battery) * 10.5));

  return (
    <div className="min-h-screen bg-[#020305] text-zinc-100 flex flex-col">
      {/* Floating Architectural 3-Zone Header */}
      <header className="sticky top-0 z-50 w-full bg-[#020305]/78 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Minimal Monochrome Aerospace Brand Mark */}
          <button
            type="button"
            onClick={() => setActiveTab('OVERVIEW')}
            className="flex items-center gap-3 flex-shrink-0 cursor-pointer group"
            aria-label="AeroMind-DL Overview"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 text-white transition-transform duration-300 group-hover:scale-105"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path d="M12 3L20 19L12 15.2L4 19L12 3Z" />
            </svg>
            <span
              className="font-semibold text-sm tracking-[0.14em] uppercase text-white whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              AeroMind
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation */}
          <nav
            className="flex items-center gap-7 sm:gap-9 overflow-x-auto no-scrollbar h-full"
            role="tablist"
            aria-label="Primary navigation"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-full flex items-center text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors cursor-pointer ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-white" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Crisp Platinum CTA */}
          <div className="flex items-center flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('MISSION_TWIN')}
              className="px-4 py-2 rounded-md bg-white hover:bg-zinc-200 text-black font-medium text-xs tracking-[-0.01em] transition-colors cursor-pointer whitespace-nowrap hidden sm:inline-flex items-center gap-1.5"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Launch Simulator</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== OVERVIEW (Full-Bleed Flagship Experience) ==================== */}
      {activeTab === 'OVERVIEW' && (
        <main className="w-full flex-1">
          {/* Section 1: Edge-to-Edge Full-Bleed Cinematic Hero */}
          <section className="relative w-full min-h-[82vh] lg:min-h-[86vh] flex flex-col justify-between overflow-hidden bg-[#020305]">
            {/* Full-Bleed Twilight Alpine Drone Backdrop (framed so hovering drone & searchlight stay visible at all widths) */}
            <img
              src="/images/aeromind_hero_backdrop_1795727109191.jpg"
              alt="AeroMind-X8 autonomous quadcopter hovering over alpine ridges with optical searchlight"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[80%_32%] lg:object-[76%_35%] brightness-[1.15] contrast-[1.05]"
            />

            {/* Focused Left-Text Contrast Scrim Only — Keeps Drone & Searchlight Clear on Right */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(2,3,5,0.92) 0%, rgba(2,3,5,0.72) 34%, rgba(2,3,5,0.22) 60%, rgba(2,3,5,0.02) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#020305] via-[#020305]/65 to-transparent pointer-events-none" />

            {/* Editorial Headline Block */}
            <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pt-24 sm:pt-32 pb-16 my-auto">
              <div className="max-w-2xl space-y-7">
                <div className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-300">
                  AeroMind-X8 · Multi-Agent Swarm Architecture
                </div>

                <h1 className="text-5xl sm:text-6xl lg:text-[4.75rem] font-medium tracking-[-0.04em] leading-[1.01] text-platinum">
                  Autonomous Flight.
                  <span className="block text-zinc-400 font-normal mt-2">
                    Zero-Collision Precision.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl font-normal">
                  Eight decentralized quadcopters coordinated through Centralized Training,
                  Decentralized Execution (MAPPO). Compact 18-dimensional observations drive continuous
                  3D flight control at 20 Hz across contested disaster terrain.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('MISSION_TWIN')}
                    className="px-6 py-3.5 rounded-md bg-white hover:bg-zinc-200 text-black font-medium text-sm tracking-[-0.01em] transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch 3D Mission Twin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('AI_MODELS')}
                    className="px-6 py-3.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] text-white border border-white/[0.16] font-medium text-sm tracking-[-0.01em] transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Inspect Neural Policy</span>
                    <ArrowRight className="w-4 h-4 text-zinc-300" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom-Anchored Architectural Metric Strip (Open Hairline Grid, No Box Card) */}
            <div className="relative z-10 w-full border-t border-white/[0.08] bg-[#020305]/75 backdrop-blur-md">
              <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
                {[
                  { value: '0.00%', label: 'Collision Rate', sub: '50-episode Monte Carlo verified', color: 'text-emerald-400' },
                  { value: '6.8 ms', label: 'Edge Inference', sub: 'Jetson Orin TensorRT INT8', color: 'text-white' },
                  { value: '99.2%', label: 'Vision mAP', sub: 'YOLOv8 EO + FLIR fusion', color: 'text-white' },
                  { value: '94.8%', label: 'Mission Completion', sub: '+22.4% over baseline', color: 'text-white' },
                ].map((metric) => (
                  <div key={metric.label} className="py-6 lg:px-8 first:lg:pl-0 last:lg:pr-0 space-y-1">
                    <div className={`font-mono text-2xl sm:text-3xl font-medium tracking-tight tabular ${metric.color}`}>
                      {metric.value}
                    </div>
                    <div className="text-xs font-medium text-zinc-200">{metric.label}</div>
                    <div className="text-[11px] text-zinc-500">{metric.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Section 2: Interactive 3D Airframe & Swarm Studio */}
          <section className="w-full border-t border-white/[0.06] py-20 sm:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <SectionHeading
                  eyebrow="01 · Interactive 3D Rig"
                  title="AeroMind-X8 Airframe & Swarm Studio"
                  description="Orbit the carbon-fiber airframe under calibrated studio lighting with preset camera angles, live throttle, and exploded assembly—or inspect the 8-drone alpine swarm formation."
                />
                <button
                  type="button"
                  onClick={() => setActiveTab('MISSION_TWIN')}
                  className="text-xs font-medium text-white hover:text-zinc-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap pb-1 border-b border-white/25 hover:border-white/60 transition-colors self-start lg:self-auto"
                >
                  <span>Open Full Mission Simulator</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <AnimatedDroneHero onExploreCaseStudy={() => setActiveTab('MISSION_TWIN')} />
            </div>
          </section>

          {/* Section 3: Live EO/FLIR Perception & MAPPO Decentralized Vector Showcase */}
          <section className="w-full border-t border-white/[0.06] bg-[#04060A] py-20 sm:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
              <SectionHeading
                eyebrow="02 · Onboard Intelligence"
                title="Built for Sub-10ms Decentralized Autonomy"
                description="Every airframe pairs dual-spectrum EO/FLIR perception with an onboard quantized MAPPO policy—interact directly with the live sensor feed and multi-agent vector field below."
              />

              <AutonomyLiveShowcase
                onInspectPipeline={() => navigateToArchitecture('WORKFLOW')}
                onOpenModels={() => setActiveTab('AI_MODELS')}
              />
            </div>
          </section>

          {/* Section 4: Multi-Objective Reward Shaping (Architectural Split Layout) */}
          <section className="w-full border-t border-white/[0.06] py-20 sm:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left Column: Equation & Live Policy Equilibrium */}
              <div className="lg:col-span-5 space-y-8">
                <SectionHeading
                  eyebrow="03 · Policy Optimization"
                  title="Multi-Objective Reward Shaping"
                  description="Calibrate the scalar reward coefficients governing survivor discovery, collision avoidance margins, battery endurance, and swarm cohesion."
                />

                <div className="p-4 rounded-lg bg-[#080A0F] border border-white/[0.08] font-mono text-xs text-zinc-300 leading-relaxed tabular">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 mb-1.5">
                    Active Objective Function
                  </div>
                  R(s, a) = {rewardWeights.target.toFixed(1)}·R_target {rewardWeights.collision.toFixed(1)}·R_col{' '}
                  {rewardWeights.battery.toFixed(1)}·R_bat + {rewardWeights.formation.toFixed(1)}·R_form
                </div>

                <div className="space-y-4 pt-2">
                  {[
                    { label: 'Separation Safety Margin', val: safetyScore, bar: 'bg-emerald-400' },
                    { label: 'Target Discovery Tempo', val: discoveryScore, bar: 'bg-white' },
                    { label: 'Battery Endurance Priority', val: enduranceScore, bar: 'bg-sky-400' },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400">{item.label}</span>
                        <span className="font-mono text-zinc-200 tabular">{item.val}%</span>
                      </div>
                      <div className="w-full h-[3px] bg-white/[0.08] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${item.bar}`}
                          style={{ width: `${item.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Precision Hairline Sliders */}
              <div className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {[
                  {
                    key: 'target',
                    code: 'w1',
                    label: 'Target Discovery Reward',
                    desc: 'Incentivizes rapid survivor identification and active fire-front localization.',
                    color: 'text-emerald-400',
                    min: 1.0,
                    max: 5.0,
                    step: 0.1,
                  },
                  {
                    key: 'collision',
                    code: 'w2',
                    label: 'Collision Separation Penalty',
                    desc: 'Enforces minimum inter-drone and terrain clearance envelopes (D_min > D_safe).',
                    color: 'text-rose-400',
                    min: -10.0,
                    max: -1.0,
                    step: 0.5,
                  },
                  {
                    key: 'battery',
                    code: 'w3',
                    label: 'Battery Depletion Penalty',
                    desc: 'Penalizes aggressive throttle bursts and triggers early return-to-helipad thresholds.',
                    color: 'text-amber-400',
                    min: -5.0,
                    max: -0.2,
                    step: 0.1,
                  },
                  {
                    key: 'formation',
                    code: 'w4',
                    label: 'Formation Cohesion Bonus',
                    desc: 'Maintains peer-to-peer Mosquitto RF mesh connectivity across mountain ridges.',
                    color: 'text-sky-400',
                    min: 0.0,
                    max: 3.0,
                    step: 0.1,
                  },
                ].map((w) => (
                  <label key={w.key} className="py-6 block space-y-4 cursor-pointer">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[11px] text-zinc-500 uppercase">{w.code}</span>
                          <span className="text-sm font-medium text-white">{w.label}</span>
                        </div>
                        <p className="text-xs text-zinc-500">{w.desc}</p>
                      </div>
                      <span className={`font-mono text-lg font-medium tabular ${w.color}`}>
                        {rewardWeights[w.key] > 0
                          ? `+${rewardWeights[w.key].toFixed(1)}`
                          : rewardWeights[w.key].toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={w.min}
                      max={w.max}
                      step={w.step}
                      value={rewardWeights[w.key]}
                      onChange={(e) =>
                        setRewardWeights({ ...rewardWeights, [w.key]: parseFloat(e.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Section 5: Architectural Specification Index (Clean Horizontal Hairlines, Zero Box Clutter) */}
          <section className="w-full border-t border-white/[0.06] bg-[#04060A] py-20 sm:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <SectionHeading
                  eyebrow="04 · End-to-End Stack"
                  title="Cloud Training to Edge Flight Control"
                  description="Four synchronized layers linking distributed AWS GPU optimization to 20 Hz onboard PX4 actuation."
                />
                <button
                  type="button"
                  onClick={() => navigateToArchitecture('MATRIX')}
                  className="text-xs font-medium text-white hover:text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-colors pb-1 border-b border-white/25 hover:border-white/60 self-start sm:self-auto"
                >
                  <span>Full 10-Module Matrix</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="border-y border-white/[0.08] divide-y divide-white/[0.07]">
                {[
                  {
                    step: '01',
                    icon: Eye,
                    accent: 'text-emerald-400',
                    title: 'YOLOv8 Edge Perception',
                    spec: '30 FPS · 5.2 ms INT8',
                    desc: 'Onboard visual & thermal hazard detection over 1080p stabilized gimbal streams.',
                    action: () => navigateToArchitecture('WORKFLOW'),
                  },
                  {
                    step: '02',
                    icon: Cpu,
                    accent: 'text-sky-400',
                    title: 'MAPPO Decentralized Actor',
                    spec: '19,974 Params · 18D → 3D',
                    desc: 'Shared PyTorch policy translating local kinematics into continuous velocity commands.',
                    action: () => setActiveTab('AI_MODELS'),
                  },
                  {
                    step: '03',
                    icon: Cloud,
                    accent: 'text-zinc-200',
                    title: 'AWS SageMaker Centralized Critic',
                    spec: '70,657 Params · 144D State',
                    desc: 'Cloud GPU GAE advantage estimation with automated ONNX INT8 edge export.',
                    action: () => navigateToArchitecture('CLOUD'),
                  },
                  {
                    step: '04',
                    icon: Radio,
                    accent: 'text-amber-400',
                    title: 'Mosquitto MQTT & Mission Compiler',
                    spec: 'Port 1883 · 18 ms NLP Parse',
                    desc: 'Sub-10ms peer telemetry, automatic failover handoff, and directive translation.',
                    action: () => setActiveTab('MISSION_TWIN'),
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <button
                      key={row.step}
                      type="button"
                      onClick={row.action}
                      className="w-full py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center group"
                    >
                      <div className="md:col-span-4 flex items-center gap-4">
                        <span className="font-mono text-xs text-zinc-600">{row.step}</span>
                        <Icon className={`w-4 h-4 ${row.accent} flex-shrink-0`} />
                        <span className="text-base font-medium text-zinc-100 group-hover:text-white transition-colors">
                          {row.title}
                        </span>
                      </div>
                      <div className="md:col-span-5 text-sm text-zinc-400">
                        {row.desc}
                      </div>
                      <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4">
                        <span className="font-mono text-xs text-zinc-300 tabular">{row.spec}</span>
                        <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section 6: Empirical Benchmarks */}
          <section className="w-full border-t border-white/[0.06] py-20 sm:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-8">
              <BenchmarkView />
            </div>
          </section>
        </main>
      )}

      {/* ==================== NON-OVERVIEW SUB-PAGES ==================== */}
      {activeTab !== 'OVERVIEW' && (
        <main className="w-full max-w-7xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-24 flex-1">
          {/* MISSION TWIN */}
          {activeTab === 'MISSION_TWIN' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
                <SectionHeading
                  eyebrow="Live 3D Digital Twin"
                  title="Swarm Mission Simulator"
                  description="Click anywhere across the alpine valley to relocate the emergency distress beacon, switch coordination algorithms, or inject mid-flight motor failures."
                />
                <div className="font-mono text-xs text-zinc-400 tabular">
                  Policy: <span className="text-white font-medium">{activeAlgorithm}</span> · Tracking Drone {selectedDroneId}
                </div>
              </div>

              <DroneSimulator3D
                activeAlgorithm={activeAlgorithm}
                onAlgorithmChange={setActiveAlgorithm}
                selectedDroneId={selectedDroneId}
                onSelectDrone={setSelectedDroneId}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <VisionHUD selectedDroneId={selectedDroneId} />
                <LLMDirectivePanel />
              </div>
            </div>
          )}

          {/* MODELS */}
          {activeTab === 'AI_MODELS' && (
            <TrainedModelsStudio backendStatus={backendStatus} />
          )}

          {/* ARCHITECTURE */}
          {activeTab === 'ARCHITECTURE' && (
            <div className="space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-white/[0.08]">
                <SectionHeading
                  eyebrow="Technical Specification"
                  title="System Architecture & Algorithms"
                  description="Inspect all 10 framework subsystems, step through the decision pipeline, review MAPPO hyperparameters, and deploy via Docker or Kubernetes."
                />

                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080A0F] border border-white/[0.09] self-start lg:self-auto overflow-x-auto">
                  {ARCH_SUBTABS.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setArchSubTab(sub.id)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        archSubTab === sub.id
                          ? 'bg-white text-black font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>

              {archSubTab === 'MATRIX' && (
                <div className="space-y-8">
                  <SystemArchitectureMatrix />

                  <div className="panel overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between">
                      <span className="text-sm font-medium text-white">
                        Component Specification Summary
                      </span>
                      <span className="font-mono text-xs text-emerald-400">10 / 10 Modules Active</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="data-table min-w-[640px]">
                        <thead>
                          <tr>
                            <th>Component</th>
                            <th>Model / Technology</th>
                            <th>Responsibility</th>
                            <th className="r">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            ['Vision', 'YOLOv8-Nano', 'Detect survivors, fire fronts, and vehicles'],
                            ['Multi-Agent Brain', 'MAPPO CTDE', 'Coordinate 8 drones with shared parameters'],
                            ['Actor Network', 'MLP (19,974 params)', 'Map 18D local observation to 3D velocity'],
                            ['Critic Network', 'MLP (70,657 params)', 'Evaluate 144D joint swarm state during training'],
                            ['Mission Compiler', 'Hierarchical Planner', 'Convert natural directives into reward weights'],
                            ['Communication', 'Mosquitto MQTT', 'Sub-10ms peer telemetry and failover handoff'],
                            ['Cloud Training', 'AWS SageMaker / EC2', 'Distributed GPU rollouts and ONNX INT8 export'],
                            ['Edge Runtime', 'Jetson Orin Nano', '30 FPS TensorRT vision and PX4 velocity loop'],
                            ['Orchestration', 'Docker + Kubernetes', 'Containerized 4-service deployment stack'],
                            ['Benchmarks', '50-Ep Monte Carlo', 'Empirical validation vs. 3 swarm baselines'],
                          ].map(([name, tech, job]) => (
                            <tr key={name}>
                              <td className="font-medium text-white">{name}</td>
                              <td className="font-mono text-xs text-zinc-300">{tech}</td>
                              <td className="text-zinc-400">{job}</td>
                              <td className="r font-mono text-xs text-emerald-400">Operational</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {archSubTab === 'WORKFLOW' && <AIWorkflowExplainer />}

              {archSubTab === 'MAPPO' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    {[
                      {
                        icon: Cpu,
                        accent: 'text-sky-400',
                        title: 'Input: 18D Observation',
                        items: [
                          'Position (3D) & Velocity (3D)',
                          'Battery reserve (1D)',
                          'Nearest target vector (3D)',
                          'Nearest obstacle vector (3D)',
                          '5 nearest peer distances (5D)',
                        ],
                      },
                      {
                        icon: Zap,
                        accent: 'text-emerald-400',
                        title: 'Output: 3D Velocity Vector',
                        items: [
                          'Delta vx: East / West axis',
                          'Delta vy: North / South axis',
                          'Delta vz: Altitude control',
                          'Clipped to ±5.0 m/s envelope',
                          '20 Hz PX4 MAVLink injection',
                        ],
                      },
                      {
                        icon: BarChart3,
                        accent: 'text-zinc-200',
                        title: 'Training: CTDE PPO',
                        items: [
                          '50-episode Monte Carlo validation',
                          'GAE advantage estimation (λ = 0.95)',
                          'Shared actor policy weights',
                          'Centralized 144D critic baseline',
                          'ONNX INT8 edge quantization',
                        ],
                      },
                    ].map((panel) => {
                      const Icon = panel.icon;
                      return (
                        <div key={panel.title} className="panel p-6 space-y-3.5">
                          <div className="flex items-center gap-2.5">
                            <Icon className={`w-4 h-4 ${panel.accent}`} />
                            <h3 className="text-sm font-medium text-white">{panel.title}</h3>
                          </div>
                          <ul className="space-y-2 text-xs text-zinc-400">
                            {panel.items.map((item) => (
                              <li key={item}>· {item}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>

                  <div className="panel overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/[0.07] bg-white/[0.02]">
                      <span className="text-sm font-medium text-white">
                        MAPPO Hyperparameter Configuration
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Parameter</th>
                            <th>Value</th>
                            <th>Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            ['Actor Learning Rate (π)', '3e-4', 'Adam optimizer step size for decentralized actor'],
                            ['Critic Learning Rate (V)', '1e-3', 'Adam optimizer step size for centralized value baseline'],
                            ['PPO Clip (ε)', '0.2', 'Trust-region surrogate clipping threshold'],
                            ['GAE Lambda (λ)', '0.95', 'Generalized Advantage Estimation smoothing factor'],
                            ['Discount Factor (γ)', '0.99', 'Long-horizon mission reward discount'],
                            ['Entropy Coefficient', '0.01', 'Exploration regularization weight'],
                            ['Rollout Batch Size', '2048', 'Environment transitions per gradient update'],
                            ['PPO Mini-Batches', '4', 'Optimization epochs per rollout buffer'],
                          ].map(([p, v, d]) => (
                            <tr key={p}>
                              <td className="font-mono text-xs text-white">{p}</td>
                              <td className="font-mono text-xs text-sky-400 tabular">{v}</td>
                              <td className="text-zinc-400">{d}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {archSubTab === 'CLOUD' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="panel p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Cloud className="w-4 h-4 text-sky-400" />
                          <h3 className="text-sm font-medium text-white">AWS SageMaker Training</h3>
                        </div>
                        <span className="font-mono text-xs text-zinc-400">p3.2xlarge GPU</span>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                        Executes distributed PyTorch MAPPO training with automated ONNX INT8 export and S3 model artifact storage.
                      </p>
                      <pre className="code-block text-zinc-300">
{`# Launch SageMaker training
python train_mappo.py --env AeroMindSwarm-v1 --n_agents 8

# Export ONNX INT8
python export_onnx.py --model actor_final.pth`}
                      </pre>
                    </div>

                    <div className="panel p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Radio className="w-4 h-4 text-zinc-200" />
                          <h3 className="text-sm font-medium text-white">Mosquitto Telemetry Mesh</h3>
                        </div>
                        <span className="font-mono text-xs text-zinc-400">Port 1883</span>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                        Handles sub-10ms pub/sub state exchange and failover notifications across all 8 fleet airframes.
                      </p>
                      <pre className="code-block text-zinc-300">
{`# Subscribe to swarm telemetry
mosquitto_sub -t "aeromind/swarm/telemetry"

# Monitor failover events
mosquitto_sub -t "aeromind/swarm/failover"`}
                      </pre>
                    </div>
                  </div>

                  <div className="panel p-6 space-y-5">
                    <div className="flex items-center justify-between pb-4 border-b border-white/[0.07]">
                      <div className="flex items-center gap-2.5">
                        <Layers className="w-4 h-4 text-sky-400" />
                        <h3 className="text-base font-medium text-white">
                          Docker Compose &amp; Kubernetes Orchestration
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-zinc-400">4 Microservices</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-zinc-200">1. Docker Compose Stack</div>
                        <pre className="code-block text-zinc-300">
{`docker compose up -d --build
docker compose ps`}
                        </pre>
                        <div className="space-y-1 text-xs text-zinc-400 font-mono">
                          <div>· aeromind-edge (FastAPI · Port 8000)</div>
                          <div>· aeromind-dashboard (3D WebGL · Port 3000)</div>
                          <div>· aeromind-mqtt (Mosquitto · Port 1883)</div>
                          <div>· aeromind-cloud (GPU Trainer)</div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="text-xs font-medium text-zinc-200">2. Kubernetes Manifest</div>
                        <pre className="code-block text-zinc-300">
{`kubectl apply -f k8s/all-in-one.yaml
kubectl get pods -n aeromind`}
                        </pre>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          Deploys edge API, 3D dashboard, MQTT broker, and GPU worker pods in the isolated{' '}
                          <code className="font-mono text-zinc-200">aeromind</code> namespace.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BENCHMARKS */}
          {activeTab === 'BENCHMARKS' && <BenchmarkView />}
        </main>
      )}

      {/* Minimal Architectural Footer */}
      <footer className="w-full border-t border-white/[0.07] bg-[#020305] mt-auto">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-semibold tracking-[0.12em] uppercase text-zinc-200" style={{ fontFamily: 'var(--font-display)' }}>
              AeroMind
            </span>
            <span className="text-zinc-700">·</span>
            <span>Autonomous Multi-Drone Swarm Coordination</span>
          </div>
          <div className="flex items-center gap-7">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
