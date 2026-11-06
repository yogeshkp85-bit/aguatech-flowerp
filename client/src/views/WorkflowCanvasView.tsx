import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ReactFlow, 
  Controls, 
  Background, 
  applyNodeChanges, 
  applyEdgeChanges, 
  Node, 
  Edge,
  Handle,
  Position
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { 
  GitFork, 
  Zap, 
  Mail, 
  MessageSquare, 
  CheckCircle2, 
  Play, 
  Save, 
  Settings, 
  ShieldCheck,
  Cpu
} from 'lucide-react';

// Custom Node for Trigger
const TriggerNode = ({ data }: any) => (
  <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-500/20 to-amber-500/10 border-2 border-orange-500 shadow-xl shadow-orange-500/10 min-w-[220px]">
    <div className="flex items-center gap-2 text-orange-400 font-bold text-xs uppercase tracking-wider mb-1">
      <Zap className="w-4 h-4" />
      <span>Trigger Step</span>
    </div>
    <div className="font-bold text-white text-sm">{data.title}</div>
    <div className="text-xs text-slate-400 mt-0.5">{data.subtitle}</div>
    <Handle type="source" position={Position.Right} className="w-3 h-3 bg-orange-500 border-2 border-white" />
  </div>
);

// Custom Node for Parser
const ParserNode = ({ data }: any) => (
  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-500/20 to-indigo-500/10 border-2 border-blue-500 shadow-xl shadow-blue-500/10 min-w-[220px]">
    <Handle type="target" position={Position.Left} className="w-3 h-3 bg-blue-500 border-2 border-white" />
    <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-1">
      <Cpu className="w-4 h-4" />
      <span>Extraction Step</span>
    </div>
    <div className="font-bold text-white text-sm">{data.title}</div>
    <div className="text-xs text-slate-400 mt-0.5">{data.subtitle}</div>
    <Handle type="source" position={Position.Right} className="w-3 h-3 bg-blue-500 border-2 border-white" />
  </div>
);

// Custom Node for Condition
const ConditionNode = ({ data }: any) => (
  <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/20 to-pink-500/10 border-2 border-purple-500 shadow-xl shadow-purple-500/10 min-w-[220px]">
    <Handle type="target" position={Position.Left} className="w-3 h-3 bg-purple-500 border-2 border-white" />
    <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase tracking-wider mb-1">
      <GitFork className="w-4 h-4" />
      <span>Filter / Branch</span>
    </div>
    <div className="font-bold text-white text-sm">{data.title}</div>
    <div className="text-xs text-slate-400 mt-0.5">{data.subtitle}</div>
    <Handle type="source" position={Position.Right} className="w-3 h-3 bg-purple-500 border-2 border-white" />
  </div>
);

// Custom Node for Action
const ActionNode = ({ data }: any) => (
  <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border-2 border-emerald-500 shadow-xl shadow-emerald-500/10 min-w-[220px]">
    <Handle type="target" position={Position.Left} className="w-3 h-3 bg-emerald-500 border-2 border-white" />
    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
      <CheckCircle2 className="w-4 h-4" />
      <span>Autonomous Action</span>
    </div>
    <div className="font-bold text-white text-sm">{data.title}</div>
    <div className="text-xs text-slate-400 mt-0.5">{data.subtitle}</div>
    <Handle type="source" position={Position.Right} className="w-3 h-3 bg-emerald-500 border-2 border-white" />
  </div>
);

const nodeTypes = {
  triggerNode: TriggerNode,
  parserNode: ParserNode,
  conditionNode: ConditionNode,
  actionNode: ActionNode
};

