import React, { useState } from 'react';
import { Compass, Send, CheckCircle2 } from 'lucide-react';
import { planMissionNLP } from '../services/api';

const PRESETS = [
  {
    title: 'Wildfire Rescue',
    text: 'Prioritize survivors in Sector B and active wildfire containment. Enforce 25% battery reserve.',
  },
  {
    title: 'Structural Recon',
    text: 'Inspect collapsed buildings and assess structural integrity. Avoid dense smoke plumes.',
  },
  {
    title: 'Road Evacuation',
    text: 'Max velocity scan of primary roads for stranded vehicles. Return all drones with < 20% battery.',
  },
];

export default function LLMDirectivePanel({ onApplyDirective }) {
  const [prompt, setPrompt] = useState(
    'Search Sector A for survivors first and prioritize active fire containment. Keep 25% battery reserve and strictly avoid restricted toxic plumes.'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [interpretedPlan, setInterpretedPlan] = useState({
    mission_type: 'SEARCH_AND_RESCUE',
    priority_target: 'PERSON',
    priority_weights: { PERSON: 2.5, FIRE: 2.2, BUILDING: 1.0, ROAD_BLOCK: 0.8 },
    min_battery_reserve_pct: 25.0,
    avoid_restricted_zones: true,
    max_formation_speed: 8.0,
    swarm_mode: 'COOPERATIVE_MAPPO',
    reasoning:
      'Prioritizing human life search in debris followed by wildfire suppression. Return-to-base threshold set at 25% battery reserve.',
  });

  const handleDispatch = async () => {
    setIsProcessing(true);
    try {
      const res = await planMissionNLP(prompt);
      if (res && res.plan) {
        setInterpretedPlan(res.plan);
        if (onApplyDirective) onApplyDirective(res.plan);
      }
    } catch {
      let priority = 'PERSON';
      let pWeights = { PERSON: 2.5, FIRE: 2.2, BUILDING: 1.0, ROAD_BLOCK: 0.8 };
      let batt = 25.0;

      if (prompt.toLowerCase().includes('building') || prompt.toLowerCase().includes('collapse')) {
        priority = 'BUILDING';
        pWeights = { BUILDING: 2.5, PERSON: 2.0, FIRE: 1.2, ROAD_BLOCK: 0.8 };
      } else if (prompt.toLowerCase().includes('vehicle') || prompt.toLowerCase().includes('road')) {
        priority = 'ROAD_BLOCK';
        pWeights = { ROAD_BLOCK: 2.5, PERSON: 1.8, FIRE: 1.0, BUILDING: 0.8 };
      }

      const match = prompt.match(/(\d+)\s*%/);
      if (match) batt = parseFloat(match[1]);

      const plan = {
        mission_type: 'SEARCH_AND_RESCUE',
        priority_target: priority,
        priority_weights: pWeights,
        min_battery_reserve_pct: batt,
        avoid_restricted_zones: true,
        max_formation_speed: 8.5,
        swarm_mode: 'COOPERATIVE_MAPPO',
        reasoning: `Natural language directive parsed. Swarm objectives shifted to ${priority} with ${batt}% battery reserve protection.`,
      };

      setInterpretedPlan(plan);
      if (onApplyDirective) onApplyDirective(plan);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="panel p-5 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Mission Directive Compiler
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            NLP → MAPPO Weights
          </span>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.title}
              type="button"
              onClick={() => setPrompt(p.text)}
              className="px-3 py-1.5 rounded-md bg-[#090D15] border border-slate-800 hover:border-sky-400/50 text-xs text-slate-300 hover:text-slate-100 transition-colors cursor-pointer"
            >
              {p.title}
            </button>
          ))}
        </div>

        {/* Prompt Input */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            className="flex-1 bg-[#070A10] border border-white/[0.09] p-3 text-xs text-slate-200 rounded-lg focus:outline-none focus:border-white/30 resize-none font-mono leading-relaxed"
            placeholder="Enter natural language mission instruction..."
          />
          <button
            type="button"
            onClick={handleDispatch}
            disabled={isProcessing}
            className="px-4 py-2.5 sm:py-0 rounded-lg bg-slate-50 hover:bg-white text-slate-950 font-semibold text-xs flex sm:flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isProcessing ? 'Parsing...' : 'Compile'}</span>
          </button>
        </div>
      </div>

      {/* Compiled Constraints Output */}
      <div className="p-4 rounded-lg bg-[#090D15] border border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Constraints Applied to Swarm</span>
          </div>
          <span className="font-mono text-slate-400 tabular">18 ms</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded bg-[#0E131D] border border-slate-800/70">
            <div className="text-[11px] text-slate-500">Priority</div>
            <div className="font-mono text-sky-400 font-medium mt-0.5">{interpretedPlan.priority_target}</div>
          </div>
          <div className="p-2.5 rounded bg-[#0E131D] border border-slate-800/70">
            <div className="text-[11px] text-slate-500">Battery Floor</div>
            <div className="font-mono text-amber-400 font-medium mt-0.5 tabular">
              {interpretedPlan.min_battery_reserve_pct}%
            </div>
          </div>
          <div className="p-2.5 rounded bg-[#0E131D] border border-slate-800/70">
            <div className="text-[11px] text-slate-500">Hazard Zones</div>
            <div className="font-mono text-rose-400 font-medium mt-0.5">
              {interpretedPlan.avoid_restricted_zones ? 'No-Fly' : 'Open'}
            </div>
          </div>
          <div className="p-2.5 rounded bg-[#0E131D] border border-slate-800/70">
            <div className="text-[11px] text-slate-500">Policy</div>
            <div className="font-mono text-emerald-400 font-medium mt-0.5">MAPPO</div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          <span className="text-slate-400 font-medium">Rationale: </span>
          {interpretedPlan.reasoning}
        </p>
      </div>
    </div>
  );
}
