import React, { useState, useEffect, useCallback } from 'react';
import {
  Cpu, Eye, ShieldCheck, RefreshCw, HardDrive, Compass, Play
} from 'lucide-react';
import {
  fetchModelsInfo,
  fetchModelWeights,
  runActorInference,
  runCriticEvaluate,
} from '../services/api';

const MODEL_CARDS = [
  {
    id: 'yolo_vision',
    index: '01',
    role: 'Perception',
    title: 'YOLOv8 Edge Vision',
    icon: Eye,
    accent: 'text-emerald-400',
    desc: 'Processes 1080p optical and thermal frames at 30 FPS to detect survivors, wildfires, structures, and vehicles.',
    statLeft: '5.2 ms INT8',
    statRight: '5 Classes',
  },
  {
    id: 'mappo_actor',
    index: '02',
    role: 'Local Policy',
    title: 'MAPPO Actor',
    icon: Cpu,
    accent: 'text-sky-400',
    desc: 'Decentralized PyTorch MLP running onboard each drone, mapping 18D local observations to 3D velocity vectors.',
    statLeft: '19,974 Params',
    statRight: '18D → 6D',
  },
  {
    id: 'mappo_critic',
    index: '03',
    role: 'Value Baseline',
    title: 'MAPPO Critic',
    icon: ShieldCheck,
    accent: 'text-indigo-400',
    desc: 'Centralized value network evaluating the joint 144D swarm state during offline cloud training for GAE.',
    statLeft: '70,657 Params',
    statRight: '144D → 1D',
  },
  {
    id: 'llm_planner',
    index: '04',
    role: 'Mission Compiler',
    title: 'Hierarchical Planner',
    icon: Compass,
    accent: 'text-amber-400',
    desc: 'Translates natural-language operator directives into mathematical reward weights and strict no-fly constraints.',
    statLeft: '18 ms Parse',
    statRight: 'NLP → Weights',
  },
];

