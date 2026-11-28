import React, { useState } from 'react';
import {
  Eye, Cpu, Target, Shield, Compass, Globe,
  Cloud, Zap, Radio, Layout, Terminal, ArrowRight
} from 'lucide-react';

const SYSTEM_COMPONENTS = [
  {
    id: 'vision',
    index: '01',
    icon: Eye,
    component: 'Vision',
    tech: 'YOLOv8-Nano / ViT',
    job: 'Detect people, wildfire hotspots, and stranded vehicles in real time',
    latency: '5.2 ms',
    framework: 'PyTorch / TensorRT INT8',
    status: 'Online',
    accent: 'text-emerald-400',
    description:
      'Processes 1080p camera frames at 30 FPS aboard each drone. Employs lightweight bounding box regression to identify survivors, fire perimeters, and obstacles, projecting pixel coordinates into geo-referenced 3D waypoints for the multi-agent state space.',
    sampleCode: `from aeromind.vision.detector import EdgeYOLODetector
detector = EdgeYOLODetector(weights="yolov8n.pt", device="cuda:0")
detections = detector.detect(camera_frame)  # [people, fire, vehicles]`,
  },
  {
    id: 'brain',
    index: '02',
    icon: Cpu,
    component: 'Multi-Agent Brain',
    tech: 'MAPPO (CTDE)',
    job: 'Coordinate all 8 drones under dynamic battery, obstacles & priority zones',
    latency: '6.8 ms',
    framework: 'PyTorch CTDE MARL',
    status: 'Online',
    accent: 'text-sky-400',
    description:
      'Centralized Training with Decentralized Execution (CTDE) multi-agent reinforcement learning engine. Drones share learned policy representations to prevent redundant target coverage, maintain flight formations, and avoid collisions.',
    sampleCode: `from aeromind.models.mappo import MAPPOCoordinator
brain = MAPPOCoordinator(n_agents=8, obs_dim=18, action_dim=3)
actions, values = brain.step(global_obs, local_obs)`,
  },
  {
    id: 'actor',
    index: '03',
    icon: Target,
    component: 'Actor Network',
    tech: 'MLP Policy (π_θ)',
    job: 'Select continuous 3D velocity actions [vx, vy, vz] for each drone',
    latency: '1.4 ms',
    framework: '3-Layer MLP (18 → 256 → 256 → 3)',
    status: 'Online',
    accent: 'text-sky-400',
    description:
      'Decentralized local policy network running aboard each drone. Takes the 18D local observation vector (kinematics, battery, nearest obstacle, target distance) and computes the continuous velocity command vector executed by the flight controller.',
    sampleCode: `class ActorNetwork(nn.Module):
    def forward(self, local_obs):
        feat = self.net(local_obs)
        mu = self.mu_head(feat)
        return torch.tanh(mu) * max_velocity`,
  },
  {
    id: 'critic',
    index: '04',
    icon: Shield,
    component: 'Critic Network',
    tech: 'Centralized Value (V_φ)',
    job: 'Evaluate global swarm decisions and compute Generalized Advantage (GAE)',
    latency: 'Offline / Cloud',
    framework: 'Centralized MLP (144 → 512 → 256 → 1)',
    status: 'Trained',
    accent: 'text-indigo-400',
    description:
      'Evaluates joint swarm performance conditioned on the 144-dimensional global concatenated state of all 8 drones during cloud training. Produces baseline values to minimize policy variance without being needed during onboard execution.',
    sampleCode: `class CentralizedCritic(nn.Module):
    def forward(self, global_joint_state):
        return self.value_head(self.backbone(global_joint_state))`,
  },
  {
    id: 'planning',
    index: '05',
    icon: Compass,
    component: 'High-Level Planning',
    tech: 'Mission Compiler',
    job: 'Convert human mission instructions into quantitative reward constraints',
    latency: '18 ms',
    framework: 'Structured JSON Decomposition',
    status: 'Ready',
    accent: 'text-amber-400',
    description:
      'Translates high-level tactical English commands into numeric reward weights, target priorities, and no-fly boundary constraints consumed by the MAPPO swarm allocator.',
    sampleCode: `from aeromind.planning.llm_planner import LLMDirectivePlanner
planner = LLMDirectivePlanner()
plan = planner.compile("Search Sector A for survivors first and avoid smoke.")`,
  },
  {
    id: 'sim',
    index: '06',
    icon: Globe,
    component: 'Simulation World',
    tech: 'AirSim / Gazebo Rig',
    job: 'Simulate virtual drones, 3D physics, battery drain & obstacle fields',
    latency: '20 Hz Loop',
    framework: '3D Rigid-Body Kinematics',
    status: 'Online',
    accent: 'text-amber-400',
    description:
      'High-fidelity multi-rotor physics simulation incorporating rotor drag, non-linear battery depletion models, wind gusts, collision bounds, and elevation terrain with 20 disaster points of interest.',
    sampleCode: `from aeromind.simulation.environment import DroneSwarmEnv
env = DroneSwarmEnv(n_drones=8, n_targets=20, world_bounds=(200, 200, 50))
obs, rewards, done, info = env.step(joint_actions)`,
  },
  {
    id: 'training',
    index: '07',
    icon: Cloud,
    component: 'Cloud Training',
    tech: 'AWS EC2 GPU',
    job: 'Large-scale distributed RL training & automated checkpoint sync',
    latency: '18 min / 1M Steps',
    framework: 'AWS EC2 A10G/T4 + S3',
    status: 'Connected',
    accent: 'text-indigo-400',
    description:
      'Parallelized policy rollouts leveraging CUDA GPUs in AWS EC2. Checkpoints are automatically synced to Amazon S3 buckets and versioned with TensorBoard experiment logs.',
    sampleCode: `python backend/aeromind/cloud/aws_trainer.py \\
  --s3-bucket aeromind-dl-checkpoints \\
  --episodes 1000 --num-drones 8`,
  },
  {
    id: 'edge',
    index: '08',
    icon: Zap,
    component: 'Edge AI Runtime',
    tech: 'Jetson Orin INT8',
    job: 'Real-time on-board decisions without relying on cloud connectivity',
    latency: '6.8 ms Total',
    framework: 'NVIDIA Jetson + TensorRT',
    status: 'Active',
    accent: 'text-emerald-400',
    description:
      'Quantized INT8 models deployed to embedded NVIDIA Jetson modules on each drone airframe. Autonomous reactive flight decisions operate at 20Hz even when RF communication is degraded.',
    sampleCode: `# Edge Jetson Execution Loop
obs = get_sensor_kinematics()  # 20Hz
action = actor_engine.execute(obs)  # 1.4ms
px4_mavlink.send_velocity(action)`,
  },
  {
    id: 'comm',
    index: '09',
    icon: Radio,
    component: 'Communication Mesh',
    tech: 'MQTT / ROS 2',
    job: 'Peer-to-peer pub/sub telemetry, status heartbeats & task failover',
    latency: '< 10 ms',
    framework: 'Eclipse Mosquitto / Micro-ROS',
    status: 'Intact',
    accent: 'text-sky-400',
    description:
      'Ad-hoc peer-to-peer mesh broker exposing high-frequency position telemetry and autonomous task handoff events upon single-drone hardware failures.',
    sampleCode: `mosquitto_sub -t "aeromind/swarm/telemetry" -h 127.0.0.1 -p 1883
# Publishes 20Hz heartbeat JSON with battery, position, and status`,
  },
  {
    id: 'dash',
    index: '10',
    icon: Layout,
    component: 'Dashboard Twin',
    tech: 'React + Three.js',
    job: 'Live 3D visualization, swarm mission control & empirical telemetry',
    latency: '60 FPS WebGL',
    framework: 'React 19 + Three.js + Tailwind',
    status: 'Rendered',
    accent: 'text-sky-400',
    description:
      'Web-based real-time command station featuring close-up 3D quadcopter inspection, 8-drone mission simulator, optical/FLIR camera HUD, directive compiler, and empirical benchmark matrices.',
    sampleCode: `<AnimatedDroneHero />
<DroneSimulator3D activeAlgorithm="MAPPO" />
<VisionHUD selectedDroneId={1} />`,
  },
];

