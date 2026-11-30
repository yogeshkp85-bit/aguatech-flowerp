import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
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
  Check,
  Users,
  Wrench,
  CreditCard,
  User,
  Smartphone,
  ChevronDown,
  ArrowRightLeft,
  Building2,
  Edit2
} from 'lucide-react';
import { WhatsAppConversation, WhatsAppMessage, LeadTechnicalRequirement, WhatsAppChannel } from '../types';
import { useAuth } from '../context/AuthContext';

export const WhatsAppAiView: React.FC = () => {
  const { currentUser, isSupervising, users } = useAuth();
  const isAdmin = currentUser?.role === 'ADMIN';
  const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [selectedConv, setSelectedConv] = useState<WhatsAppConversation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [replyText, setReplyText] = useState<string>('');
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);
  const [convertingQuote, setConvertingQuote] = useState<boolean>(false);
  const [quoteSuccessMsg, setQuoteSuccessMsg] = useState<string | null>(null);

  // Multi-Channel & Department State
  const [channels, setChannels] = useState<WhatsAppChannel[]>([]);
  const [centralChannel, setCentralChannel] = useState<WhatsAppChannel | null>(null);
  const [deptSummary, setDeptSummary] = useState<Record<string, number>>({
    ALL: 0,
    SALES: 0,
    SERVICE: 0,
    ACCOUNTS: 0,
    MANAGEMENT: 0
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedStaffFilter, setSelectedStaffFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Reassignment Modal State
  const [showReassignModal, setShowReassignModal] = useState<boolean>(false);
  const [reassignTargetUserId, setReassignTargetUserId] = useState<string>('');
  const [reassignDept, setReassignDept] = useState<string>('SALES');
  const [reassigning, setReassigning] = useState<boolean>(false);

  // CRM Leads Sync State & AI Presets
  const [isSyncingLeads, setIsSyncingLeads] = useState<boolean>(false);
  const [syncResultMsg, setSyncResultMsg] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<string>('INQUIRY');

  // WhatsApp Configuration Modal state
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [configTab, setConfigTab] = useState<'CHANNELS' | 'QR' | 'DIRECT' | 'META' | 'TEST'>('CHANNELS');
  const [selectedDeviceToPair, setSelectedDeviceToPair] = useState<string>('CENTRAL_GATEWAY');
  const [editingPhoneUserId, setEditingPhoneUserId] = useState<string | null>(null);
  const [editPhoneValue, setEditPhoneValue] = useState<string>('');
  const [pairSuccessNotice, setPairSuccessNotice] = useState<string | null>(null);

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
    monthlyLimit?: number;
    currentMonthCount?: number;
    quotaRemaining?: number;
    monthLabel?: string;
    isQuotaExceeded?: boolean;
    autoFallbackToWeb?: boolean;
  }>({
    provider: 'META_CLOUD_API',
    phoneId: '',
    wabaId: '',
    token: '',
    verifyToken: 'aepl_flowerp_wa_2026',
    businessPhone: '+91-7030914657',
    isLive: false,
    webhookUrl: '',
    status: 'SAFE_SIMULATION_ACTIVE',
    monthlyLimit: 1000,
    currentMonthCount: 0,
    quotaRemaining: 1000,
    monthLabel: 'Current Month',
    isQuotaExceeded: false,
    autoFallbackToWeb: true
  });
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [configSaveSuccess, setConfigSaveSuccess] = useState<string | null>(null);

  // Multi-Channel Test WhatsApp message state
  const [testSenderChannelId, setTestSenderChannelId] = useState<string>('CENTRAL_GATEWAY');
  const [testRecipientPhone, setTestRecipientPhone] = useState<string>('+91 7030914657');
  const [testMessageBody, setTestMessageBody] = useState<string>(
    '🧪 Verified Multi-Channel WhatsApp test dispatch from Aguatech FlowERP. Channel line is active!'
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
    fetchChannels();
    fetchWhatsAppConfig();
  }, []);

  // Isolate ALL non-ADMIN roles (including SALES and MANAGER) strictly to their own assigned threads
  useEffect(() => {
    if (!currentUser) return;
    // Clear active workspace selection on user switch so no prior user's thread flashes
    setConversations([]);
    setSelectedConvId(null);
    setSelectedConv(null);
    setReplyText('');

    if (currentUser.role !== 'ADMIN') {
      setSelectedStaffFilter(currentUser.id);
      setSelectedDepartment(
        currentUser.department === 'SERVICE'
          ? 'SERVICE'
          : currentUser.department === 'ACCOUNTS'
            ? 'ACCOUNTS'
            : 'SALES'
      );
      setSelectedDeviceToPair(currentUser.id);
      setTestSenderChannelId(currentUser.id);
      if (currentUser.phone || currentUser.whatsappPhone) {
        setTestRecipientPhone(currentUser.whatsappPhone || currentUser.phone || '+91-7030914657');
      }
    } else {
      setSelectedStaffFilter('ALL');
      setSelectedDepartment('ALL');
      setSelectedDeviceToPair('CENTRAL_GATEWAY');
      setTestSenderChannelId('CENTRAL_GATEWAY');
    }
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (!currentUser) return;
    fetchConversations();
  }, [selectedDepartment, selectedStaffFilter, searchQuery, currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (selectedConvId) {
      fetchConversationDetails(selectedConvId);
    }
  }, [selectedConvId]);

  const fetchChannels = async () => {
    try {
      const res = await axios.get('/api/whatsapp/channels');
      setChannels(res.data.channels || []);
      setCentralChannel(res.data.central || null);
      if (res.data.departmentSummary) {
        setDeptSummary(res.data.departmentSummary);
      }
    } catch (err) {
      console.error('Failed to load WhatsApp channels:', err);
    }
  };

  const fetchConversations = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const params: any = {};
      if (currentUser.role !== 'ADMIN') {
        // Strict salesperson/manager isolation: NEVER fetch other reps' conversations
        params.assignedUserId = currentUser.id;
      } else {
        if (selectedDepartment !== 'ALL') params.department = selectedDepartment;
        if (selectedStaffFilter !== 'ALL') params.assignedUserId = selectedStaffFilter;
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await axios.get('/api/whatsapp/conversations', { params });
      let list: WhatsAppConversation[] = Array.isArray(res.data) ? res.data : [];

      if (currentUser.role !== 'ADMIN') {
        list = list.filter((conv: any) => {
          const leadOwner = conv.lead?.assignedUser;
          const ownerId = leadOwner?.id || conv.lead?.assignedUserId || conv.assignedUserId;
          if (ownerId) return ownerId === currentUser.id;
          const ownerName = leadOwner?.name || conv.lead?.assignedTo || conv.assignedUserName;
          return ownerName === currentUser.name;
        });
      }

      setConversations(list);
      if (list.length > 0 && (!selectedConvId || !list.some((c: any) => c.id === selectedConvId))) {
        setSelectedConvId(list[0].id);
      } else if (list.length === 0) {
        setSelectedConvId(null);
        setSelectedConv(null);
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
      const convData = res.data;
      if (currentUser && currentUser.role !== 'ADMIN') {
        const leadOwner = convData.lead?.assignedUser;
        const ownerId = leadOwner?.id || convData.lead?.assignedUserId || convData.assignedUserId;
        const ownerName = leadOwner?.name || convData.lead?.assignedTo || convData.assignedUserName;
        const isOwnedByMe = ownerId ? ownerId === currentUser.id : ownerName === currentUser.name;
        if (!isOwnedByMe) {
          setSelectedConv(null);
          return;
        }
      }
      setSelectedConv(convData);
      // Auto-populate system-generated enquiry reply message into composer
      if (convData.firstResponsePackage?.whatsAppText) {
        setReplyText(convData.firstResponsePackage.whatsAppText);
        setActivePreset('INQUIRY');
      } else {
        const lastAiMsg = convData.messages?.filter((m: any) => m.senderType === 'AI_BOT' || m.aiGenerated).pop();
        if (lastAiMsg?.body) {
          setReplyText(lastAiMsg.body);
          setActivePreset('INQUIRY');
        }
      }
    } catch (err) {
      console.error('Failed to fetch conversation details:', err);
    }
  };

  const handleSyncCrmLeads = async () => {
    try {
      setIsSyncingLeads(true);
      const res = await axios.post('/api/whatsapp/sync-crm-leads', {
        limit: 250,
        assignedUserId: currentUser?.role !== 'ADMIN' ? currentUser?.id : undefined
      });
      setSyncResultMsg(`✓ ${res.data.message || 'Synced CRM marketplace leads into WhatsApp Console!'}`);
      setTimeout(() => setSyncResultMsg(null), 7000);
      await fetchConversations();
      await fetchChannels();
    } catch (err: any) {
      alert('Failed to sync CRM leads: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSyncingLeads(false);
    }
  };

  const getCleanWhatsAppPhone = (phone?: string | null) => {
    if (!phone) return '';
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length === 10) return '91' + digits;
    if (digits.length === 11 && digits.startsWith('0')) return '91' + digits.slice(1);
    return digits;
  };

  const getWhatsAppWebUrl = (phone?: string | null, text?: string) => {
    const cleanPhone = getCleanWhatsAppPhone(phone);
    if (!cleanPhone) return 'https://web.whatsapp.com';
    const msg = text !== undefined ? text : replyText;
    return `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(msg.trim())}`;
  };

  const getWhatsAppAppUrl = (phone?: string | null, text?: string) => {
    const cleanPhone = getCleanWhatsAppPhone(phone);
    if (!cleanPhone) return 'https://wa.me';
    const msg = text !== undefined ? text : replyText;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg.trim())}`;
  };

  const resolveAssignedRep = (conv?: WhatsAppConversation | null) => {
    if (!conv) {
      return {
        name: currentUser?.name || 'Sales Engineering Team',
        phone: currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657',
        designation: currentUser?.designation || 'Sales Engineer (Material Handling Equipment)',
        email: currentUser?.email || 'marketing@aguatech.in'
      };
    }
    const leadUser = (conv.lead as any)?.assignedUser;
    const targetId = leadUser?.id || conv.lead?.assignedUserId || conv.assignedUserId;
    const channelUser = targetId ? channels.find(c => c.id === targetId) : undefined;
    const systemUser = targetId
      ? users.find(u => u.id === targetId)
      : users.find(u => u.name === conv.assignedUserName);

    const name = leadUser?.name || channelUser?.name || systemUser?.name || conv.assignedUserName || currentUser?.name || 'Sales Engineering Team';
    const phone = leadUser?.whatsappPhone || leadUser?.phone || channelUser?.whatsappPhone || channelUser?.phone || systemUser?.whatsappPhone || systemUser?.phone || conv.channelNumber || currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657';
    const designation = leadUser?.designation || channelUser?.designation || systemUser?.designation || currentUser?.designation || 'Sales Engineer (Material Handling Equipment)';
    const email = leadUser?.email || channelUser?.email || systemUser?.email || currentUser?.email || 'marketing@aguatech.in';

    return { name, phone, designation, email };
  };

  const handleTakeOverAndReassignToMe = async () => {
    if (!selectedConvId || !currentUser) return;
    if (currentUser.role !== 'ADMIN') {
      alert('Permission denied: Only a System Admin can reassign another staff member\'s lead to themselves.');
      return;
    }
    try {
      setReassigning(true);
      await axios.post(`/api/whatsapp/conversations/${selectedConvId}/reassign`, {
        assignedUserId: currentUser.id,
        assignedUserName: currentUser.name,
        department: currentUser.department || 'SALES',
        channelNumber: currentUser.whatsappPhone || currentUser.phone || '+91-7030914657',
        reassignedByUserId: currentUser.id,
        reassignedByName: currentUser.name,
        reassignedByRole: currentUser.role
      });
      await fetchConversationDetails(selectedConvId);
      await fetchConversations();
      await fetchChannels();
      setQuoteSuccessMsg(`✓ Successfully reassigned thread to you (${currentUser.name}). Signature & WhatsApp Web updated.`);
      setTimeout(() => setQuoteSuccessMsg(null), 5000);
    } catch (err: any) {
      alert('Failed to reassign: ' + (err.response?.data?.error || err.message));
    } finally {
      setReassigning(false);
    }
  };

  const applyPreset = (presetKey: string) => {
    if (!selectedConv) return;
    setActivePreset(presetKey);
    const buyer = selectedConv.customerName || 'Valued Client';
    const product = selectedConv.lead?.productName || 'Material Handling Equipment';
    const rep = resolveAssignedRep(selectedConv);
    const repName = rep.name;
    const repPhone = rep.phone;
    const repDesignation = rep.designation;
    const repEmail = rep.email;

    if (presetKey === 'INQUIRY') {
      if ((selectedConv as any).firstResponsePackage?.whatsAppText) {
        setReplyText((selectedConv as any).firstResponsePackage.whatsAppText);
        return;
      }
      const aiMsg = selectedConv.messages?.filter((m: any) => m.senderType === 'AI_BOT' || m.aiGenerated).pop();
      if (aiMsg?.body) {
        setReplyText(aiMsg.body);
        return;
      }
    }

    if (presetKey === 'CATALOG_2026') {
      setReplyText(
`*AGUATECH ENGINEERS PVT. LTD.*
_Authorized Dealer: DINGLI (Access Platforms) | Authorized Distributor: STAKON (Stackers & BOPT)_
ISO 9001:2015 Certified | 125% Load Tested (Wagholi, Pune)