export default function TrainedModelsStudio({ backendStatus }) {
  const [selectedModel, setSelectedModel] = useState('mappo_actor');
  const [modelsData, setModelsData] = useState(null);
  const [weightsData, setWeightsData] = useState(null);
  const [activeLayerTab, setActiveLayerTab] = useState('ACTOR');

  const [testDroneId, setTestDroneId] = useState(1);
  const [stateSliders, setStateSliders] = useState({
    altitude: 18.5,
    velocity: 4.8,
    battery: 88.0,
    targetDist: 65.0,
    obstacleDist: 14.0,
    priority: 2.5,
  });
  const [inferenceResult, setInferenceResult] = useState(null);
  const [criticResult, setCriticResult] = useState(null);
  const [isInferencing, setIsInferencing] = useState(false);

  useEffect(() => {
    let active = true;
    const initialVector = [
      (18.5 * 2.5) / 100.0,
      (65.0 * 1.8) / 100.0,
      18.5 / 30.0,
      4.8 / 10.0,
      0.2,
      0.1,
      88.0 / 100.0,
      65.0 / 150.0,
      0.45,
      -0.35,
      0.1,
      14.0 / 20.0,
      0.15,
      -0.05,
      2.0 / 8.0,
      0.95,
      2.5 / 3.0,
      0.35,
    ];
    async function loadData() {
      const [mInfo, wInfo, actorRes, criticRes] = await Promise.all([
        fetchModelsInfo(),
        fetchModelWeights(),
        runActorInference(1, initialVector),
        runCriticEvaluate(),
      ]);
      if (!active) return;
      setModelsData(mInfo);
      setWeightsData(wInfo);
      setInferenceResult(actorRes);
      setCriticResult(criticRes);
    }
    loadData();
    return () => { active = false; };
  }, []);

  const executeInference = useCallback(async (droneId, sliders) => {
    setIsInferencing(true);
    const customVector = [
      (sliders.altitude * 2.5) / 100.0,
      (sliders.targetDist * 1.8) / 100.0,
      sliders.altitude / 30.0,
      sliders.velocity / 10.0,
      0.2,
      0.1,
      sliders.battery / 100.0,
      sliders.targetDist / 150.0,
      0.45,
      -0.35,
      0.1,
      sliders.obstacleDist / 20.0,
      0.15,
      -0.05,
      2.0 / 8.0,
      0.95,
      sliders.priority / 3.0,
      0.35,
    ];

    const [actorRes, criticRes] = await Promise.all([
      runActorInference(droneId, customVector),
      runCriticEvaluate(),
    ]);

    setInferenceResult(actorRes);
    setCriticResult(criticRes);
    setIsInferencing(false);
  }, []);

  const handleRunInference = () => executeInference(testDroneId, stateSliders);

  const actionDistribution = [
    { name: 'Move East (+X)', prob: inferenceResult?.probabilities_pct?.[0] ?? 18.2, idx: 0 },
    { name: 'Move West (-X)', prob: inferenceResult?.probabilities_pct?.[1] ?? 12.1, idx: 1 },
    { name: 'Move North (+Y)', prob: inferenceResult?.probabilities_pct?.[2] ?? 13.4, idx: 2 },
    { name: 'Move South (-Y)', prob: inferenceResult?.probabilities_pct?.[3] ?? 38.6, idx: 3 },
    { name: 'Ascend (+Z)', prob: inferenceResult?.probabilities_pct?.[4] ?? 8.8, idx: 4 },
    { name: 'Descend (-Z)', prob: inferenceResult?.probabilities_pct?.[5] ?? 8.9, idx: 5 },
  ];

  const activeLayers = activeLayerTab === 'ACTOR'
    ? weightsData?.actor_layers
    : weightsData?.critic_layers;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="space-y-2 max-w-3xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
            PyTorch {modelsData?.torch_version || '2.14.1'} · Checkpoint: {weightsData?.checkpoint || 'mappo_best_aws.pt'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Trained Models &amp; Neural Weights Inspector
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Inspect the serialized MAPPO Actor-Critic tensor layers and execute live forward passes
            from customized 18-dimensional drone telemetry vectors.
          </p>
        </div>

        <div className="panel px-4 py-3 font-mono text-xs flex flex-wrap items-center gap-x-5 gap-y-1.5 self-start lg:self-auto">
          <div>
            <span className="text-slate-500">Runtime: </span>
            <span className={backendStatus?.status === 'ONLINE' ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
              {backendStatus?.status === 'ONLINE' ? 'FastAPI + PyTorch' : 'Local Edge Eval'}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Total Params: </span>
            <span className="text-slate-100 tabular">90,631</span>
          </div>
        </div>
      </div>

      {/* Four Model Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {MODEL_CARDS.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedModel === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedModel(card.id)}
              className={`panel p-5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                isSelected ? 'border-sky-400/60 bg-[#121A2A]' : 'hover:border-slate-700'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">
                    {card.index} · {card.role}
                  </span>
                  <Icon className={`w-4 h-4 ${card.accent}`} />
                </div>
                <h3 className="text-base font-semibold text-slate-100">{card.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
              </div>
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between font-mono text-xs tabular">
                <span className="text-slate-400">{card.statLeft}</span>
                <span className={card.accent}>{card.statRight}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live PyTorch Forward-Pass Testbench */}
      <div className="panel p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-100">
              Live PyTorch Forward-Pass Testbench
            </h3>
            <p className="text-xs text-slate-400">
              Adjust local sensor inputs and drone ID to evaluate the Actor softmax action distribution and Critic value estimate.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunInference}
            disabled={isInferencing}
            className="px-4 py-2 rounded-lg bg-slate-50 hover:bg-white text-slate-950 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
          >
            {isInferencing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isInferencing ? 'Computing Forward Pass...' : 'Run Inference'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* Column 1: Drone & Sensor Sliders */}
          <div className="bg-[#090D15] border border-slate-800/80 rounded-lg p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <span className="text-xs font-medium text-slate-300">Active Drone</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTestDroneId(id);
                        executeInference(id, stateSliders);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular transition-colors cursor-pointer ${
                        testDroneId === id
                          ? 'bg-slate-50 text-slate-950 font-semibold'
                          : 'bg-white/[0.06] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      D{id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5 text-xs">
                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Altitude (Z)</span>
                    <span className="font-mono text-sky-400 tabular">{stateSliders.altitude.toFixed(1)} m</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    step="0.5"
                    value={stateSliders.altitude}
                    onChange={(e) => setStateSliders({ ...stateSliders, altitude: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Survivor Distance</span>
                    <span className="font-mono text-emerald-400 tabular">{stateSliders.targetDist.toFixed(0)} m</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="150"
                    step="1"
                    value={stateSliders.targetDist}
                    onChange={(e) => setStateSliders({ ...stateSliders, targetDist: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Battery Reserve</span>
                    <span className={`font-mono tabular ${stateSliders.battery < 25 ? 'text-rose-400' : 'text-amber-400'}`}>
                      {stateSliders.battery.toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="1"
                    value={stateSliders.battery}
                    onChange={(e) => setStateSliders({ ...stateSliders, battery: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Obstacle Proximity</span>
                    <span className={`font-mono tabular ${stateSliders.obstacleDist < 5 ? 'text-rose-400' : 'text-slate-200'}`}>
                      {stateSliders.obstacleDist.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="30"
                    step="0.5"
                    value={stateSliders.obstacleDist}
                    onChange={(e) => setStateSliders({ ...stateSliders, obstacleDist: parseFloat(e.target.value) })}
                  />
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunInference}
              className="w-full py-2 rounded-lg bg-[#141B29] hover:bg-[#1B2436] text-sky-300 border border-slate-700/80 text-xs font-medium transition-colors cursor-pointer"
            >
              Update Neural Input Vector
            </button>
          </div>

          {/* Column 2: Actor Softmax Output */}
          <div className="bg-[#090D15] border border-slate-800/80 rounded-lg p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 text-xs">
                <span className="font-medium text-slate-200">Actor Action Distribution</span>
                <span className="font-mono text-slate-400 tabular">
                  {inferenceResult?.latency_ms ?? 1.4} ms
                </span>
              </div>

              <div className="space-y-2.5 font-mono text-xs tabular">
                {actionDistribution.map((item) => {
                  const isSelected = inferenceResult?.selected_action_index === item.idx;
                  return (
                    <div key={item.idx} className="space-y-1">
                      <div className="flex justify-between">
                        <span className={isSelected ? 'text-sky-400 font-semibold' : 'text-slate-400'}>
                          {item.name}
                        </span>
                        <span className={isSelected ? 'text-sky-400 font-semibold' : 'text-slate-300'}>
                          {Number(item.prob).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${isSelected ? 'bg-sky-400' : 'bg-slate-600'}`}
                          style={{ width: `${Math.min(100, Number(item.prob))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="text-[11px] text-slate-500">Selected Action</div>
                <div className="font-medium text-slate-100">
                  {inferenceResult?.selected_action_name || 'Move South (-Y)'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Velocity Cmd</div>
                <div className="font-mono text-sky-400 tabular">
                  [{inferenceResult?.velocity_command_mps?.join(', ') || '0.0, -5.0, 0.0'}] m/s
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Critic Value & 18D Input Vector */}
          <div className="bg-[#090D15] border border-slate-800/80 rounded-lg p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 text-xs">
                <span className="font-medium text-slate-200">Centralized Critic</span>
                <span className="font-mono text-slate-400">144D Joint State</span>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-400">Estimated Value Baseline V(S)</div>
                <div className="text-2xl font-semibold font-mono text-slate-50 tabular">
                  +{criticResult?.estimated_value_baseline ?? 48.65} pts
                </div>
                <p className="text-xs text-slate-400 leading-relaxed pt-1">
                  Evaluates fleet separation margins, target proximity, and remaining battery reserves to compute Generalized Advantage Estimation.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-400">18D Observation Vector (Drone {testDroneId})</div>
                <div className="code-block text-[11px] text-sky-300/90 tabular max-h-[88px] overflow-y-auto">
                  [{inferenceResult?.input_state_vector?.slice(0, 12).join(', ') || '0.46, 1.17, 0.62, 0.48, 0.20, 0.10, 0.88, 0.43, 0.45, -0.35, 0.10, 0.70'} … +6]
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>PyTorch DroneActor</span>
              <span className="text-emerald-400">&lt; 2.0 ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tensor Weights Registry */}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/[0.07] bg-[#080C14]">
          <div className="flex items-center gap-3">
            <HardDrive className="w-4 h-4 text-sky-400 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                PyTorch Tensor Weights Registry
              </h3>
              <p className="text-xs font-mono text-slate-400">
                {weightsData?.checkpoint || 'checkpoints/mappo_best_aws.pt'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#05070B] border border-white/[0.09] text-xs font-mono">
            <button
              type="button"
              onClick={() => setActiveLayerTab('ACTOR')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeLayerTab === 'ACTOR'
                  ? 'bg-slate-50 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Actor (19,974)
            </button>
            <button
              type="button"
              onClick={() => setActiveLayerTab('CRITIC')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeLayerTab === 'CRITIC'
                  ? 'bg-slate-50 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Critic (70,657)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[680px]">
            <thead>
              <tr>
                <th>Layer Identifier</th>
                <th>Tensor Shape</th>
                <th className="r">Parameters</th>
                <th className="r">Mean</th>
                <th className="r">Std Dev</th>
                <th className="r">Min / Max Range</th>
                <th className="r">Status</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs tabular">
              {activeLayers?.map((layer) => (
                <tr key={layer.layer}>
                  <td className="font-medium text-slate-100">{layer.layer}</td>
                  <td className="text-sky-400">[{layer.shape.join(' × ')}]</td>
                  <td className="r text-slate-200">{layer.parameters.toLocaleString()}</td>
                  <td className="r text-slate-400">{layer.mean}</td>
                  <td className="r text-slate-400">{layer.std}</td>
                  <td className="r text-slate-400">[{layer.min}, {layer.max}]</td>
                  <td className="r text-emerald-400">Loaded</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