export default function SystemArchitectureMatrix() {
  const [selectedComp, setSelectedComp] = useState(SYSTEM_COMPONENTS[0]);
  const SelectedIcon = selectedComp.icon;

  return (
    <div className="space-y-6">
      {/* Grid of All 10 Subsystems */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
        {SYSTEM_COMPONENTS.map((comp) => {
          const Icon = comp.icon;
          const isSelected = selectedComp.id === comp.id;
          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => setSelectedComp(comp)}
              className={`panel p-4 text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected ? 'border-white/35 bg-white/[0.05]' : 'hover:border-white/[0.16]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-zinc-500">{comp.index}</span>
                  <Icon className={`w-4 h-4 ${comp.accent}`} />
                </div>
                <div>
                  <div className="text-sm font-medium text-white">{comp.component}</div>
                  <div className="text-xs font-mono text-zinc-300 mt-0.5 truncate">{comp.tech}</div>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{comp.job}</p>
              </div>
              <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span className="tabular">{comp.latency}</span>
                <ArrowRight className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-zinc-600'}`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Component Specification Inspector */}
      <div className="panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#05070B] border border-white/[0.1] flex items-center justify-center flex-shrink-0 mt-0.5">
              <SelectedIcon className={`w-4 h-4 ${selectedComp.accent}`} />
            </div>
            <div>
              <h4 className="text-base sm:text-lg font-medium text-white">
                {selectedComp.component} — {selectedComp.tech}
              </h4>
              <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">{selectedComp.job}</p>
            </div>
          </div>

          <div className="flex items-center gap-6 font-mono text-xs">
            <div>
              <div className="text-[11px] text-zinc-500">Framework</div>
              <div className="text-zinc-200 mt-0.5">{selectedComp.framework}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500">Latency</div>
              <div className="text-emerald-400 mt-0.5 tabular">{selectedComp.latency}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <p className="text-sm text-zinc-300 leading-relaxed">{selectedComp.description}</p>
            <div className="grid grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-lg bg-[#05070B] border border-white/[0.07]">
                <div className="text-zinc-500 text-[10px]">Mode</div>
                <div className="text-zinc-200 mt-0.5">Distributed</div>
              </div>
              <div className="p-3 rounded-lg bg-[#05070B] border border-white/[0.07]">
                <div className="text-zinc-500 text-[10px]">Redundancy</div>
                <div className="text-emerald-400 mt-0.5">Failover Safe</div>
              </div>
              <div className="p-3 rounded-lg bg-[#05070B] border border-white/[0.07]">
                <div className="text-zinc-500 text-[10px]">Status</div>
                <div className="text-white mt-0.5">{selectedComp.status}</div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-sky-400" />
                <span>Reference Implementation</span>
              </span>
              <span className="text-slate-500">Python / PyTorch</span>
            </div>
            <pre className="code-block text-sky-300/90">
              <code>{selectedComp.sampleCode}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