Dear *${buyer}*,

Greetings from Aguatech Engineers Pvt. Ltd.!
This is *${repName}* (${repDesignation}) following up regarding your machinery inquiry for *${product}*.

As we enter 2026, we are pleased to introduce our expanded MHE & Access equipment portfolio:
• *DINGLI AWP:* Brand New 2026 Scissor & Boom Lifts (8m–40m)
• *STAKON MHE:* Full Electric Walkie & Stand-on Stackers, BOPT
• *In-House AEPL:* Goods Lifts (up to 24m), Hydraulic Scissor Tables, Dock Levellers, Pallet Trucks, and Industrial Cranes

📁 *Verified Digital Catalogs & Portals:*
• Complete 2026 Catalog: https://aguatech-flowerp.pages.dev/catalogs/aguatech-master-catalog-2026.pdf
• Corporate Website: https://www.aguatech.in/
• IndiaMART TrustSEAL: https://www.indiamart.com/aguatechengineers/
• TradeIndia Showcase: https://www.tradeindia.com/Seller-17217043-AGUATECH-ENGINEERS-PRIVATE-LIMITED/

📲 *Connect & Follow Us Online:*
• Instagram: https://www.instagram.com/team_aepl/
• LinkedIn: https://www.linkedin.com/company/aguatech-engineers-pvt-ltd/
• Facebook: https://www.facebook.com/aguatechengineers

