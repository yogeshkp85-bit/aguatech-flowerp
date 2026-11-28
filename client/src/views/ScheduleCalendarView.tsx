import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  MapPin, 
  User, 
  Users, 
  Building2, 
  Phone, 
  Mail, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Send, 
  Filter, 
  Wrench, 
  Briefcase, 
  Layers,
  Sparkles,
  ExternalLink,
  Check
} from 'lucide-react';
import { ScheduleTask, User as AppUser, CustomerMaster, Quotation, Lead } from '../types';

type CalendarViewMode = 'month' | 'agenda';
type DepartmentFilter = 'ALL' | 'SALES' | 'SERVICE' | 'PRODUCTION' | 'MANAGEMENT';

export const ScheduleCalendarView: React.FC = () => {
  const [tasks, setTasks] = useState<ScheduleTask[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentFilter>('ALL');
  const [assignedFilter, setAssignedFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<ScheduleTask | null>(null);

  // Form State for New Meeting / Task
  const [formTitle, setFormTitle] = useState<string>('');
  const [formCategory, setFormCategory] = useState<ScheduleTask['category']>('SALES_VISIT');
  const [formDepartment, setFormDepartment] = useState<ScheduleTask['department']>('SALES');
  const [formCustomerName, setFormCustomerName] = useState<string>('');
  const [formCustomerPhone, setFormCustomerPhone] = useState<string>('');
  const [formCustomerEmail, setFormCustomerEmail] = useState<string>('');
  const [formLocation, setFormLocation] = useState<string>('');
  const [formStartDate, setFormStartDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [formEndDate, setFormEndDate] = useState<string>(
    new Date(Date.now() + 86400000 + 7200000).toISOString().slice(0, 16)
  );
  const [formAssignedToName, setFormAssignedToName] = useState<string>('Yogesh Patil');
  const [formPriority, setFormPriority] = useState<ScheduleTask['priority']>('MEDIUM');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formSendInviteEmail, setFormSendInviteEmail] = useState<boolean>(true);
  const [formSendWhatsAppNotice, setFormSendWhatsAppNotice] = useState<boolean>(true);

  // Staff members list
  const staffMembers = [
    { name: 'Yogesh Patil', role: 'Sales Manager', dept: 'SALES' },
    { name: 'Yogiraj Burase', role: 'Senior Sales Engineer', dept: 'SALES' },
    { name: 'Pratiksha Chafe', role: 'Sales Engineer', dept: 'SALES' },
    { name: 'Ramesh Patil', role: 'Field Service Lead', dept: 'SERVICE' },
    { name: 'Suresh Rao', role: 'Service Engineer', dept: 'SERVICE' },
    { name: 'Factory QC Lead', role: 'Quality & Testing', dept: 'PRODUCTION' }
  ];

  // Customer & Client Directories for instant auto-fill
  const [customers, setCustomers] = useState<CustomerMaster[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [dynamicStaff, setDynamicStaff] = useState<Array<{ name: string; role?: string; dept?: string }>>([]);

  useEffect(() => {
    fetchTasks();
    fetchClientSources();
  }, []);

  const fetchClientSources = async () => {
    try {
      const [custRes, quoteRes, leadRes, usersRes] = await Promise.all([
        axios.get('/api/masters/customers').catch(() => ({ data: { customers: [] } })),
        axios.get('/api/quotations').catch(() => ({ data: { quotations: [] } })),
        axios.get('/api/leads').catch(() => ({ data: { leads: [] } })),
        axios.get('/api/users').catch(() => ({ data: { users: [] } }))
      ]);

      if (custRes.data?.customers) setCustomers(custRes.data.customers);
      if (quoteRes.data?.quotations) setQuotations(quoteRes.data.quotations);
      if (leadRes.data?.leads || Array.isArray(leadRes.data)) {
        setLeads(leadRes.data.leads || leadRes.data || []);
      }
      if (usersRes.data?.users && Array.isArray(usersRes.data.users)) {
        const mappedUsers = usersRes.data.users
          .filter((u: any) => u.isActive !== false)
          .map((u: any) => ({
            name: u.name,
            role: u.role || u.designation || 'Team Member',
            dept: u.role === 'SERVICE_ENGINEER' ? 'SERVICE' : u.role === 'PRODUCTION_MANAGER' ? 'PRODUCTION' : 'SALES'
          }));
        if (mappedUsers.length > 0) {
          setDynamicStaff(mappedUsers);
        }
      }
    } catch (err) {
      console.warn('Could not load client directories for calendar:', err);
    }
  };

  const allStaffMembers = useMemo(() => {
    const combined = [...staffMembers];
    for (const d of dynamicStaff) {
      if (!combined.some(s => s.name.toLowerCase() === d.name.toLowerCase())) {
        combined.push(d as any);
      }
    }
    return combined;
  }, [dynamicStaff]);

  // Unified searchable customer options aggregating Master Customers, previous Quotations, and CRM Leads
  const customerOptions = useMemo(() => {
    const options: SearchableOption[] = [];
    const seenKeys = new Set<string>();

    // 1. Enterprise Master Customers (e.g. Kalyani Technoforge, Haldiram, etc.)
    for (const c of customers) {
      const cleanComp = (c.companyName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      seenKeys.add(key);

      const plantCount = c.shippingAddresses?.length || 0;
      options.push({
        value: `cust_${c.id}`,
        label: cleanComp,
        sublabel: [
          c.contactPerson && c.contactPerson !== cleanComp ? c.contactPerson : '',
          c.phone,
          c.city || c.billingAddress,
          plantCount > 0 ? `${plantCount} Works/Plant Sites` : ''
        ].filter(Boolean).join(' • '),
        badge: c.gstin ? `GST: ${c.gstin}` : 'Master Customer',
        badgeColor: 'blue',
        meta: c.phone || undefined,
        group: 'Enterprise Master Customers',
        keywords: [c.companyName, c.contactPerson, c.phone, c.email, c.gstin, c.city, c.billingAddress].filter(Boolean).join(' ')
      });
    }

    // 2. Clients from Quotations (e.g. Pooja Interior, Kosmo Venture, Sigma Electric, etc.)
    for (const q of quotations) {
      const cleanComp = (q.customerCompany || q.customerName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const contactName = (q as any).contactPerson || q.customerName;
      options.push({
        value: `quote_${q.id}`,
        label: cleanComp,
        sublabel: [contactName && contactName !== cleanComp ? contactName : '', q.customerPhone, q.customerAddress].filter(Boolean).join(' • '),
        badge: 'Previous Quotation',
        badgeColor: 'purple',
        meta: q.customerPhone || undefined,
        group: 'Recent Quotation Clients',
        keywords: [cleanComp, q.customerName, (q as any).contactPerson, q.customerPhone, q.customerEmail, q.customerGst, q.customerAddress].filter(Boolean).join(' ')
      });
    }

    // 3. CRM Inbound Leads
    for (const l of leads) {
      const cleanComp = (l.companyName || l.buyerName || '').trim();
      if (!cleanComp) continue;
      const key = cleanComp.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      options.push({
        value: `lead_${l.id}`,
        label: cleanComp,
        sublabel: [l.buyerName && l.buyerName !== cleanComp ? l.buyerName : '', l.phone, l.city, l.productName].filter(Boolean).join(' • '),
        badge: 'CRM Lead',
        badgeColor: 'emerald',
        meta: l.phone || undefined,
        group: 'CRM Inbound Leads',
        keywords: [cleanComp, l.buyerName, l.phone, l.email, l.city, l.productName].filter(Boolean).join(' ')
      });
    }

    return options;
  }, [customers, quotations, leads]);

  const handleSelectCustomerForSchedule = (selectionKey: string) => {
    if (!selectionKey) return;

    if (selectionKey.startsWith('cust_')) {
      const custId = selectionKey.replace('cust_', '');
      const cust = customers.find(c => c.id === custId);
      if (cust) {
        setFormCustomerName(cust.companyName);
        if (cust.phone) setFormCustomerPhone(cust.phone);
        if (cust.email) setFormCustomerEmail(cust.email);
        
        const defaultPlant = cust.shippingAddresses?.find((p: any) => p.isDefault) || cust.shippingAddresses?.[0];
        const plantLoc = defaultPlant 
          ? [defaultPlant.plantName, defaultPlant.address, defaultPlant.city].filter(Boolean).join(', ')
          : (cust.billingAddress || cust.city || '');
        if (plantLoc) setFormLocation(plantLoc);

        if (!formTitle || formTitle.includes('Plant Visit') || formTitle.includes('Meeting') || formTitle.includes('AMC')) {
          const typeName = formCategory === 'AMC_SERVICE_VISIT' 
            ? 'AMC Quarterly Preventive Call'
            : formCategory === 'BREAKDOWN_SERVICE'
            ? 'Breakdown Service Inspection'
            : formCategory === 'CLIENT_MEETING'
            ? 'Client Commercial Meeting'
            : 'Customer Plant Site Visit';
          setFormTitle(`${typeName} - ${cust.companyName}`);
        }
      }
      return;
    }

    if (selectionKey.startsWith('quote_')) {
      const quoteId = selectionKey.replace('quote_', '');
      const q = quotations.find(item => item.id === quoteId);
      if (q) {
        const comp = q.customerCompany || q.customerName;
        setFormCustomerName(comp);
        if (q.customerPhone) setFormCustomerPhone(q.customerPhone);
        if (q.customerEmail) setFormCustomerEmail(q.customerEmail);
        if (q.customerAddress) setFormLocation(q.customerAddress);

        if (!formTitle || formTitle.includes('Plant Visit') || formTitle.includes('Meeting') || formTitle.includes('AMC')) {
          setFormTitle(`Customer Plant Site Visit - ${comp}`);
        }
      }
      return;
    }

    if (selectionKey.startsWith('lead_')) {
      const leadId = selectionKey.replace('lead_', '');
      const l = leads.find(item => item.id === leadId);
      if (l) {
        const comp = l.companyName || l.buyerName;
        setFormCustomerName(comp);
        if (l.phone) setFormCustomerPhone(l.phone);
        if (l.email) setFormCustomerEmail(l.email);
        const addr = [l.city, l.state].filter(Boolean).join(', ');
        if (addr) setFormLocation(addr);

        if (!formTitle || formTitle.includes('Plant Visit') || formTitle.includes('Meeting') || formTitle.includes('AMC')) {
          setFormTitle(`Inquiry Qualification & Trial - ${comp}`);
        }
      }
      return;
    }

    // Direct ID fallback for backwards compatibility
    const fallbackCust = customers.find(c => c.id === selectionKey);
    if (fallbackCust) {
      setFormCustomerName(fallbackCust.companyName);
      if (fallbackCust.phone) setFormCustomerPhone(fallbackCust.phone);
      if (fallbackCust.email) setFormCustomerEmail(fallbackCust.email);
      const defaultPlant = fallbackCust.shippingAddresses?.find((p: any) => p.isDefault) || fallbackCust.shippingAddresses?.[0];
      const plantLoc = defaultPlant 
        ? [defaultPlant.plantName, defaultPlant.address, defaultPlant.city].filter(Boolean).join(', ')
        : (fallbackCust.billingAddress || fallbackCust.shippingAddress || fallbackCust.city || '');
      if (plantLoc) setFormLocation(plantLoc);
    }
  };

  const selectedCustomerMaster = useMemo(() => {
    if (!formCustomerName) return null;
    return customers.find(c => c.companyName?.trim().toLowerCase() === formCustomerName.trim().toLowerCase()) || null;
  }, [customers, formCustomerName]);

  const fetchTasks = async () => {
    try {
      const res = await axios.get('/api/calendar/tasks');
      if (res.data?.tasks) {
        setTasks(res.data.tasks);
      }
    } catch (err) {
      console.error('Failed to fetch calendar tasks:', err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formStartDate) {
      alert('Please fill in title and start date/time');
      return;
    }

    try {
      await axios.post('/api/calendar/tasks', {
        title: formTitle,
        category: formCategory,
        department: formDepartment,
        customerName: formCustomerName,
        customerPhone: formCustomerPhone,
        customerEmail: formCustomerEmail,
        location: formLocation,
        startDate: formStartDate,
        endDate: formEndDate,
        assignedToName: formAssignedToName,
        priority: formPriority,
        notes: formNotes,
        sendInviteEmail: formSendInviteEmail,
        sendWhatsAppNotice: formSendWhatsAppNotice
      });

      alert(`Schedule event "${formTitle}" successfully added to Team Calendar!`);
      setIsCreateModalOpen(false);
      resetForm();
      fetchTasks();
    } catch (err: any) {
      alert(`Error creating task: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
    try {
      await axios.patch(`/api/calendar/tasks/${taskId}`, { status: newStatus });
      alert(`Schedule status updated to ${newStatus}`);
      if (selectedTask) {
        setSelectedTask({ ...selectedTask, status: newStatus as any });
      }
      fetchTasks();
    } catch (err: any) {
      alert(`Error updating task status: ${err.message}`);
    }
  };

  const resetForm = () => {
    setFormTitle('');
    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormCustomerEmail('');
    setFormLocation('');
    setFormNotes('');
  };

  // Calendar Date Math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Days in current month
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    if (departmentFilter !== 'ALL' && t.department !== departmentFilter) return false;
    if (assignedFilter !== 'ALL' && t.assignedToName !== assignedFilter) return false;
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    return true;
  });

  // Category Badges & Colors
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'SALES_VISIT':
        return 'bg-blue-600/20 text-blue-300 border-blue-500/30 hover:border-blue-400';
      case 'CLIENT_MEETING':
        return 'bg-indigo-600/20 text-indigo-300 border-indigo-500/30 hover:border-indigo-400';
      case 'AMC_SERVICE_VISIT':
        return 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:border-emerald-400';
      case 'BREAKDOWN_SERVICE':
        return 'bg-rose-600/20 text-rose-300 border-rose-500/30 hover:border-rose-400';
      case 'FOLLOWUP_CALL':
        return 'bg-amber-600/20 text-amber-300 border-amber-500/30 hover:border-amber-400';
      case 'INTERNAL_REVIEW':
        return 'bg-purple-600/20 text-purple-300 border-purple-500/30 hover:border-purple-400';
      default:
        return 'bg-slate-700/30 text-slate-300 border-slate-600';
    }
  };

  const getCategoryDot = (cat: string) => {
    switch (cat) {
      case 'SALES_VISIT': return 'bg-blue-400';
      case 'CLIENT_MEETING': return 'bg-indigo-400';
      case 'AMC_SERVICE_VISIT': return 'bg-emerald-400';
      case 'BREAKDOWN_SERVICE': return 'bg-rose-400';
      case 'FOLLOWUP_CALL': return 'bg-amber-400';
      case 'INTERNAL_REVIEW': return 'bg-purple-400';
      default: return 'bg-slate-400';
    }
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'SALES_VISIT': return 'Customer Plant Visit';
      case 'CLIENT_MEETING': return 'Client Meeting & Demo';
      case 'AMC_SERVICE_VISIT': return 'AMC Service Call';
      case 'BREAKDOWN_SERVICE': return 'Breakdown Call';
      case 'FOLLOWUP_CALL': return 'Quotation Followup';
      case 'INTERNAL_REVIEW': return 'PDI / Internal Review';
      default: return cat;
    }
  };

  // Get tasks for a specific calendar date (dayNumber in current month)
  const getTasksForDay = (day: number) => {
    return filteredTasks.filter(t => {
      const d = new Date(t.startDate);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  const isToday = (day: number) => {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Outlook Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <CalendarIcon className="w-6 h-6 text-cyan-400" />
              <span>Team Task & Schedule Calendar</span>
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Outlook-Style Shared Calendar
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Unified operational calendar for Sales Customer Visits, AMC Preventive Calls, Breakdown Dispatches, and Internal Team Meetings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View mode switcher */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === 'month' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Month Grid
            </button>
            <button
              onClick={() => setViewMode('agenda')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === 'agenda' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Agenda List ({filteredTasks.length})
            </button>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>+ Schedule Meeting / Task</span>
          </button>
        </div>
      </div>

      {/* Month Navigator & Filter Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Navigation */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Today
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-lg font-bold text-white tracking-wide">
            {monthNames[month]} {year}
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Department Filter */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
            <span className="text-slate-500 font-semibold text-[11px]">Dept:</span>
            <select
              value={departmentFilter}
              onChange={(e: any) => setDepartmentFilter(e.target.value)}
              className="bg-transparent text-white text-xs border-none focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              <option value="SALES">Sales Team</option>
              <option value="SERVICE">Service & AMC</option>
              <option value="PRODUCTION">Production & QC</option>
              <option value="MANAGEMENT">Management</option>
            </select>
          </div>

          {/* Assigned Staff Filter */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
            <span className="text-slate-500 font-semibold text-[11px]">Staff:</span>
            <select
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              className="bg-transparent text-white text-xs border-none focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Team Members</option>
              {allStaffMembers.map((s, idx) => (
                <option key={idx} value={s.name}>{s.name} ({s.role})</option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
            <span className="text-slate-500 font-semibold text-[11px]">Type:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-white text-xs border-none focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Event Types</option>
              <option value="SALES_VISIT">Customer Plant Visits</option>
              <option value="AMC_SERVICE_VISIT">AMC Service Calls</option>
              <option value="BREAKDOWN_SERVICE">Breakdown Complaints</option>
              <option value="CLIENT_MEETING">Client Meetings & Demos</option>
              <option value="INTERNAL_REVIEW">PDI / Internal Reviews</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Color Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Legend:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
          <span className="text-slate-300 text-[11px]">Sales Plant Visits</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
          <span className="text-slate-300 text-[11px]">AMC Service Calls</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
          <span className="text-slate-300 text-[11px]">Breakdown Complaints</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
          <span className="text-slate-300 text-[11px]">Client Meetings & Demos</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
          <span className="text-slate-300 text-[11px]">PDI & Factory Reviews</span>
        </div>
      </div>

      {/* 1. OUTLOOK MONTH GRID VIEW */}
      {viewMode === 'month' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
          {/* Day of Week Header */}
          <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-900/80 text-center py-2.5 text-xs font-semibold text-slate-400">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Month Days Grid */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-800/60 min-h-[580px]">
            {/* Prev month padding days */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => {
              const prevDay = daysInPrevMonth - firstDayOfMonth + i + 1;
              return (
                <div key={`prev-${i}`} className="p-2 min-h-[100px] bg-slate-950/40 text-slate-600 text-xs">
                  <span>{prevDay}</span>
                </div>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayTasks = getTasksForDay(day);
              const current = isToday(day);

              return (
                <div
                  key={`day-${day}`}
                  className={`p-2 min-h-[110px] transition-colors relative flex flex-col justify-between ${
                    current ? 'bg-cyan-950/20' : 'hover:bg-slate-850/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-semibold rounded-full w-6 h-6 flex items-center justify-center font-mono ${
                        current
                          ? 'bg-cyan-500 text-white font-bold ring-2 ring-cyan-400/40 shadow-sm'
                          : 'text-slate-300'
                      }`}
                    >
                      {day}
                    </span>

                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        {dayTasks.length} event{dayTasks.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Day Event Chips */}
                  <div className="space-y-1 flex-1 overflow-y-auto max-h-[85px] text-[11px]">
                    {dayTasks.map((t) => {
                      const startTime = new Date(t.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      return (
                        <div
                          key={t.id}
                          onClick={() => setSelectedTask(t)}
                          className={`px-1.5 py-1 rounded border cursor-pointer truncate transition-all flex items-center gap-1 ${getCategoryColor(
                            t.category
                          )}`}
                          title={`${startTime} - ${t.title} (${t.customerName || ''})`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getCategoryDot(t.category)}`} />
                          <span className="font-mono font-bold text-[10px] opacity-80">{startTime}</span>
                          <span className="truncate font-semibold">{t.customerName ? `${t.customerName.split(' ')[0]}: ${t.title}` : t.title}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. AGENDA & TIMELINE LIST VIEW */}
      {viewMode === 'agenda' && (
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Upcoming Operational Schedule & Action Agenda</h3>
              <p className="text-xs text-slate-400">All planned customer visits, maintenance dispatches, and meetings in chronological sequence</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 font-bold">{filteredTasks.length} Events Listed</span>
          </div>

          <div className="divide-y divide-slate-800/60">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const sDate = new Date(task.startDate);
                const eDate = task.endDate ? new Date(task.endDate) : null;

                return (
                  <div
                    key={task.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-850/30 px-3 rounded-xl transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {/* Date Block */}
                      <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] uppercase font-bold text-cyan-400">
                          {sDate.toLocaleString('default', { month: 'short' })}
                        </span>
                        <span className="text-xl font-bold font-mono text-white">
                          {sDate.getDate()}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono">
                          {sDate.toLocaleString('default', { weekday: 'short' })}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-slate-500 font-bold">{task.taskNumber}</span>
                          <h4 className="text-sm font-bold text-white hover:text-cyan-400 cursor-pointer" onClick={() => setSelectedTask(task)}>
                            {task.title}
                          </h4>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getCategoryColor(task.category)}`}>
                            {getCategoryLabel(task.category)}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            task.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : task.status === 'IN_PROGRESS'
                              ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}>
                            {task.status}
                          </span>
                        </div>

                        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
                          {task.customerName && (
                            <span className="font-semibold text-white flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>{task.customerName}</span>
                            </span>
                          )}

                          <span className="font-mono text-slate-400 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {sDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {eDate && ` - ${eDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                            </span>
                          </span>

                          {task.location && (
                            <span className="text-slate-400 flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-amber-400" />
                              <span className="truncate max-w-xs">{task.location}</span>
                            </span>
                          )}

                          {task.assignedToName && (
                            <span className="text-cyan-300 font-medium flex items-center gap-1">
                              <User className="w-3.5 h-3.5" />
                              <span>{task.assignedToName}</span>
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <p className="text-[11px] text-slate-400 italic max-w-2xl mt-1">
                            &ldquo;{task.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      {task.status !== 'COMPLETED' && (
                        <button
                          onClick={() => handleUpdateStatus(task.id, 'COMPLETED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1 shadow"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Done</span>
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedTask(task)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">
                No scheduled tasks found matching current filters. Click &ldquo;+ Schedule Meeting / Task&rdquo; to add a new event.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE NEW TASK / MEETING */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-cyan-400" />
                  <span>Schedule Customer Visit, AMC Call or Meeting</span>
                </h3>
                <p className="text-xs text-slate-400">Add operational schedule item to company calendar with automatic team notifications</p>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Meeting / Task Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Haldiram Pune Plant Visit & Reach Stacker Dimension Study"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Event Category / Type *</label>
                  <select
                    value={formCategory}
                    onChange={(e: any) => {
                      setFormCategory(e.target.value);
                      if (e.target.value === 'SALES_VISIT' || e.target.value === 'CLIENT_MEETING' || e.target.value === 'FOLLOWUP_CALL') {
                        setFormDepartment('SALES');
                      } else if (e.target.value === 'AMC_SERVICE_VISIT' || e.target.value === 'BREAKDOWN_SERVICE') {
                        setFormDepartment('SERVICE');
                      } else {
                        setFormDepartment('PRODUCTION');
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="SALES_VISIT">Customer Plant Site Visit</option>
                    <option value="CLIENT_MEETING">Client Meeting & Demo Trial</option>
                    <option value="AMC_SERVICE_VISIT">AMC Quarterly Preventive Call</option>
                    <option value="BREAKDOWN_SERVICE">Breakdown Complaint Call</option>
                    <option value="FOLLOWUP_CALL">Commercial / Payment Follow-up</option>
                    <option value="INTERNAL_REVIEW">PDI / Factory Review</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Department</label>
                  <select
                    value={formDepartment}
                    onChange={(e: any) => setFormDepartment(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="SALES">Sales & Marketing</option>
                    <option value="SERVICE">Service & AMC</option>
                    <option value="PRODUCTION">Production & Quality</option>
                    <option value="MANAGEMENT">Management</option>
                  </select>
                </div>
              </div>

              {/* Quick Customer Search & Directory Auto-fill */}
              <div className="p-3 bg-gradient-to-r from-blue-950/40 via-cyan-950/30 to-slate-900 border border-cyan-800/50 rounded-xl space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <label className="text-cyan-400 font-bold flex items-center gap-1.5 text-xs">
                    <Building2 className="w-4 h-4 text-cyan-400" />
                    <span>Search Customer Master / Client Directory</span>
                  </label>
                  <span className="text-[10px] text-cyan-300/80 font-mono bg-cyan-900/40 px-2 py-0.5 rounded-full border border-cyan-700/40 w-fit">
                    {customerOptions.length} in Master, Quotes & Leads
                  </span>
                </div>

                <SearchableSelect
                  actionMode
                  accentColor="blue"
                  placeholder="🔍 Search customer (e.g. Kalyani Technoforge, Haldiram, Pooja Interior)..."
                  searchPlaceholder="Type customer name, contact person, phone, city, or GSTIN to instant auto-fill..."
                  options={customerOptions}
                  onChange={(val) => {
                    if (val) handleSelectCustomerForSchedule(val);
                  }}
                />
                <p className="text-[10px] text-slate-400">
                  Selecting a customer automatically populates Company Name, WhatsApp Phone, Email, and Plant Site Address. You can also edit or type manually below.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-400 font-semibold block">Customer / Company Name *</label>
                    {formCustomerName && (
                      selectedCustomerMaster ? (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 px-1.5 py-0.2 rounded flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> In Master
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/50 border border-cyan-500/30 px-1.5 py-0.2 rounded flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-cyan-400" /> Client / Lead
                        </span>
                      )
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={formCustomerName}
                    onChange={(e) => setFormCustomerName(e.target.value)}
                    placeholder="e.g. Kalyani Technoforge Ltd."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Customer Phone (WhatsApp)</label>
                  <input
                    type="text"
                    value={formCustomerPhone}
                    onChange={(e) => setFormCustomerPhone(e.target.value)}
                    placeholder="+91-98XXXXXXXX"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Customer Official Email</label>
                  <input
                    type="email"
                    value={formCustomerEmail}
                    onChange={(e) => setFormCustomerEmail(e.target.value)}
                    placeholder="purchase@client.com"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Assigned Team Member</label>
                  <SearchableSelect
                    value={formAssignedToName}
                    accentColor="blue"
                    placeholder="Search & Select Team Member..."
                    searchPlaceholder="Search staff member name or role..."
                    options={allStaffMembers.map((s): SearchableOption => ({
                      value: s.name,
                      label: s.name,
                      badge: s.role,
                      badgeColor: s.dept === 'SERVICE' ? 'emerald' : s.dept === 'PRODUCTION' ? 'purple' : 'blue',
                      keywords: [s.name, s.role, s.dept].filter(Boolean).join(' ')
                    }))}
                    onChange={(val) => setFormAssignedToName(val)}
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Date & Start Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-400 font-semibold block">Location / Plant Address</label>
                  {selectedCustomerMaster?.billingAddress && (
                    <button
                      type="button"
                      onClick={() => setFormLocation(selectedCustomerMaster.billingAddress)}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 underline"
                    >
                      Use Billing Head Office Address
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="e.g. Khed MIDC, Chakan Plant, Bhosari Pune / Wagholi Factory Bay / Google Meet"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />

                {/* If the customer has multiple registered works / shipping addresses, display 1-click plant site selection pills! */}
                {selectedCustomerMaster?.shippingAddresses && selectedCustomerMaster.shippingAddresses.length > 0 && (
                  <div className="mt-2 p-2.5 bg-slate-900/90 rounded-xl border border-slate-800 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>Select Plant Site ({selectedCustomerMaster.shippingAddresses.length} Registered Delivery Works):</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCustomerMaster.shippingAddresses.map((site: any, idx: number) => {
                        const fullSite = [site.plantName, site.address, site.city].filter(Boolean).join(', ');
                        const isSelected = formLocation === fullSite || formLocation === site.address;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setFormLocation(fullSite || site.address || '')}
                            className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all text-left flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-sm shadow-cyan-500/20 font-bold'
                                : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                            <span>{site.plantName || `Plant ${idx + 1}`}</span>
                            {site.city && <span className="text-slate-400 font-normal">({site.city})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Agenda / Technical Notes</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Points to discuss, machine serial numbers, inspection scope, or demo checklist..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              {/* Notification Toggles */}
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="font-bold text-white text-xs uppercase tracking-wider block">Automatic Notifications:</span>
                <div className="flex flex-col sm:flex-row gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={formSendInviteEmail}
                      onChange={(e) => setFormSendInviteEmail(e.target.checked)}
                      className="rounded border-slate-700 text-cyan-600 focus:ring-cyan-500"
                    />
                    <span>Send Outlook/Gmail Meeting Invite to Customer</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={formSendWhatsAppNotice}
                      onChange={(e) => setFormSendWhatsAppNotice(e.target.checked)}
                      className="rounded border-slate-700 text-cyan-600 focus:ring-cyan-500"
                    />
                    <span>Send WhatsApp Appointment Notice</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold shadow-lg shadow-cyan-600/20"
                >
                  Schedule on Team Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EVENT DETAIL FLYOUT */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="font-mono text-[11px] font-bold text-slate-500">{selectedTask.taskNumber}</span>
                <h3 className="text-base font-bold text-white mt-0.5">{selectedTask.title}</h3>
                <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold border ${getCategoryColor(selectedTask.category)}`}>
                  {getCategoryLabel(selectedTask.category)}
                </span>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[11px]">Scheduled Time:</span>
                  <span className="font-bold text-white font-mono">
                    {new Date(selectedTask.startDate).toLocaleDateString()}{' '}
                    {new Date(selectedTask.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Assigned Engineer / Rep:</span>
                  <span className="font-bold text-cyan-300">
                    {selectedTask.assignedToName || 'Team Member'}
                  </span>
                </div>
              </div>

              {selectedTask.customerName && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 block text-[11px]">Customer & Contact:</span>
                  <div className="font-bold text-white text-sm">{selectedTask.customerName}</div>
                  <div className="text-slate-400 flex items-center gap-3 text-xs">
                    {selectedTask.customerPhone && (
                      <span className="font-mono text-cyan-400 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        <span>{selectedTask.customerPhone}</span>
                      </span>
                    )}
                    {selectedTask.customerEmail && (
                      <span className="font-mono text-slate-300 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        <span>{selectedTask.customerEmail}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {selectedTask.location && (
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Location / Address:</span>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{selectedTask.location}</span>
                  </div>
                </div>
              )}

              {selectedTask.notes && (
                <div>
                  <span className="text-slate-400 block text-[11px] mb-0.5">Agenda / Technical Notes:</span>
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 italic">
                    {selectedTask.notes}
                  </div>
                </div>
              )}

              <div>
                <span className="text-slate-400 block text-[11px] mb-1">Status & Execution:</span>
                <div className="flex gap-2">
                  {['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((st) => (
                    <button
                      key={st}
                      onClick={() => handleUpdateStatus(selectedTask.id, st)}
                      className={`px-3 py-1.5 rounded-lg font-bold text-[10px] transition-all ${
                        selectedTask.status === st
                          ? 'bg-cyan-600 text-white shadow'
                          : 'bg-slate-850 hover:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setSelectedTask(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