export const WorkflowCanvasView: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([
    {
      id: '1',
      type: 'triggerNode',
      position: { x: 50, y: 160 },
      data: { title: 'IndiaMART / TradeIndia Email', subtitle: 'New BuyLead arrives in Gmail' }
    },
    {
      id: '2',
      type: 'parserNode',
      position: { x: 360, y: 160 },
      data: { title: 'Smart Regex Extraction', subtitle: 'Extracts Phone, Specs & City' }
    },
    {
      id: '3',
      type: 'conditionNode',
      position: { x: 680, y: 70 },
      data: { title: 'Is Real Buyer Email?', subtitle: 'Bypasses noreply@tradeindia' }
    },
    {
      id: '4',
      type: 'actionNode',
      position: { x: 1000, y: 40 },
      data: { title: 'Send Branded B2B Email', subtitle: 'from aguatechengineers@gmail.com (CC: marketing@aguatech.in)' }
    },
    {
      id: '5',
      type: 'actionNode',
      position: { x: 1000, y: 220 },
      data: { title: 'Send Instant WhatsApp', subtitle: 'Personalized Intro + Catalogue PDF' }
    },
    {
      id: '6',
      type: 'actionNode',
      position: { x: 1320, y: 140 },
      data: { title: 'Sync to Aguatech FlowERP', subtitle: 'Create CRM Lead & Kanban Card' }
    }
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#3b82f6', strokeWidth: 2 } },
    { id: 'e2-3', source: '2', target: '3', animated: true, style: { stroke: '#a855f7', strokeWidth: 2 } },
    { id: 'e3-4', source: '3', target: '4', label: 'Valid Email', animated: true, style: { stroke: '#10b981', strokeWidth: 2 } },
    { id: 'e2-5', source: '2', target: '5', label: 'Always (Unmasked Phone)', animated: true, style: { stroke: '#10b981', strokeWidth: 2 } },
    { id: 'e4-6', source: '4', target: '6', animated: true, style: { stroke: '#10b981', strokeWidth: 2 } },
    { id: 'e5-6', source: '5', target: '6', animated: true, style: { stroke: '#10b981', strokeWidth: 2 } }
  ]);

  const onNodesChange = (changes: any) => setNodes((nds) => applyNodeChanges(changes, nds));
  const onEdgesChange = (changes: any) => setEdges((eds) => applyEdgeChanges(changes, eds));

  const handleSaveWorkflow = async () => {
    try {
      await axios.post('/api/workflows', {
        name: 'Autonomous Lead Ingestion & Sub-60s Outreach',
        triggerType: 'NEW_EMAIL_INDIAMART',
        isActive: true,
        nodes,
        edges
      });
      alert('Visual Workflow Automation successfully saved to engine database!');
    } catch (err: any) {
      alert(`Save error: ${err.message}`);
    }
  };

  return (
    <div className="p-8 max-w-full mx-auto space-y-6 h-[calc(100vh-4rem)] flex flex-col">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Visual Automation Engine ("Zapier In-A-Box")</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono">
              Live Flow Orchestrator
            </span>
          </h2>
          <p className="text-xs text-slate-400">Node-based visual workflow builder: triggers, regex parsers, conditional routing, and multi-channel actions</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Workflow Status: ACTIVE (Listening)</span>
          </div>

          <button
            onClick={handleSaveWorkflow}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-500/20"
          >
            <Save className="w-4 h-4" />
            <span>Save Workflow Changes</span>
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 rounded-2xl border border-slate-800 bg-[#070b12] overflow-hidden relative shadow-2xl">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background color="#1e293b" gap={20} size={1} />
          <Controls className="bg-slate-900 border border-slate-800 text-white rounded-xl overflow-hidden" />
        </ReactFlow>

        {/* Floating Quick Legend */}
        <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-400 space-y-1.5 backdrop-blur-md">
          <div className="font-bold text-white text-xs">Live Flow Architecture:</div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            <span>1. Trigger: Inbound Email Watch</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            <span>2. Smart Parser: IndiaMART & TradeIndia Regex</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span>3. Masked Email Routing: Bypasses noreply</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>4. Sub-60s Autonomous Dispatch: WhatsApp + Email</span>
          </div>
        </div>
      </div>
    </div>
  );
};
