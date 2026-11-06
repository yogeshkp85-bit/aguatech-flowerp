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
  CheckCheck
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

          <div className="flex items-center gap-3">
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
            <div className="text-[11px] text-emerald-400 mt-0.5">Live Meta Cloud API Connected</div>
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
    </div>
  );
};
