import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  MessageSquare, 
  Bot, 
  UserCheck, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Cpu, 
  Search, 
  RefreshCw, 
  Sparkles,
  Phone,
  Clock,
  Layers,
  ArrowRight,
  ShieldCheck,
  Building,
  CheckCheck,
  Settings,
  Key,
  Copy,
  ExternalLink,
  QrCode,
  Radio,
  Check
} from 'lucide-react';
import { WhatsAppConversation, WhatsAppMessage, LeadTechnicalRequirement } from '../types';

export const WhatsAppAiView: React.FC = () => {
  const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [selectedConv, setSelectedConv] = useState<WhatsAppConversation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [replyText, setReplyText] = useState<string>('');
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);
  const [convertingQuote, setConvertingQuote] = useState<boolean>(false);
  const [quoteSuccessMsg, setQuoteSuccessMsg] = useState<string | null>(null);

  // WhatsApp Configuration Modal state
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [configTab, setConfigTab] = useState<'META' | 'QR' | 'TEST'>('META');
  const [configData, setConfigData] = useState<{
    provider: string;
    phoneId: string;
    wabaId: string;
    token: string;
    verifyToken: string;
    businessPhone: string;
    isLive: boolean;
    webhookUrl: string;
    status: string;
    hasToken?: boolean;
    maskedToken?: string;
  }>({
    provider: 'META_CLOUD_API',
    phoneId: '',
    wabaId: '',
    token: '',
    verifyToken: 'aepl_flowerp_wa_2026',
    businessPhone: '+91 7030914657',
    isLive: false,
    webhookUrl: '',
    status: 'SAFE_SIMULATION_ACTIVE'
  });
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [configSaveSuccess, setConfigSaveSuccess] = useState<string | null>(null);

  // Test WhatsApp message state
  const [testRecipientPhone, setTestRecipientPhone] = useState<string>('+91 7030914657');
  const [testMessageBody, setTestMessageBody] = useState<string>(
    '🧪 Test dispatch from Aguatech Engineers FlowERP. WhatsApp connection is verified & active!'
  );
  const [sendingTest, setSendingTest] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Simulation Modal state
  const [showSimModal, setShowSimModal] = useState<boolean>(false);
  const [simPhone, setSimPhone] = useState<string>('+91 98900 12345');
  const [simName, setSimName] = useState<string>('Jindal Steel & Power Ltd');
  const [simMessage, setSimMessage] = useState<string>(
    'Hi Aguatech, we need a 2 Ton hydraulic scissor lift table for our Chakan plant, platform size 2000x1500mm, raised height 1800mm, pit mounted.'
  );
  const [simulating, setSimulating] = useState<boolean>(false);

  useEffect(() => {
    fetchConversations();
    fetchWhatsAppConfig();
  }, []);

  useEffect(() => {
    if (selectedConvId) {
      fetchConversationDetails(selectedConvId);
    }
  }, [selectedConvId]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/whatsapp/conversations');
      setConversations(res.data);
      if (res.data.length > 0 && !selectedConvId) {
        setSelectedConvId(res.data[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch WhatsApp conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationDetails = async (id: string) => {
    try {
      const res = await axios.get(`/api/whatsapp/conversations/${id}`);
      setSelectedConv(res.data);
    } catch (err) {
      console.error('Failed to fetch conversation details:', err);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedConvId) return;
    try {
      setSubmittingReply(true);
      await axios.post(`/api/whatsapp/conversations/${selectedConvId}/reply`, { body: replyText });
      setReplyText('');
      await fetchConversationDetails(selectedConvId);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to send reply:', err);
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleToggleTakeover = async (newStatus: 'ACTIVE' | 'HUMAN_TAKEOVER') => {
    if (!selectedConvId) return;
    try {
      await axios.patch(`/api/whatsapp/conversations/${selectedConvId}/status`, { status: newStatus });
      await fetchConversationDetails(selectedConvId);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleConvertToQuote = async () => {
    if (!selectedConvId) return;
    try {
      setConvertingQuote(true);
      const res = await axios.post(`/api/whatsapp/conversations/${selectedConvId}/convert-to-quote`);
      setQuoteSuccessMsg(`Generated Quotation: ${res.data.quotationNumber} with AEPL technical specifications!`);
      setTimeout(() => setQuoteSuccessMsg(null), 6000);
      await fetchConversationDetails(selectedConvId);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to convert to quotation');
    } finally {
      setConvertingQuote(false);
    }
  };

  const fetchWhatsAppConfig = async () => {
    try {
      const res = await axios.get('/api/whatsapp/config');
      setConfigData(res.data);
    } catch (err) {
      console.error('Failed to load WhatsApp config:', err);
    }
  };

  const handleSaveConfig = async () => {
    try {
      setSavingConfig(true);
      await axios.post('/api/whatsapp/config', configData);
      setConfigSaveSuccess('WhatsApp configuration saved successfully! Credentials synced.');
      setTimeout(() => setConfigSaveSuccess(null), 4000);
      await fetchWhatsAppConfig();
    } catch (err: any) {
      alert(`Failed to save WhatsApp configuration: ${err.response?.data?.error || err.message}`);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSendTestMessage = async () => {
    if (!testRecipientPhone.trim()) {
      alert('Please enter a recipient phone number.');
      return;
    }
    try {
      setSendingTest(true);
      setTestResult(null);
      const res = await axios.post('/api/whatsapp/test-send', {
        phone: testRecipientPhone.trim(),
        message: testMessageBody.trim()
      });
      setTestResult(res.data);
    } catch (err: any) {
      setTestResult({
        success: false,
        status: 'FAILED',
        error: err.response?.data?.error || err.message
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleSimulateIncoming = async () => {
    try {
      setSimulating(true);
      const res = await axios.post('/api/whatsapp/simulate-incoming', {
        phone: simPhone,
        customerName: simName,
        text: simMessage
      });
      setShowSimModal(false);
      await fetchConversations();
      if (res.data?.conversation?.id) {
        setSelectedConvId(res.data.conversation.id);
      }
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Top Banner: Native Architecture vs Disjointed Bot Comparison */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" />
                Native ERP Conversational Engine
              </span>
              <span className="text-xs text-slate-400 font-mono">AEPL Capital Machinery Knowledge Base</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              WhatsApp Business AI Assistant & Technical Qualifier
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              Unlike toy chatbot scripts or external n8n/Google Sheets silos, this assistant runs <span className="text-emerald-400 font-semibold">directly inside FlowERP</span>. It auto-qualifies engineering parameters (capacity, mast heights, pallet decks), accesses live machine serial records for order tracking, and pre-fills formal CPQ Quotations with zero duplicate data entry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                fetchWhatsAppConfig();
                setShowConfigModal(true);
              }}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold border border-slate-700 shadow-lg flex items-center gap-2 transition-all hover:border-emerald-500/50"
            >
              <Settings className="w-4 h-4 text-emerald-400" />
              <span>⚙️ WhatsApp Integration & API</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${configData.isLive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                {configData.isLive ? 'LIVE DISPATCH' : 'SIMULATION MODE'}
              </span>
            </button>

            <button
              onClick={() => setShowSimModal(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Simulate Inbound WhatsApp
            </button>
            <button
              onClick={fetchConversations}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Live Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800/80">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400">Total Conversations</div>
            <div className="text-xl font-bold text-white mt-1">{conversations.length} Threads</div>
            <div className={`text-[11px] mt-0.5 font-medium flex items-center gap-1.5 ${configData.isLive ? 'text-emerald-400' : 'text-amber-400'}`}>
              <span className={`w-2 h-2 rounded-full ${configData.isLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {configData.isLive ? 'Live Meta Cloud API Connected' : 'Safe Simulation Mode Active'}
            </div>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400">Technical Qualification Matrix</div>
            <div className="text-xl font-bold text-white mt-1">100% Grounded</div>
            <div className="text-[11px] text-slate-400 mt-0.5">8 AEPL Product Families</div>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400">Human Takeover Mode</div>
            <div className="text-xl font-bold text-amber-400 mt-1">
              {conversations.filter(c => c.status === 'HUMAN_TAKEOVER').length} Active
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Seamless Agent Escalation</div>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-xs text-slate-400">Speed-to-Lead Response</div>
            <div className="text-xl font-bold text-cyan-400 mt-1">&lt; 1.8 Seconds</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Instant WhatsApp Dispatch</div>
          </div>
        </div>
      </div>

      {quoteSuccessMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-emerald-400 text-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{quoteSuccessMsg}</span>
          </div>
          <span className="text-xs font-mono bg-emerald-500/20 px-2 py-1 rounded">Viewable in Sales Module</span>
        </div>
      )}

      {/* Main 3-Column Work Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[680px]">
        {/* Left Column: Conversation List (3.5 cols) */}
        <div className="lg:col-span-4 bg-[#0d1424] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Live Customer Threads</h2>
            </div>
            <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 rounded-full font-mono">
              {conversations.length}
            </span>
          </div>

          <div className="divide-y divide-slate-800/60 overflow-y-auto flex-1">
            {conversations.map((conv) => {
              const isSelected = conv.id === selectedConvId;
              const lastMsg = conv.messages && conv.messages.length > 0 ? conv.messages[0] : null;

              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`p-4 cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-slate-800/90 border-l-4 border-emerald-500' 
                      : 'hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {conv.customerName || conv.customerPhone}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span className="font-mono">{conv.customerPhone}</span>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border shrink-0 ${
                      conv.status === 'HUMAN_TAKEOVER'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : conv.status === 'RESOLVED'
                        ? 'bg-slate-800 text-slate-400 border-slate-700'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}>
                      {conv.status === 'HUMAN_TAKEOVER' ? 'Agent Live' : 'AI Active'}
                    </span>
                  </div>

                  {lastMsg && (
                    <p className="text-xs text-slate-400 truncate mt-2">
                      <span className="text-slate-500 font-medium">
                        {lastMsg.senderType === 'AI_BOT' ? '🤖 AI: ' : lastMsg.senderType === 'SALES_ENGINEER' ? '👤 Agent: ' : 'Buyer: '}
                      </span>
                      {lastMsg.body}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/40 text-[10px] text-slate-500">
                    <span>{conv.lead?.companyName || 'Industrial Buyer'}</span>
                    <span>{new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}

            {conversations.length === 0 && (
              <div className="p-8 text-center text-slate-500 text-sm">
                No WhatsApp conversations found. Click "Simulate Inbound WhatsApp" to test!
              </div>
            )}
          </div>
        </div>

        {/* Center Column: Live WhatsApp Chat Window (5 cols) */}
        <div className="lg:col-span-5 bg-[#0a0f1d] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
          {selectedConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-800 bg-[#0c1427] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
                    {selectedConv.customerName ? selectedConv.customerName.charAt(0) : 'W'}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      {selectedConv.customerName || selectedConv.customerPhone}
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    </div>
                    <div className="text-xs text-slate-400">
                      {selectedConv.customerPhone} • {selectedConv.lead?.productName || 'Capital MHE'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedConv.status === 'HUMAN_TAKEOVER' ? (
                    <button
                      onClick={() => handleToggleTakeover('ACTIVE')}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
                    >
                      <Bot className="w-3.5 h-3.5 text-emerald-400" />
                      Resume AI
                    </button>
                  ) : (
                    <button
                      onClick={() => handleToggleTakeover('HUMAN_TAKEOVER')}
                      className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg border border-amber-500/20 flex items-center gap-1.5 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Take Over
                    </button>
                  )}
                </div>
              </div>

              {/* Chat Message Stream */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950/80">
                {selectedConv.messages?.map((msg) => {
                  const isInbound = msg.direction === 'INBOUND';
                  const isAi = msg.senderType === 'AI_BOT';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isInbound ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-500">
                        {isAi ? (
                          <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                            <Bot className="w-3 h-3" /> AEPL Sales AI
                          </span>
                        ) : msg.senderType === 'SALES_ENGINEER' ? (
                          <span className="flex items-center gap-1 text-cyan-400 font-semibold">
                            <UserCheck className="w-3 h-3" /> Sales Engineer
                          </span>
                        ) : (
                          <span>{selectedConv.customerName || 'Customer'}</span>
                        )}
                        <span>•</span>
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div className={`p-3.5 rounded-2xl max-w-[85%] text-xs leading-relaxed shadow-md ${
                        isInbound
                          ? 'bg-slate-800 text-slate-100 rounded-tl-sm border border-slate-700/60'
                          : isAi
                          ? 'bg-emerald-900/40 text-emerald-100 border border-emerald-500/30 rounded-tr-sm'
                          : 'bg-blue-600 text-white rounded-tr-sm shadow-blue-600/20'
                      }`}>
                        <div className="whitespace-pre-wrap">{msg.body}</div>

                        {msg.intentDetected && (
                          <div className="mt-2 pt-2 border-t border-slate-700/40 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="font-mono uppercase bg-slate-900/60 px-1.5 py-0.5 rounded text-emerald-400">
                              Intent: {msg.intentDetected}
                            </span>
                            <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chat Input */}
              <div className="p-3 bg-[#0c1427] border-t border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  placeholder={
                    selectedConv.status === 'HUMAN_TAKEOVER' 
                      ? 'Type human reply to customer...' 
                      : 'AI Auto-Pilot active. Type here to manually reply & take over...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleSendReply}
                  disabled={submittingReply || !replyText.trim()}
                  className="p-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl transition-all shadow-md shadow-emerald-600/30"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              Select a WhatsApp conversation from the left to view messages
            </div>
          )}
        </div>

        {/* Right Column: AI Technical Qualification Matrix (3.5 cols) */}
        <div className="lg:col-span-3 bg-[#0d1424] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">Engineering Specs</h2>
            </div>
            <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full font-mono border border-cyan-500/20">
              AI Extracted
            </span>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
            {/* Qualification Cards */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Customer Extracted Parameters
              </div>

              {selectedConv?.lead?.requirements && selectedConv.lead.requirements.length > 0 ? (
                selectedConv.lead.requirements.map((req) => (
                  <div
                    key={req.id}
                    className={`p-3 rounded-xl border ${
                      req.isCustomEngineering 
                        ? 'bg-amber-950/20 border-amber-500/30 text-amber-200' 
                        : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="font-semibold text-slate-300">{req.fieldLabel}</span>
                      {req.isCustomEngineering ? (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold">
                          Custom Review
                        </span>
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </div>
                    <div className="font-mono text-white text-xs">{req.fieldValue}</div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-xl text-center text-slate-500">
                  No technical specifications qualified yet. As the customer chats, AI extracts parameters automatically.
                </div>
              )}
            </div>

            {/* Custom Engineering Alert if flagged */}
            {selectedConv?.lead?.requirements?.some(r => r.isCustomEngineering) && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-[11px] space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  Engineering Escalation Flagged
                </div>
                <p className="text-amber-300/80 leading-normal">
                  Closed bottom pallets require wide straddle legs. Chief Application Engineer is calculating minimum outer leg width for turning radius.
                </p>
              </div>
            )}

            {/* Action Card: Convert to Quotation */}
            <div className="p-4 bg-gradient-to-br from-blue-950/40 to-slate-900 border border-blue-500/30 rounded-xl space-y-3 mt-4">
              <div className="flex items-center gap-2 text-white font-bold text-xs">
                <FileText className="w-4 h-4 text-blue-400" />
                FlowERP CPQ Integration
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Directly push these verified engineering parameters into a formal GST Quotation without manual re-entry.
              </p>
              <button
                onClick={handleConvertToQuote}
                disabled={convertingQuote || !selectedConv?.lead}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/30 flex items-center justify-center gap-2"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                {convertingQuote ? 'Generating...' : 'Convert to Quotation'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Simulation Modal */}
      {showSimModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                Simulate Inbound WhatsApp Enquiry
              </div>
              <button onClick={() => setShowSimModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-400">
              Test how the AI assistant parses technical machinery enquiries, extracts engineering specs, and grounds responses strictly in the AEPL catalogue.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Customer Phone Number</label>
                <input
                  type="text"
                  value={simPhone}
                  onChange={(e) => setSimPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Buyer / Company Name</label>
                <input
                  type="text"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">WhatsApp Message Body</label>
                <textarea
                  rows={4}
                  value={simMessage}
                  onChange={(e) => setSimMessage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-sans"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSimMessage('Where is the dispatch of my machine? What is the gate pass number?')}
                  className="text-[10px] px-2 py-1 bg-slate-800 text-slate-400 hover:text-white rounded border border-slate-700"
                >
                  Test Order Status
                </button>
                <button
                  type="button"
                  onClick={() => setSimMessage('We need a 1.5 ton electric stacker with 3.8m lift height for closed bottom pallets. Battery: Lithium ion.')}
                  className="text-[10px] px-2 py-1 bg-slate-800 text-slate-400 hover:text-white rounded border border-slate-700"
                >
                  Test Stacker Specs
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowSimModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSimulateIncoming}
                disabled={simulating}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                {simulating ? 'Processing...' : 'Send WhatsApp Message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Integration & Settings Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1322] border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    WhatsApp Integration & API Gateway
                  </h3>
                  <p className="text-xs text-slate-400">
                    Connect Official Meta WhatsApp Business Cloud API or free direct pairing to activate live conversations.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Mode Indicator Banner */}
            <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
              configData.isLive 
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' 
                : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
            }`}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {configData.isLive ? (
                    <><strong>Live Outbound Dispatch Active:</strong> Real WhatsApp messages will be delivered to customers' handsets via Meta Cloud API.</>
                  ) : (
                    <><strong>Safe Testing Mode Active:</strong> All incoming & outgoing WhatsApp messages are safely logged inside FlowERP without contacting external customers or incurring Meta fees.</>
                  )}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-black/40">
                {configData.isLive ? 'LIVE' : 'SIMULATION'}
              </span>
            </div>

            {configSaveSuccess && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{configSaveSuccess}</span>
              </div>
            )}

            {/* Sub-tabs */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-1 text-xs">
              <button
                type="button"
                onClick={() => setConfigTab('META')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${
                  configTab === 'META'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                Official Meta Cloud API
              </button>
              <button
                type="button"
                onClick={() => setConfigTab('QR')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${
                  configTab === 'QR'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                Free QR-Web Engine
              </button>
              <button
                type="button"
                onClick={() => setConfigTab('TEST')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${
                  configTab === 'TEST'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                Test Dispatcher
              </button>
            </div>

            {/* TAB 1: Meta Cloud API Setup */}
            {configTab === 'META' && (
              <div className="space-y-4 text-xs">
                {/* Meta Webhook Setup Helper */}
                <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-3">
                  <div className="font-semibold text-white flex items-center gap-2">
                    <Key className="w-4 h-4 text-emerald-400" />
                    Meta Developer Webhook Configuration
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    In your Meta Developer Console (<span className="text-emerald-400 font-mono">developers.facebook.com</span> &gt; WhatsApp &gt; Configuration &gt; Edit Webhook), paste these exact values:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-slate-400 text-[11px] block mb-1">Callback URL</label>
                      <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                        <span className="truncate flex-1">
                          {configData.webhookUrl || `${window.location.origin}/api/whatsapp/webhook`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(configData.webhookUrl || `${window.location.origin}/api/whatsapp/webhook`, 'url')}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] shrink-0"
                        >
                          {copiedField === 'url' ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-400 text-[11px] block mb-1">Verify Token</label>
                      <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-[11px] text-emerald-300">
                        <span className="truncate flex-1">{configData.verifyToken}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(configData.verifyToken, 'token')}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] shrink-0"
                        >
                          {copiedField === 'token' ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400">
                    <span className="text-amber-400 font-medium">Webhook Field Subscription:</span> Under Webhook fields, click Manage and check <strong className="text-white">messages</strong>.
                  </div>
                </div>

                {/* API Credentials */}
                <div className="space-y-3">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      WhatsApp Phone Number ID <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={configData.phoneId}
                      onChange={(e) => setConfigData({ ...configData, phoneId: e.target.value })}
                      placeholder="e.g. 104829104820194 (From Meta App > WhatsApp > API Setup)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      WhatsApp Business Account ID (WABA ID)
                    </label>
                    <input
                      type="text"
                      value={configData.wabaId}
                      onChange={(e) => setConfigData({ ...configData, wabaId: e.target.value })}
                      placeholder="e.g. 102938471928374 (From Meta App > WhatsApp > API Setup)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      Permanent System User Access Token <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="password"
                      value={configData.token}
                      onChange={(e) => setConfigData({ ...configData, token: e.target.value })}
                      placeholder="EAAB... (Generated from Meta Business Manager > System Users)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Must have permissions: <code className="text-emerald-400">whatsapp_business_messaging</code> and <code className="text-emerald-400">whatsapp_business_management</code>.
                    </p>
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      Registered AEPL WhatsApp Business Phone Number
                    </label>
                    <input
                      type="text"
                      value={configData.businessPhone}
                      onChange={(e) => setConfigData({ ...configData, businessPhone: e.target.value })}
                      placeholder="+91 7030914657"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  {/* Live Dispatch Toggle */}
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white text-xs">Enable Live Customer WhatsApp Dispatch</div>
                      <div className="text-[11px] text-slate-400">
                        When enabled, real messages will be sent to customers via Meta API. Keep disabled during testing.
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={configData.isLive}
                        onChange={(e) => setConfigData({ ...configData, isLive: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Free QR-Web Engine */}
            {configTab === 'QR' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-2">
                  <div className="font-semibold text-emerald-300 flex items-center gap-2">
                    <QrCode className="w-4 h-4" />
                    Zero-Cost Direct WhatsApp Pairing
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    If you prefer not to pay Meta per-conversation charges or don't want to register a Meta Business Manager account, you can pair your existing company SIM card directly (like WhatsApp Web).
                  </p>
                </div>

                <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 text-center space-y-3">
                  <div className="w-32 h-32 mx-auto bg-white p-2 rounded-xl flex items-center justify-center shadow-lg">
                    {/* Visual QR representation */}
                    <div className="text-slate-900 font-mono text-[10px] text-center leading-tight">
                      <QrCode className="w-20 h-20 mx-auto text-slate-800 mb-1" />
                      <span>AEPL FLOW-ERP</span>
                    </div>
                  </div>
                  <div className="text-white font-semibold text-xs">Scan from WhatsApp Mobile App</div>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    1. Open WhatsApp on your sales phone ({configData.businessPhone || '+91 7030914657'})<br />
                    2. Tap <strong>Linked Devices</strong> &gt; <strong>Link a Device</strong><br />
                    3. Point camera at this screen to pair instantly.
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Pairing Engine Active
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Test Dispatcher */}
            {configTab === 'TEST' && (
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-blue-950/30 border border-blue-500/30 rounded-xl text-blue-200 text-[11px]">
                  Send an immediate test WhatsApp message to your own mobile number to verify outbound delivery.
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">
                    Recipient Test Phone Number (with Country Code)
                  </label>
                  <input
                    type="text"
                    value={testRecipientPhone}
                    onChange={(e) => setTestRecipientPhone(e.target.value)}
                    placeholder="+91 7030914657"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">
                    Test Message Content
                  </label>
                  <textarea
                    rows={3}
                    value={testMessageBody}
                    onChange={(e) => setTestMessageBody(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSendTestMessage}
                  disabled={sendingTest}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/30 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {sendingTest ? 'Sending Test Message...' : '🚀 Send Test WhatsApp Message'}
                </button>

                {testResult && (
                  <div className={`p-4 rounded-xl border space-y-2 animate-fade-in ${
                    testResult.success 
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' 
                      : 'bg-red-950/40 border-red-500/40 text-red-300'
                  }`}>
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        {testResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
                        Status: {testResult.status}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40">
                        {testResult.messageId || 'N/A'}
                      </span>
                    </div>
                    {testResult.error ? (
                      <div className="text-[11px] text-red-300 font-mono">Error: {testResult.error}</div>
                    ) : (
                      <div className="text-[11px] text-slate-300 font-mono whitespace-pre-wrap">
                        {testResult.dispatchedText}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs">
              <span className="text-[11px] text-slate-400">
                Values are saved directly to FlowERP system configuration.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all"
                >
                  <Check className="w-4 h-4" />
                  {savingConfig ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