Whether you have upcoming expansion, replacement, or maintenance requirements, we would be delighted to assist. You can reach me directly on this number (*${repPhone}*).

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*AGUATECH ENGINEERS PVT. LTD.*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail} | marketing@aguatech.in
Works: Wagholi, Pune | Website: https://www.aguatech.in/`
      );
      return;
    }

    if (presetKey === 'QUOTE_FOLLOWUP') {
      setReplyText(
`*AGUATECH ENGINEERS PVT. LTD.*

Dear *${buyer}*,

Greetings from Aguatech Engineers Pvt. Ltd.!
Following up regarding the engineering quotation and technical datasheet prepared for *${product}*.

Kindly review the proposal and let us know if you require any technical modifications, drawings, or an on-site technical inspection by our Pune works team.

Thanks & Best Regards,
*${repName}* • ${repDesignation}
*AGUATECH ENGINEERS PVT. LTD.*
Direct Mobile / WhatsApp: *${repPhone}*
Email: ${repEmail} | marketing@aguatech.in`
      );
      return;
    }

    if (presetKey === 'SHORT_INTRO') {
      setReplyText(
`Dear *${buyer}*, greetings from Aguatech Engineers Pvt. Ltd., Pune. We received your inquiry regarding *${product}*. I am *${repName}*, your assigned sales engineer. Please share your required load capacity and platform size so I can send our technical catalog and best budgetary offer immediately. Direct WhatsApp: *${repPhone}*`
      );
      return;
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedConvId) return;
    try {
      setSubmittingReply(true);
      const rep = resolveAssignedRep(selectedConv);

      await axios.post(`/api/whatsapp/conversations/${selectedConvId}/reply`, {
        body: replyText,
        senderName: rep.name,
        senderType: selectedConv?.department === 'SERVICE' ? 'SERVICE_ENGINEER' : selectedConv?.department === 'ACCOUNTS' ? 'ACCOUNTS_OFFICER' : 'SALES_ENGINEER',
        channelNumber: rep.phone
      });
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
      await fetchChannels();
    } catch (err: any) {
      alert(`Failed to save WhatsApp configuration: ${err.response?.data?.error || err.message}`);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleUpdateChannelPhone = async (userId: string) => {
    if (!editPhoneValue.trim()) return;
    try {
      await axios.post(`/api/whatsapp/channels/${userId}/update`, {
        whatsappPhone: editPhoneValue.trim(),
        whatsappStatus: 'CONNECTED'
      });
      setEditingPhoneUserId(null);
      setEditPhoneValue('');
      await fetchChannels();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update channel phone');
    }
  };

  const handlePairDevice = (channelId: string) => {
    setSelectedDeviceToPair(channelId);
    setConfigTab('QR');
  };

  const handleSimulatePairComplete = () => {
    setPairSuccessNotice('Device successfully paired with FlowERP WhatsApp Gateway! QR sync active.');
    setTimeout(() => setPairSuccessNotice(null), 4000);
  };

  const handleSendTestMessage = async () => {
    if (!testRecipientPhone.trim()) {
      alert('Please enter a recipient phone number.');
      return;
    }
    try {
      setSendingTest(true);
      setTestResult(null);
      const res = await axios.post(`/api/whatsapp/channels/${testSenderChannelId}/test`, {
        recipientPhone: testRecipientPhone.trim(),
        testText: testMessageBody.trim()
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

  const handleReassignConversation = async () => {
    if (!selectedConvId) return;
    if (currentUser && currentUser.role !== 'ADMIN' && (!reassignTargetUserId || reassignTargetUserId === currentUser.id)) {
      alert('Please select another staff member to hand off your lead.');
      return;
    }
    try {
      setReassigning(true);
      const targetUser = channels.find(c => c.id === reassignTargetUserId);
      await axios.post(`/api/whatsapp/conversations/${selectedConvId}/reassign`, {
        assignedUserId: targetUser ? targetUser.id : null,
        assignedUserName: targetUser ? targetUser.name : 'Sales Engineering Team',
        department: reassignDept,
        channelNumber: targetUser?.whatsappPhone || targetUser?.phone || '+91-7030914657',
        reassignedByUserId: currentUser?.id,
        reassignedByName: currentUser?.name,
        reassignedByRole: currentUser?.role
      });
      setShowReassignModal(false);
      await fetchConversationDetails(selectedConvId);
      await fetchConversations();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to reassign conversation');
    } finally {
      setReassigning(false);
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
        text: simMessage,
        assignedUserId: !isAdmin ? currentUser?.id : undefined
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

  // Helper to resolve currently selected device to pair
  const activePairingTarget = selectedDeviceToPair === 'CENTRAL_GATEWAY'
    ? centralChannel || { name: 'Central AI Gateway SIM', whatsappPhone: '+91-7030914657', designation: 'Company Line' }
    : channels.find(c => c.id === selectedDeviceToPair) || { name: 'Staff Member', whatsappPhone: '+91-7030914657', designation: 'Staff' };

  return (
    <div className="p-6 space-y-6 max-w-[1650px] mx-auto">
      {/* Top Banner: Native Multi-User & Multi-Channel WhatsApp Gateway */}
      <div className="bg-gradient-to-r from-emerald-950/70 via-slate-900 to-blue-950/60 border border-emerald-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Multi-User Omnichannel WhatsApp Gateway
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Dedicated Sales, Service & Accounts Lines
              </span>
              {isAdmin ? (
                <span className="text-xs text-slate-400 font-mono">Central Line: {configData.businessPhone || '+91-7030914657'}</span>
              ) : (
                <span className="text-xs text-emerald-300 font-mono">My Direct Line ({currentUser?.name}): {currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657'}</span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Free Meta Quota: {configData.currentMonthCount || 0}/{configData.monthlyLimit || 1000} ({configData.quotaRemaining ?? 1000} Free Remaining)
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
              WhatsApp Business Omnichannel & Staff Dispatch Console
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              Every staff member operates on their <span className="text-emerald-400 font-semibold">dedicated WhatsApp channel</span> with personalized business signatures. Sales Engineers follow up on quotations, Customer Service coordinates breakdown site visits & AMC preventive maintenance, Accounts sends payment reminders & GST invoices, while Admin maintains full supervisor visibility.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleSyncCrmLeads}
              disabled={isSyncingLeads}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all hover:scale-105"
              title="Fetch all verified marketplace phone numbers & inquiries from CRM into WhatsApp Console"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingLeads ? 'animate-spin' : ''}`} />
              <span>{isSyncingLeads ? 'Syncing...' : '🔄 Sync CRM Leads to WhatsApp'}</span>
            </button>

            <a
              href="https://web.whatsapp.com"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all hover:scale-105"
              title="Launch official WhatsApp Web in a new tab"
            >
              <ExternalLink className="w-4 h-4" />
              <span>💬 Open WhatsApp Web</span>
            </a>

            <button
              onClick={() => {
                fetchChannels();
                fetchWhatsAppConfig();
                if (!isAdmin && currentUser) {
                  setSelectedDeviceToPair(currentUser.id);
                  setTestSenderChannelId(currentUser.id);
                  setConfigTab('QR');
                } else {
                  setConfigTab('DIRECT');
                }
                setShowConfigModal(true);
              }}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold border border-slate-700 shadow-lg flex items-center gap-2 transition-all hover:border-emerald-500/50"
            >
              <Users className="w-4 h-4 text-emerald-400" />
              {isAdmin ? (
                <>
                  <span>📱 Staff Channels & Lines</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                    {channels.length + 1} Lines
                  </span>
                </>
              ) : (
                <span>📱 My WhatsApp Line</span>
              )}
            </button>

            <button
              onClick={() => setShowSimModal(true)}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 flex items-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Simulate Inbound WhatsApp
            </button>

            <button
              onClick={() => {
                fetchConversations();
                fetchChannels();
              }}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Omnichannel Department Metrics (Admin Only) */}
        {isAdmin && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800/80">
          <div
            onClick={() => {
              setSelectedDepartment('ALL');
              setSelectedStaffFilter('ALL');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedDepartment === 'ALL'
              ? 'bg-emerald-950/40 border-emerald-500/50 ring-1 ring-emerald-500/30'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Omnichannel Master (Admin)</span>
              <Users className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-white mt-1">{deptSummary.ALL || conversations.length} Threads</div>
            <div className="text-[11px] text-emerald-400 mt-0.5">All Staff & Channels Audited</div>
          </div>

          <div
            onClick={() => {
              setSelectedDepartment('SALES');
              setSelectedStaffFilter('ALL');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedDepartment === 'SALES'
              ? 'bg-blue-950/40 border-blue-500/50 ring-1 ring-blue-500/30'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Sales Follow-up Channels</span>
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-xl font-bold text-blue-400 mt-1">{deptSummary.SALES || 0} Threads</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Amit, Pooja, Suresh, Yogiraj, Pratiksha</div>
          </div>

          <div
            onClick={() => {
              setSelectedDepartment('SERVICE');
              setSelectedStaffFilter('ALL');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedDepartment === 'SERVICE'
              ? 'bg-amber-950/40 border-amber-500/50 ring-1 ring-amber-500/30'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Service & AMC Helpline</span>
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400 mt-1">{deptSummary.SERVICE || 0} Threads</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Ganesh Shinde (+91-9822301766)</div>
          </div>

          <div
            onClick={() => {
              setSelectedDepartment('ACCOUNTS');
              setSelectedStaffFilter('ALL');
            }}
            className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedDepartment === 'ACCOUNTS'
              ? 'bg-purple-950/40 border-purple-500/50 ring-1 ring-purple-500/30'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Accounts & Recovery Desk</span>
              <CreditCard className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="text-xl font-bold text-purple-400 mt-1">{deptSummary.ACCOUNTS || 0} Threads</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Sneha Joshi (+91-9822301763)</div>
          </div>
        </div>
        )}
      </div>

      {syncResultMsg && (
        <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-between text-blue-300 text-sm animate-fade-in shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0" />
            <span>{syncResultMsg}</span>
          </div>
          <span className="text-xs font-mono bg-blue-500/20 px-2.5 py-1 rounded text-blue-300 border border-blue-500/30 font-semibold">Live Threads Updated</span>
        </div>
      )}

      {quoteSuccessMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-emerald-400 text-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{quoteSuccessMsg}</span>
          </div>
          <span className="text-xs font-mono bg-emerald-500/20 px-2 py-1 rounded">Viewable in Sales Module</span>
        </div>
      )}

      {/* DEPARTMENT & SALESPERSON FILTER BAR */}
      <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Department Selector (Admin) vs Dedicated Rep Scope (Non-Admin) */}
        {isAdmin ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5 mr-1">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            Filter Channel:
          </span>
          {[
            { id: 'ALL', label: '🌐 All Departments (Admin)', count: deptSummary.ALL },
            { id: 'SALES', label: '💼 Sales Team', count: deptSummary.SALES },
            { id: 'SERVICE', label: '🔧 Service & AMC', count: deptSummary.SERVICE },
            { id: 'ACCOUNTS', label: '💳 Accounts & Recovery', count: deptSummary.ACCOUNTS }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setSelectedDepartment(tab.id);
                setSelectedStaffFilter('ALL');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${selectedDepartment === tab.id
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${selectedDepartment === tab.id ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-800 text-slate-400'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
        ) : (
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Dedicated Representative Desk — Isolated strictly to enquiries assigned to <strong className="text-white">{currentUser?.name}</strong>
          </span>
        </div>
        )}

        {/* Staff Specific Dropdown Filter & Search */}
        <div className="flex items-center gap-3 flex-1 justify-end max-w-xl">
          {!isAdmin && currentUser ? (
            <div className="px-3 py-1.5 rounded-lg bg-blue-950/70 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Showing My Threads ({currentUser.name})</span>
            </div>
          ) : (selectedDepartment === 'SALES' || selectedDepartment === 'ALL') ? (
            <div className="relative min-w-[200px]">
              <select
                value={selectedStaffFilter}
                onChange={(e) => setSelectedStaffFilter(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">👤 All Sales Engineers {isSupervising ? '(Supervision Mode)' : ''}</option>
                {currentUser && (
                  <option value={currentUser.id} className="text-cyan-400 font-bold">
                    ⭐ My Assigned Threads ({currentUser.name})
                  </option>
                )}
                {channels.filter(c => c.department === 'SALES' || c.role === 'SALES' || c.role === 'MANAGER').map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.whatsappPhone || u.phone})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search lead name, company, phone (+91-9618528786)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main 3-Column Work Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[680px]">
        {/* Left Column: Conversation List (4 cols) */}
        <div className="lg:col-span-4 bg-[#0d1424] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Live Customer Threads</h2>
            </div>
            <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 rounded-full font-mono">
              {conversations.length} Active
            </span>
          </div>

          <div className="divide-y divide-slate-800/60 overflow-y-auto flex-1 max-h-[720px]">
            {conversations.map((conv) => {
              const isSelected = conv.id === selectedConvId;
              const lastMsg = conv.messages && conv.messages.length > 0 ? conv.messages[0] : null;
              const cardRep = resolveAssignedRep(conv);

              // Channel and department color badges
              const isService = conv.department === 'SERVICE';
              const isAccounts = conv.department === 'ACCOUNTS';
              const isSales = !isService && !isAccounts;

              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`p-4 cursor-pointer transition-all ${isSelected
                      ? 'bg-slate-800/90 border-l-4 border-emerald-500'
                      : 'hover:bg-slate-800/40'
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate flex items-center gap-2">
                        {conv.customerName || conv.customerPhone}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-500" />
                        <span className="font-mono">{conv.customerPhone}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`https://wa.me/${conv.customerPhone?.replace(/\D/g, '')}?text=${encodeURIComponent(`Dear ${conv.customerName || 'Customer'}, this is ${cardRep.name} from Aguatech Engineers regarding your inquiry for ${conv.lead?.productName || 'Material Handling Equipment'}.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-[10px] flex items-center gap-1 transition-all border border-emerald-500/40 shadow-sm"
                          title="Open WhatsApp chat immediately"
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                          <span>WhatsApp</span>
                        </a>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border shrink-0 ${conv.status === 'HUMAN_TAKEOVER'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : conv.status === 'RESOLVED'
                              ? 'bg-slate-800 text-slate-400 border-slate-700'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                          {conv.status === 'HUMAN_TAKEOVER' ? 'Agent Live' : 'AI Active'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Channel / Staff Badge */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${
                      isService
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : isAccounts
                          ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                          : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                    }`}>
                      {isService ? <Wrench className="w-3 h-3" /> : isAccounts ? <CreditCard className="w-3 h-3" /> : <User className="w-3 h-3" />}
                      <span>{cardRep.name || (isService ? 'Service Desk' : isAccounts ? 'Accounts Desk' : 'Sales Team')}</span>
                    </span>
                    {cardRep.phone && (
                      <span className="text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                        Line: {cardRep.phone}
                      </span>
                    )}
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
              <div className="p-8 text-center text-slate-500 text-sm space-y-3">
                <p>No WhatsApp conversations match this filter.</p>
                <button
                  type="button"
                  onClick={handleSyncCrmLeads}
                  disabled={isSyncingLeads}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLeads ? 'animate-spin' : ''}`} />
                  <span>Sync Marketplace Leads Now</span>
                </button>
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
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-emerald-400">{selectedConv.customerPhone}</span>
                      <span>•</span>
                      <span className="text-slate-300 font-medium">
                        Rep: {resolveAssignedRep(selectedConv).name} ({resolveAssignedRep(selectedConv).phone})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={getWhatsAppWebUrl(selectedConv.customerPhone, replyText)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30 hover:scale-105"
                    title="Open chat directly in WhatsApp Web in a new browser tab with pre-filled message"
                  >
                    <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>🌐 Open in WhatsApp Web</span>
                  </a>

                  <a
                    href={getWhatsAppAppUrl(selectedConv.customerPhone, replyText)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1 transition-colors"
                    title="Universal mobile / wa.me link"
                  >
                    <span>📱 Mobile</span>
                  </a>

                  {(() => {
                    const isSysAdmin = currentUser?.role === 'ADMIN';
                    const isOwnThread = Boolean(
                      currentUser && (
                        selectedConv.assignedUserId === currentUser.id ||
                        (selectedConv.assignedUserName && selectedConv.assignedUserName.trim().toLowerCase() === (currentUser.name || '').trim().toLowerCase())
                      )
                    );
                    const canReassignConv = isSysAdmin || isOwnThread;
                    if (!canReassignConv) {
                      return (
                        <span
                          className="px-2 py-1.5 bg-slate-900/70 text-slate-500 text-xs font-medium rounded-lg border border-slate-800 flex items-center gap-1.5 cursor-not-allowed"
                          title="Locked: Only System Admin or the assigned owner can reassign this lead"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-slate-600" />
                          <span>Locked</span>
                        </span>
                      );
                    }
                    return (
                      <button
                        onClick={() => {
                          const defaultTarget = isSysAdmin
                            ? (selectedConv.assignedUserId || '')
                            : (channels.find((c) => c.id !== currentUser?.id)?.id || '');
                          setReassignTargetUserId(defaultTarget);
                          setReassignDept(selectedConv.department || 'SALES');
                          setShowReassignModal(true);
                        }}
                        className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
                        title={isSysAdmin ? 'System Admin: Reassign to any staff member' : 'Hand off your lead to another staff member'}
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
                        <span>Reassign</span>
                      </button>
                    );
                  })()}

                  {selectedConv.status === 'HUMAN_TAKEOVER' ? (
                    <button
                      onClick={() => handleToggleTakeover('ACTIVE')}
                      className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
                    >
                      <Bot className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Resume AI</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleToggleTakeover('HUMAN_TAKEOVER')}
                      className="px-2 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg border border-amber-500/20 flex items-center gap-1.5 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Take Over</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Supervisor Watch & Reassign Alert Bar */}
              {currentUser && selectedConv.assignedUserId && selectedConv.assignedUserId !== currentUser.id && (
                <div className="bg-amber-950/70 border-b border-amber-500/40 px-4 py-2 flex items-center justify-between text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      Viewing thread assigned to <strong>{selectedConv.assignedUserName || 'Another Representative'}</strong>. Outgoing signatures reflect their credentials.
                    </span>
                  </div>
                  {currentUser.role === 'ADMIN' ? (
                    <button
                      onClick={handleTakeOverAndReassignToMe}
                      disabled={reassigning}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                      title={`System Admin: Reassign this inquiry and thread to yourself (${currentUser.name})`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>👉 Reassign to Me ({currentUser.name})</span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900/80 border border-amber-500/30 text-amber-300 shrink-0">
                      Only Admin / Owner Can Reassign
                    </span>
                  )}
                </div>
              )}

              {/* Chat Message Stream */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950/80 max-h-[520px]">
                {selectedConv.messages?.map((msg) => {
                  const isInbound = msg.direction === 'INBOUND';
                  const isAi = msg.senderType === 'AI_BOT' || msg.aiGenerated;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isInbound ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-500">
                        {isAi ? (
                          <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                            <Bot className="w-3 h-3" /> AEPL Sales AI (System Draft)
                          </span>
                        ) : msg.senderType === 'SALES_ENGINEER' ? (
                          <span className="flex items-center gap-1 text-cyan-400 font-semibold">
                            <UserCheck className="w-3 h-3" /> {selectedConv.assignedUserName || 'Sales Engineer'}
                          </span>
                        ) : msg.senderType === 'SERVICE_ENGINEER' ? (
                          <span className="flex items-center gap-1 text-amber-400 font-semibold">
                            <Wrench className="w-3 h-3" /> Service Desk
                          </span>
                        ) : msg.senderType === 'ACCOUNTS_OFFICER' ? (
                          <span className="flex items-center gap-1 text-purple-400 font-semibold">
                            <CreditCard className="w-3 h-3" /> Accounts Desk
                          </span>
                        ) : (
                          <span>{selectedConv.customerName || 'Customer'}</span>
                        )}
                        <span>•</span>
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div className={`p-3.5 rounded-2xl max-w-[88%] text-xs leading-relaxed shadow-md ${isInbound
                          ? 'bg-slate-800 text-slate-100 rounded-tl-sm border border-slate-700/60'
                          : isAi
                            ? 'bg-emerald-950/40 text-emerald-100 border border-emerald-500/30 rounded-tr-sm'
                            : 'bg-blue-600 text-white rounded-tr-sm shadow-blue-600/20'
                        }`}>
                        <div className="whitespace-pre-wrap">{msg.body}</div>

                        {/* If AI-generated message, provide 1-click Open in WhatsApp Web directly on the bubble */}
                        {isAi && (
                          <div className="mt-2.5 pt-2 border-t border-emerald-500/20 flex items-center justify-between gap-2 flex-wrap text-[10px]">
                            <span className="font-mono text-emerald-400 font-semibold flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              System-Generated Enquiry Reply
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReplyText(msg.body)}
                                className="px-2 py-0.5 rounded bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-500/30 transition-colors"
                              >
                                Edit in Composer
                              </button>
                              <a
                                href={getWhatsAppWebUrl(selectedConv.customerPhone, msg.body)}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow flex items-center gap-1"
                                title="Open this reply directly in WhatsApp Web"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                                <span>Open in WhatsApp Web</span>
                              </a>
                            </div>
                          </div>
                        )}

                        {msg.intentDetected && !isAi && (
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

              {/* AI Quick Presets Toolbar */}
              <div className="px-3 pt-2 pb-1.5 bg-[#0a1122] border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap text-[11px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-slate-400 font-semibold flex items-center gap-1 text-[11px]">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>AI Presets:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => applyPreset('INQUIRY')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                      activePreset === 'INQUIRY'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                    title="Load standard technical specifications and inquiry questionnaire"
                  >
                    ⚡ Full Enquiry Reply & Specs
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('CATALOG_2026')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                      activePreset === 'CATALOG_2026'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                    title="Load 2026 Fresh Introduction with DINGLI & STAKON authorized dealerships"
                  >
                    📁 2026 Intro & Catalogs
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('QUOTE_FOLLOWUP')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                      activePreset === 'QUOTE_FOLLOWUP'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    📑 Quote Follow-Up
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('SHORT_INTRO')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                      activePreset === 'SHORT_INTRO'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    💬 1-Line Intro
                  </button>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">
                  {replyText.length} chars
                </span>
              </div>

              {/* Chat Multi-Line Composer & WhatsApp Web Dispatcher */}
              <div className="p-3 bg-[#0c1427] border-t border-slate-800 flex flex-col gap-2">
                <textarea
                  rows={3}
                  placeholder={
                    selectedConv.status === 'HUMAN_TAKEOVER'
                      ? `Type response as ${resolveAssignedRep(selectedConv).name} (${resolveAssignedRep(selectedConv).phone})...`
                      : 'System-generated inquiry reply. Click "Open in WhatsApp Web" to send from your browser or edit here...'
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono leading-relaxed resize-y max-h-48"
                />

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">
                      Target: <strong className="text-emerald-400 font-mono">{selectedConv.customerPhone}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={getWhatsAppWebUrl(selectedConv.customerPhone, replyText)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/30 hover:scale-105"
                      title="Launch WhatsApp Web in browser with this pre-filled enquiry reply"
                    >
                      <ExternalLink className="w-4 h-4 text-white stroke-[2.5]" />
                      <span>🌐 Open in WhatsApp Web</span>
                    </a>

                    <a
                      href={getWhatsAppAppUrl(selectedConv.customerPhone, replyText)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
                      title="Open in WhatsApp Desktop or Mobile App"
                    >
                      <span>📱 Mobile App</span>
                    </a>

                    <button
                      onClick={handleSendReply}
                      disabled={submittingReply || !replyText.trim()}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
                      title="Save reply to FlowERP discussion history"
                    >
                      <Send className="w-3.5 h-3.5 text-blue-400" />
                      <span>Save in FlowERP</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <MessageSquare className="w-8 h-8" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-base font-bold text-white">Direct WhatsApp Dispatch Ready (Zero API)</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select any live thread from the left to view messages and click <strong className="text-emerald-400">"Open in My WhatsApp"</strong> to chat directly with buyers from your personal or company phone line without Meta API fees.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href="https://web.whatsapp.com"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Launch WhatsApp Web (web.whatsapp.com)</span>
                </a>
                <a
                  href={`https://wa.me/${getCleanWhatsAppPhone(currentUser?.whatsappPhone || currentUser?.phone || '+917030914657')}?text=${encodeURIComponent(`Hello ${currentUser?.name || 'Representative'}, testing FlowERP WhatsApp direct line.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-2 transition-all"
                >
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <span>Test My Handset ({currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657'})</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: AI Technical Qualification Matrix (3 cols) */}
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
                    className={`p-3 rounded-xl border ${req.isCustomEngineering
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

      {/* REASSIGN CONVERSATION MODAL */}
      {showReassignModal && selectedConv && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <ArrowRightLeft className="w-5 h-5 text-blue-400" />
                Route / Reassign WhatsApp Thread
              </div>
              <button onClick={() => setShowReassignModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Target Department</label>
                <select
                  value={reassignDept}
                  onChange={(e) => setReassignDept(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white"
                >
                  <option value="SALES">💼 B2B Sales (Quotations & Equipment Specs)</option>
                  <option value="SERVICE">🔧 Customer Service & AMC (Breakdown, PM Visits)</option>
                  <option value="ACCOUNTS">💳 Accounts & Billing (Payment Recovery, GST Invoices)</option>
                  <option value="MANAGEMENT">👑 Management / Admin (Direct Executive Attention)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  Assigned Staff Member / Channel Line
                </label>
                <SearchableSelect
                  value={reassignTargetUserId}
                  allowClear={currentUser?.role === 'ADMIN'}
                  clearLabel={`Central AI Inbound Desk (${configData.businessPhone || '+91-7030914657'})`}
                  accentColor="blue"
                  placeholder={currentUser?.role === 'ADMIN' ? `Central AI Inbound Desk (${configData.businessPhone || '+91-7030914657'}) — Search Staff...` : '-- Search & Select Target Staff Member --'}
                  searchPlaceholder="Search staff member name, designation, phone..."
                  options={(currentUser?.role === 'ADMIN'
                    ? channels
                    : channels.filter(u => u.id !== currentUser?.id)
                  ).map((u): SearchableOption => ({
                    value: u.id,
                    label: u.name,
                    sublabel: u.designation || u.role,
                    badge: u.department || u.role,
                    badgeColor: 'blue',
                    meta: u.whatsappPhone || u.phone || undefined,
                    keywords: [u.name, u.designation, u.role, u.department, u.whatsappPhone, u.phone].filter(Boolean).join(' ')
                  }))}
                  onChange={(val) => setReassignTargetUserId(val)}
                />
              </div>

              <div className="p-3 bg-blue-950/20 border border-blue-500/30 rounded-xl text-blue-300 text-[11px] leading-relaxed">
                Reassigning will update the dispatch line for outbound messages and notify the designated staff member.
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setShowReassignModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleReassignConversation}
                disabled={reassigning}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-600/30"
              >
                {reassigning ? 'Reassigning...' : 'Confirm Reassignment'}
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* WHATSAPP MULTI-USER CHANNELS & API INTEGRATION MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1322] border border-slate-700/80 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-5 text-white max-h-[92vh] overflow-y-auto animate-fade-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Multi-User WhatsApp Integration & Staff Channels
                  </h3>
                  <p className="text-xs text-slate-400">
                    Connect individual WhatsApp lines for every Sales Engineer, Service Desk, and Accounts officer alongside the central AI reception line.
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
            <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${configData.isLive
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
              }`}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {configData.isLive ? (
                    <><strong>Live WhatsApp Gateway Active:</strong> Real outbound messages will deliver to customer handsets via linked staff SIMs / Meta Cloud API.</>
                  ) : (
                    <><strong>Safe Testing Mode Active:</strong> All incoming & outgoing WhatsApp communications are safely simulated and archived in FlowERP discussion audit logs.</>
                  )}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-black/40">
                {configData.isLive ? 'LIVE DISPATCH' : 'SIMULATION MODE'}
              </span>
            </div>

            {configSaveSuccess && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{configSaveSuccess}</span>
              </div>
            )}

            {pairSuccessNotice && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pairSuccessNotice}</span>
              </div>
            )}

            {/* Sub-tabs */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-1 text-xs flex-wrap">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setConfigTab('CHANNELS')}
                  className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${configTab === 'CHANNELS'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                    }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  👥 Staff Channels & Lines ({channels.length + 1})
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfigTab('QR')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${configTab === 'QR'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                📱 Connect Handset (WhatsApp Web)
              </button>
              <button
                type="button"
                onClick={() => setConfigTab('DIRECT')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${configTab === 'DIRECT'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                💬 How Zero-API Works
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setConfigTab('META')}
                  className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${configTab === 'META'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                    }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  🏢 Meta Cloud API Gateway
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfigTab('TEST')}
                className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all ${configTab === 'TEST'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
              >
                <Send className="w-3.5 h-3.5" />
                🧪 {isAdmin ? 'Multi-Channel Test Dispatcher' : 'Test My WhatsApp Line'}
              </button>
            </div>

            {/* TAB 1: Staff Channels Directory */}
            {isAdmin && configTab === 'CHANNELS' && (
              <div className="space-y-4 text-xs">
                {/* 2-Tier Strategy Explanation Banner */}
                <div className="p-4 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-blue-950/40 border border-emerald-500/30 rounded-xl space-y-2">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-400" />
                      Two-Tier Cost-Optimized WhatsApp Architecture
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/40">
                      100% Free Tier Strategy (1,000 Free Meta Leads/mo)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] pt-1">
                    <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                      <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5" />
                        Tier 1: Central Portal Auto-Dispatcher ({configData.businessPhone || '+91-7030914657'})
                      </div>
                      <p className="text-slate-400 leading-relaxed">
                        First intro message for all 30–40 daily IndiaMART & TradeIndia leads fires automatically from the Central SIM using Meta's <strong>1,000 free monthly conversations quota</strong> (Total bill: ₹0). AI Bot extracts customer tonnage/height on reply!
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                      <div className="font-bold text-blue-400 flex items-center gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                        Tier 2: Individual Staff Channels (WhatsApp Web)
                      </div>
                      <p className="text-slate-400 leading-relaxed">
                        Manual leads, quotations, revisions, and human negotiations are handled by Sales Engineers via <strong>1-Click WhatsApp Web</strong>. Consumes 0 Meta quota, completely free & unlimited!
                      </p>
                    </div>
                  </div>
                </div>

                {/* Central Intake Card */}
                {centralChannel && (
                  <div className="p-4 bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          {centralChannel.name}
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Auto Inbound SIM (1,000 Free Leads/mo)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {centralChannel.description} — Auto-Greets IndiaMART & TradeIndia Leads + AI Extraction
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {editingPhoneUserId === 'CENTRAL_GATEWAY' ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editPhoneValue}
                                onChange={(e) => setEditPhoneValue(e.target.value)}
                                className="bg-slate-900 border border-emerald-500 rounded px-2 py-0.5 text-xs text-white font-mono w-44 focus:outline-none"
                                placeholder="+91 7030914657"
                              />
                              <button
                                onClick={async () => {
                                  await handleUpdateChannelPhone('CENTRAL_GATEWAY');
                                  setConfigData(prev => ({ ...prev, businessPhone: editPhoneValue }));
                                }}
                                className="px-2.5 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold"
                              >
                                Save Number
                              </button>
                              <button
                                onClick={() => setEditingPhoneUserId(null)}
                                className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-[10px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-xs text-emerald-300 font-mono font-semibold">
                              <Phone className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{configData.businessPhone || centralChannel.whatsappPhone}</span>
                              <button
                                onClick={() => {
                                  setEditingPhoneUserId('CENTRAL_GATEWAY');
                                  setEditPhoneValue(configData.businessPhone || centralChannel.whatsappPhone || '+91 7030914657');
                                }}
                                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition flex items-center gap-1 text-[11px] font-sans"
                                title="Change Central Inbound WhatsApp Phone Number"
                              >
                                <Edit2 className="w-3 h-3 text-emerald-400" />
                                <span className="text-[10px] text-emerald-400 font-semibold underline">Change Number</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://wa.me/${(configData.businessPhone || centralChannel.whatsappPhone || '+917030914657').replace(/\D/g, '')}?text=${encodeURIComponent('Hello Aguatech, testing Central Inbound WhatsApp line.')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                        title="Open WhatsApp chat with Central SIM"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                        Open in WhatsApp
                      </a>
                      <button
                        onClick={() => handlePairDevice('CENTRAL_GATEWAY')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Connect Line
                      </button>
                    </div>
                  </div>
                )}

                {/* Staff Channels Table */}
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                  <div className="p-3 bg-slate-900 border-b border-slate-800 font-semibold text-slate-300 text-xs flex items-center justify-between">
                    <span>Individual Staff WhatsApp Channels</span>
                    <span className="text-[11px] text-slate-400">{channels.length} Configured Personnel</span>
                  </div>

                  <div className="divide-y divide-slate-800/60 max-h-[380px] overflow-y-auto">
                    {channels.map((ch) => {
                      const isEditing = editingPhoneUserId === ch.id;

                      return (
                        <div key={ch.id} className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-900/40 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white shrink-0">
                              {ch.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-semibold text-white flex items-center gap-2">
                                <span>{ch.name}</span>
                                <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                                  ch.department === 'SALES'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : ch.department === 'SERVICE'
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                      : ch.department === 'ACCOUNTS'
                                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                }`}>
                                  {ch.department}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {ch.designation} • {ch.email}
                              </div>

                              {/* Phone display / inline edit */}
                              <div className="flex items-center gap-2 mt-1">
                                {isEditing ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={editPhoneValue}
                                      onChange={(e) => setEditPhoneValue(e.target.value)}
                                      className="bg-slate-900 border border-emerald-500 rounded px-2 py-0.5 text-xs text-white font-mono w-40"
                                      placeholder="+91 9822301760"
                                    />
                                    <button
                                      onClick={() => handleUpdateChannelPhone(ch.id)}
                                      className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingPhoneUserId(null)}
                                      className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-[10px]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
                                    <Smartphone className="w-3 h-3 text-slate-500" />
                                    <span>{ch.whatsappPhone || ch.phone || 'Not set'}</span>
                                    <button
                                      onClick={() => {
                                        setEditingPhoneUserId(ch.id);
                                        setEditPhoneValue(ch.whatsappPhone || ch.phone || '');
                                      }}
                                      className="text-slate-500 hover:text-slate-300"
                                      title="Edit Phone"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-slate-400 font-mono bg-slate-900 px-2 py-1 rounded border border-slate-800">
                              {ch.conversationsCount || 0} Threads
                            </span>

                            <a
                              href={`https://wa.me/${(ch.whatsappPhone || ch.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${ch.name}, testing your Aguatech FlowERP direct WhatsApp line.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                              title="Open chat to this staff member in your WhatsApp"
                            >
                              <ExternalLink className="w-3 h-3 text-emerald-400" />
                              Open in WhatsApp
                            </a>

                            <button
                              onClick={() => handlePairDevice(ch.id)}
                              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
                            >
                              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                              Pair Line
                            </button>

                            <button
                              onClick={() => {
                                setTestSenderChannelId(ch.id);
                                setConfigTab('TEST');
                              }}
                              className="px-2.5 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                            >
                              <Send className="w-3 h-3" />
                              Test
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Direct WhatsApp Web & Handset Connection (Zero API) */}
            {configTab === 'QR' && (
              <div className="space-y-4 text-xs">
                {/* Clear Explanation Banner */}
                <div className="p-4 bg-emerald-950/30 border border-emerald-500/40 rounded-xl space-y-2">
                  <div className="font-bold text-white text-sm flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    How to Link Your WhatsApp Handset (Zero API Required)
                  </div>
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-200 text-xs leading-relaxed space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Why WhatsApp Mobile Did Not Scan the Screen:
                    </div>
                    <p>
                      WhatsApp mobile's camera (<em>Linked Devices &gt; Link a Device</em>) <strong>strictly scans the official cryptographic QR code</strong> generated directly by WhatsApp on <strong>web.whatsapp.com</strong>.
                    </p>
                    <p>
                      You <strong>do NOT need to scan any code into FlowERP</strong>, and you <strong>do NOT need to pay Meta API fees</strong>! Aguatech FlowERP directly connects to your WhatsApp Web session for free.
                    </p>
                  </div>
                </div>

                {/* Staff Member Selector */}
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2">
                  <label className="text-slate-300 font-bold block text-xs">
                    {isAdmin ? 'Select Staff Member / Channel Line to Connect:' : 'Your Dedicated WhatsApp Line:'}
                  </label>
                  {isAdmin ? (
                  <select
                    value={selectedDeviceToPair}
                    onChange={(e) => setSelectedDeviceToPair(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="CENTRAL_GATEWAY">
                      🏢 Central Company SIM ({configData.businessPhone || '+91-7030914657'}) — 24/7 AI Inbound Reception
                    </option>
                    {channels.map(u => (
                      <option key={u.id} value={u.id}>
                        👤 {u.name} — {u.department} ({u.whatsappPhone || u.phone})
                      </option>
                    ))}
                  </select>
                  ) : (
                    <div className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-emerald-300 font-mono text-xs">
                      👤 {currentUser?.name} — {currentUser?.department} ({currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657'})
                    </div>
                  )}
                </div>

                {/* 2-Step Action Launcher */}
                <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 space-y-5">
                  <div className="text-center space-y-1">
                    <div className="text-base font-bold text-white">
                      Connecting Line for {activePairingTarget.name}
                    </div>
                    <div className="text-xs text-emerald-400 font-mono">
                      Configured Number: {activePairingTarget.whatsappPhone || '+91 7030914657'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                    {/* Step 1: Launch Web WhatsApp */}
                    <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs">
                            1
                          </span>
                          <span className="font-bold text-white text-xs">Step 1: Open WhatsApp Web</span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          Open WhatsApp Web on this PC. Point your phone camera at WhatsApp's real QR code on screen to link your device once.
                        </p>
                      </div>

                      <a
                        href="https://web.whatsapp.com"
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all text-center"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open web.whatsapp.com</span>
                      </a>
                    </div>

                    {/* Step 2: Test 1-Click WhatsApp from FlowERP */}
                    <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center text-xs">
                            2
                          </span>
                          <span className="font-bold text-white text-xs">Step 2: Test 1-Click Dispatch</span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          Click below to test sending a message directly from your phone number via WhatsApp Web without API charges.
                        </p>
                      </div>

                      <a
                        href={`https://wa.me/${(activePairingTarget.whatsappPhone || '+917030914657').replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${activePairingTarget.name}, this is a test message from Aguatech FlowERP direct WhatsApp line.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold rounded-lg text-xs border border-emerald-500/40 flex items-center justify-center gap-2 transition-all text-center"
                      >
                        <Send className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Open Test in WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleSimulatePairComplete}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-600/30 flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Line Active & Ready</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Direct WhatsApp Web / Click-to-Chat (Zero Setup) */}
            {configTab === 'DIRECT' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-2">
                  <div className="font-semibold text-emerald-300 flex items-center gap-2">
                    <ExternalLink className="w-4 h-4" />
                    Zero API Integration Method: Direct WhatsApp Web / App Click-to-Chat
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    You do <strong>NOT need any Meta Cloud API, API keys, or paid subscriptions</strong> to use your personal or company WhatsApp lines with Aguatech FlowERP.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs">
                      1
                    </div>
                    <div className="font-bold text-white text-xs">Set User Mobile Number</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      In the <strong>Staff Channels & Lines</strong> tab or <strong>User Management</strong>, enter each representative's phone number (e.g. +91 7030914658).
                    </p>
                  </div>

                  <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center text-xs">
                      2
                    </div>
                    <div className="font-bold text-white text-xs">Login to WhatsApp Web</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      On the staff member's computer browser, open <strong>web.whatsapp.com</strong> and link their phone once.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center text-xs">
                      3
                    </div>
                    <div className="font-bold text-white text-xs">1-Click Dispatch from FlowERP</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Whenever you click <strong>"Open in My WhatsApp"</strong> or <strong>"WhatsApp Web"</strong>, FlowERP opens the customer's chat with your quotation, specs, or reminder pre-typed!
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2 text-slate-300">
                  <div className="font-semibold text-white">Why This Works Without API Integration:</div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-400">
                    <li>Uses WhatsApp's universal deep-linking protocol (<code className="text-emerald-400">wa.me/number?text=...</code>).</li>
                    <li>No Meta Business Platform verification or credit card required.</li>
                    <li>Each sales engineer sends messages directly from their own physical SIM and phone number.</li>
                    <li>FlowERP simultaneously saves the full conversation history in the CRM database for company audit.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 3: Meta Cloud API Setup */}
            {isAdmin && configTab === 'META' && (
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

                  {/* Monthly Free Quota Protection Guard */}
                  <div className="p-4 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 rounded-xl border border-emerald-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span className="font-bold text-white text-xs">
                          Meta 1,000 Free Quota Protection Guard ({configData.monthLabel || 'Current Month'})
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        configData.isQuotaExceeded
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {configData.isQuotaExceeded ? '⚠️ LIMIT REACHED — ZERO BILLING SAFE' : '🟢 ₹0 BILLING PROTECTED'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span>Dispatched This Month: <strong className="text-white font-mono">{configData.currentMonthCount || 0}</strong> / {configData.monthlyLimit || 1000}</span>
                        <span className="text-emerald-400 font-bold">{configData.quotaRemaining ?? 1000} Free Remaining</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-500 ${
                            (configData.currentMonthCount || 0) >= (configData.monthlyLimit || 1000)
                              ? 'bg-amber-500'
                              : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round(((configData.currentMonthCount || 0) / (configData.monthlyLimit || 1000)) * 100))}%`
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-slate-300 font-semibold block text-[11px] mb-1">
                          Monthly Free Message Limit (Hard Cap)
                        </label>
                        <input
                          type="number"
                          value={configData.monthlyLimit || 1000}
                          onChange={(e) => setConfigData({ ...configData, monthlyLimit: parseInt(e.target.value, 10) || 1000 })}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                          min={100}
                          max={1000}
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Meta free allowance: 1,000 conversations/mo.
                        </span>
                      </div>

                      <div className="flex flex-col justify-center">
                        <label className="text-slate-300 font-semibold block text-[11px] mb-1">
                          Safety Action When Quota Reached
                        </label>
                        <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Auto-pause Meta API & switch to WhatsApp Web</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 mt-0.5 block">
                          Guarantees zero unexpected bill from Meta!
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Multi-Channel Test Dispatcher */}
            {configTab === 'TEST' && (
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-blue-950/30 border border-blue-500/30 rounded-xl text-blue-200 text-[11px]">
                  Send a verified test WhatsApp message from any staff channel or the central AI line to confirm outbound delivery and signature formatting.
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">
                    {isAdmin ? 'Select Outbound Channel / Sender:' : 'Outbound Channel / Sender:'}
                  </label>
                  {isAdmin ? (
                  <select
                    value={testSenderChannelId}
                    onChange={(e) => setTestSenderChannelId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                  >
                    <option value="CENTRAL_GATEWAY">
                      🏢 Central Inbound AI Gateway ({configData.businessPhone || '+91-7030914657'})
                    </option>
                    {channels.map(u => (
                      <option key={u.id} value={u.id}>
                        👤 {u.name} ({u.department} — {u.whatsappPhone || u.phone})
                      </option>
                    ))}
                  </select>
                  ) : (
                    <div className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-emerald-300 font-mono text-xs">
                      👤 {currentUser?.name} ({currentUser?.department} — {currentUser?.whatsappPhone || currentUser?.phone || '+91-7030914657'})
                    </div>
                  )}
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
                  {sendingTest ? 'Sending Test Message...' : '🚀 Send Channel WhatsApp Message'}
                </button>

                {testResult && (
                  <div className={`p-4 rounded-xl border space-y-2 animate-fade-in ${testResult.success
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-950/40 border-red-500/40 text-red-300'
                    }`}>
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        {testResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
                        Status: {testResult.status}
                      </span>
                      {testResult.channel && (
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40">
                          Sender: {testResult.channel.senderName} ({testResult.channel.senderPhone})
                        </span>
                      )}
                    </div>
                    {testResult.error ? (
                      <div className="text-[11px] text-red-300 font-mono">Error: {testResult.error}</div>
                    ) : (
                      <div className="text-[11px] text-slate-300 font-mono whitespace-pre-wrap">
                        {testResult.message || testResult.dispatchedText}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs">
              <span className="text-[11px] text-slate-400">
                Staff WhatsApp channel settings persist automatically across FlowERP sessions.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold transition-colors"
                >
                  Close
                </button>
                {isAdmin && (
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all"
                >
                  <Check className="w-4 h-4" />
                  {savingConfig ? 'Saving...' : 'Save Configuration'}
                </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
