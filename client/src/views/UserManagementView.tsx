import React, { useState } from 'react';
import axios from 'axios';
import { SearchableSelect, SearchableOption } from '../components/SearchableSelect';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  Mail, 
  Phone, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  RotateCw,
  Search,
  Filter,
  Check,
  X,
  Lock,
  Zap,
  Edit2,
  Eye,
  EyeOff,
  Key,
  Smartphone,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { User, UserRole } from '../types';
import { DeleteAuditModal } from '../components/DeleteAuditModal';

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const UserManagementView: React.FC = () => {
  const { users, refreshUsers, currentUser, startSupervising } = useAuth();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('Aguatech@123');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole>('SALES');
  const [department, setDepartment] = useState<string>('SALES');
  const [designation, setDesignation] = useState<string>('');
  const [isAvailableForLeadAssignment, setIsAvailableForLeadAssignment] = useState<boolean>(true);

  // Bulk Reassignment Modal State
  const [showReassignModal, setShowReassignModal] = useState<boolean>(false);
  const [reassignUser, setReassignUser] = useState<User | null>(null);
  const [reassignMode, setReassignMode] = useState<'ROUND_ROBIN' | 'SPECIFIC_USER' | 'KEEP_LEADS'>('ROUND_ROBIN');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [reassignNotes, setReassignNotes] = useState<string>('');
  const [pauseQueueAfterReassign, setPauseQueueAfterReassign] = useState<boolean>(false);
  const [isReassigning, setIsReassigning] = useState<boolean>(false);

  // Edit User & Cross-Department Allocation State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editPassword, setEditPassword] = useState<string>('');
  const [showEditPassword, setShowEditPassword] = useState<boolean>(false);
  const [editRole, setEditRole] = useState<UserRole>('SALES');
  const [editDepartment, setEditDepartment] = useState<string>('SALES');
  const [editDesignation, setEditDesignation] = useState<string>('');
  const [editIsAvailableForLeadAssignment, setEditIsAvailableForLeadAssignment] = useState<boolean>(true);
  const [editAdditionalDepartments, setEditAdditionalDepartments] = useState<string[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  // Personal Google Workspace Mailbox (Option B) State
  const [editAppPassword, setEditAppPassword] = useState<string>('');
  const [showEditAppPassword, setShowEditAppPassword] = useState<boolean>(false);
  const [editSendFromPersonal, setEditSendFromPersonal] = useState<boolean>(false);
  const [editHasAppPassword, setEditHasAppPassword] = useState<boolean>(false);
  const [editMailboxSyncStatus, setEditMailboxSyncStatus] = useState<'NOT_CONFIGURED' | 'SAVED' | 'CONNECTED' | 'ERROR'>('NOT_CONFIGURED');
  const [editMailboxLastError, setEditMailboxLastError] = useState<string | null>(null);
  const [isTestingMailbox, setIsTestingMailbox] = useState<boolean>(false);
  const [mailboxTestFeedback, setMailboxTestFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Audit Deletion Modal State
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    userEmail: string;
    leadsCount: number;
  }>({
    isOpen: false,
    userId: '',
    userName: '',
    userEmail: '',
    leadsCount: 0
  });

  const [isCleaningInactive, setIsCleaningInactive] = useState<boolean>(false);

  const handleConfirmDeleteUser = async (auditData: { reasonCategory: string; reasonText: string }) => {
    try {
      await axios.delete(`/api/users/${deleteModalState.userId}`, {
        data: {
          reasonCategory: auditData.reasonCategory,
          reasonText: auditData.reasonText,
          deletedByName: currentUser?.name || 'Admin'
        }
      });
      notify(`User "${deleteModalState.userName}" permanently deleted and logged to Audit Register.`);
      setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      await refreshUsers();
    } catch (err: any) {
      alert(`Failed to delete user: ${err.response?.data?.error || err.message}`);
      throw err;
    }
  };

  const handleCleanupInactive = async () => {
    if (!window.confirm('Permanently delete all inactive users who currently have 0 assigned leads (e.g. duplicate or test accounts)?')) return;
    try {
      setIsCleaningInactive(true);
      const res = await axios.post('/api/users/cleanup-inactive', {
        deletedByName: currentUser?.name || 'Admin'
      });
      notify(res.data.message || 'Inactive accounts cleaned up successfully!');
      refreshUsers();
    } catch (err: any) {
      alert(`Cleanup failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsCleaningInactive(false);
    }
  };

  const ALL_DEPARTMENTS = [
    { key: 'MANAGEMENT', label: 'Management & Admin', desc: 'Enterprise setup, user access & system rules' },
    { key: 'SALES', label: 'B2B Sales & Inbound Leads', desc: 'IndiaMART/TradeIndia inquiries, Speed-to-Lead CRM, WhatsApp Desk' },
    { key: 'ACCOUNTS', label: 'Finance & Accounts', desc: 'GST billing, invoices, payment vouchers & ledger' },
    { key: 'DESIGN', label: 'Design & Engineering (CAD)', desc: 'SolidWorks machinery drawings, BOM & technical datasheets' },
    { key: 'PRODUCTION', label: 'Production & Shop Floor', desc: 'Job routing, work orders, PPL/MRP & assembly execution' },
    { key: 'SERVICE', label: 'Service & AMC Desk', desc: 'Post-sales support, preventative maintenance & tickets' },
    { key: 'PROCUREMENT', label: 'Procurement (P2P)', desc: 'Vendor purchase orders, GRN receipt & tracking' },
    { key: 'QUALITY', label: 'Quality & PDI', desc: '125% proof load testing, inspection & certificates' },
  ];

  const handleOpenEditUser = (user: User) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditPhone(user.phone || '');
    setEditPassword('');
    setShowEditPassword(false);
    setEditRole(user.role);
    setEditDepartment(user.department);
    setEditDesignation(user.designation || '');
    setEditIsAvailableForLeadAssignment(user.isAvailableForLeadAssignment ?? (user.role === 'SALES'));

    // Initialize Personal Gmail Mailbox (Option B) fields
    const ms = user.mailboxStatus;
    setEditAppPassword('');
    setShowEditAppPassword(false);
    setEditHasAppPassword(Boolean(ms?.hasGmailAppPassword));
    setEditSendFromPersonal(Boolean(ms?.sendEmailsFromPersonal));
    setEditMailboxSyncStatus(ms?.gmailSyncStatus || 'NOT_CONFIGURED');
    setEditMailboxLastError(ms?.gmailLastError || null);
    setMailboxTestFeedback(null);

    axios.get(`/api/users/${user.id}/mailbox`).then((resp) => {
      const latest = resp.data?.mailboxStatus;
      if (latest) {
        setEditHasAppPassword(Boolean(latest.hasGmailAppPassword));
        setEditSendFromPersonal(Boolean(latest.sendEmailsFromPersonal));
        setEditMailboxSyncStatus(latest.gmailSyncStatus || 'NOT_CONFIGURED');
        setEditMailboxLastError(latest.gmailLastError || null);
      }
    }).catch(() => {});

    let depts: string[] = [];
    if (user.permissionsJson) {
      try {
        const p = JSON.parse(user.permissionsJson);
        if (Array.isArray(p.additionalDepartments)) {
          depts = p.additionalDepartments;
        }
      } catch (e) {}
    }
    setEditAdditionalDepartments(depts);
  };

  const toggleAdditionalDepartment = (deptKey: string) => {
    setEditAdditionalDepartments(prev => 
      prev.includes(deptKey) ? prev.filter(k => k !== deptKey) : [...prev, deptKey]
    );
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editName.trim() || !editEmail.trim()) {
      alert('Name and Email are required.');
      return;
    }

    try {
      setIsSavingEdit(true);
      const payload: any = {
        name: editName,
        email: editEmail,
        phone: editPhone,
        whatsappPhone: editPhone,
        role: editRole,
        department: editDepartment,
        designation: editDesignation,
        isAvailableForLeadAssignment: editIsAvailableForLeadAssignment,
        permissionsJson: JSON.stringify({
          additionalDepartments: editAdditionalDepartments
        })
      };
      if (editPassword.trim()) {
        payload.passwordHash = editPassword.trim();
      }
      await axios.patch(`/api/users/${editingUser.id}`, payload);

      // Save or toggle Personal Google App Password if provided or toggled
      const cleanedAppPwd = editAppPassword.trim();
      const prevSendPersonal = Boolean(editingUser.mailboxStatus?.sendEmailsFromPersonal);
      if (cleanedAppPwd.length > 0 || (editHasAppPassword && editSendFromPersonal !== prevSendPersonal)) {
        const mailboxResp = await axios.put(`/api/users/${editingUser.id}/mailbox`, {
          appPassword: cleanedAppPwd.length > 0 ? cleanedAppPwd : undefined,
          sendEmailsFromPersonal: cleanedAppPwd.length > 0 ? true : editSendFromPersonal
        });
        if (mailboxResp.data?.mailboxStatus) {
          setEditHasAppPassword(Boolean(mailboxResp.data.mailboxStatus.hasGmailAppPassword));
          setEditSendFromPersonal(Boolean(mailboxResp.data.mailboxStatus.sendEmailsFromPersonal));
          setEditMailboxSyncStatus(mailboxResp.data.mailboxStatus.gmailSyncStatus || 'SAVED');
        }
      }

      notify(`User ${editName} profile, mailbox & permissions updated.`);
      await refreshUsers();
      setEditingUser(null);
    } catch (err: any) {
      alert('Error updating user: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleTestPersonalMailbox = async () => {
    if (!editingUser) return;
    const cleanedAppPwd = editAppPassword.trim();
    if (!cleanedAppPwd && !editHasAppPassword) {
      setMailboxTestFeedback({ ok: false, message: 'Please enter the 16-digit Google App Password first.' });
      return;
    }

    try {
      setIsTestingMailbox(true);
      setMailboxTestFeedback(null);

      // If user typed a new App Password, save & verify it together when testing
      if (cleanedAppPwd.length > 0) {
        const saveRes = await axios.put(`/api/users/${editingUser.id}/mailbox`, {
          appPassword: cleanedAppPwd,
          sendEmailsFromPersonal: editSendFromPersonal || true
        });
        if (saveRes.data?.mailboxStatus) {
          setEditHasAppPassword(true);
          setEditSendFromPersonal(Boolean(saveRes.data.mailboxStatus.sendEmailsFromPersonal));
          setEditAppPassword('');
        }
      }

      const res = await axios.post(`/api/users/${editingUser.id}/mailbox/test`, {});
      const data = res.data;
      setMailboxTestFeedback({
        ok: Boolean(data.ok),
        message: data.message || (data.ok ? 'SMTP & IMAP Connected!' : 'Verification failed.')
      });
      if (data.mailboxStatus) {
        setEditMailboxSyncStatus(data.mailboxStatus.gmailSyncStatus || (data.ok ? 'CONNECTED' : 'ERROR'));
        setEditMailboxLastError(data.mailboxStatus.gmailLastError || null);
      }
      await refreshUsers();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message;
      setMailboxTestFeedback({ ok: false, message: msg });
      setEditMailboxSyncStatus('ERROR');
      setEditMailboxLastError(msg);
    } finally {
      setIsTestingMailbox(false);
    }
  };

  const handleClearPersonalMailbox = async () => {
    if (!editingUser) return;
    if (!window.confirm(`Clear the saved Google App Password for ${editingUser.name}? Future emails will send via info@aguatech.in.`)) {
      return;
    }
    try {
      setIsTestingMailbox(true);
      await axios.put(`/api/users/${editingUser.id}/mailbox`, { clearPassword: true });
      setEditAppPassword('');
      setEditHasAppPassword(false);
      setEditSendFromPersonal(false);
      setEditMailboxSyncStatus('NOT_CONFIGURED');
      setEditMailboxLastError(null);
      setMailboxTestFeedback({ ok: true, message: 'App Password removed. Emails will fall back to info@aguatech.in.' });
      await refreshUsers();
    } catch (err: any) {
      setMailboxTestFeedback({ ok: false, message: err.response?.data?.error || err.message });
    } finally {
      setIsTestingMailbox(false);
    }
  };

  const notify = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    // Auto-align department
    if (newRole === 'ADMIN') setDepartment('MANAGEMENT');
    else if (newRole === 'MANAGER') setDepartment('SALES');
    else if (newRole === 'SALES') {
      setDepartment('SALES');
      setIsAvailableForLeadAssignment(true);
    }
    else if (newRole === 'ACCOUNTS') {
      setDepartment('ACCOUNTS');
      setIsAvailableForLeadAssignment(false);
    }
    else if (newRole === 'DESIGN') {
      setDepartment('DESIGN');
      setIsAvailableForLeadAssignment(false);
    }
    else if (newRole === 'SERVICE') {
      setDepartment('SERVICE');
      setIsAvailableForLeadAssignment(false);
    }
    else if (newRole === 'PRODUCTION') {
      setDepartment('PRODUCTION');
      setIsAvailableForLeadAssignment(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      alert('Name and Email are required.');
      return;
    }
    if (!phone.trim()) {
      alert('Mobile Number (Login ID) is required so the user can log into the system.');
      return;
    }

    try {
      setIsSubmitting(true);
      await axios.post('/api/users', {
        name,
        email,
        phone,
        password: password.trim() || 'Aguatech@123',
        role,
        department,
        designation,
        isAvailableForLeadAssignment
      });
      notify(`User ${name} created successfully with Login ID: ${phone}.`);
      setShowAddModal(false);
      // Reset
      setName('');
      setEmail('');
      setPhone('');
      setPassword('Aguatech@123');
      setDesignation('');
      await refreshUsers();
    } catch (err: any) {
      alert(`Failed to create user: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLeadAssignment = async (user: User) => {
    const leadCount = user.assignedLeadsCount || user._count?.assignedLeads || 0;
    // If turning OFF and user has active allocated leads, prompt for reassignment choice
    if (user.isAvailableForLeadAssignment && leadCount > 0) {
      setReassignUser(user);
      setReassignMode('ROUND_ROBIN');
      setTargetUserId('');
      setReassignNotes(`Round-Robin queue paused for ${user.name}`);
      setPauseQueueAfterReassign(true);
      setShowReassignModal(true);
      return;
    }

    try {
      const nextVal = !user.isAvailableForLeadAssignment;
      await axios.patch(`/api/users/${user.id}`, {
        isAvailableForLeadAssignment: nextVal
      });
      notify(`${user.name}: Lead Round-Robin distribution set to ${nextVal ? 'ENABLED' : 'PAUSED'}.`);
      await refreshUsers();
    } catch (err: any) {
      alert(`Failed to update setting: ${err.message}`);
    }
  };

  const handleOpenManualReassign = (user: User) => {
    setReassignUser(user);
    setReassignMode('ROUND_ROBIN');
    setTargetUserId('');
    setReassignNotes(`Administrative lead redistribution from ${user.name}`);
    setPauseQueueAfterReassign(false);
    setShowReassignModal(true);
  };

  const handleExecuteReassign = async () => {
    if (!reassignUser) return;
    try {
      setIsReassigning(true);

      if (reassignMode === 'KEEP_LEADS') {
        if (pauseQueueAfterReassign) {
          await axios.patch(`/api/users/${reassignUser.id}`, {
            isAvailableForLeadAssignment: false
          });
          notify(`Paused Round-Robin for ${reassignUser.name}. Existing ${reassignUser.assignedLeadsCount || 0} leads retained.`);
        }
      } else {
        if (reassignMode === 'SPECIFIC_USER' && !targetUserId) {
          alert('Please select a target sales team member to receive the leads.');
          setIsReassigning(false);
          return;
        }

        const res = await axios.post(`/api/users/${reassignUser.id}/bulk-reassign`, {
          mode: reassignMode,
          targetUserId: reassignMode === 'SPECIFIC_USER' ? targetUserId : undefined,
          internalNotes: reassignNotes || 'Round-Robin lead rebalance',
          reassignedByName: currentUser?.name || 'Administrator',
          reassignedByRole: currentUser?.role || 'ADMIN'
        });

        if (pauseQueueAfterReassign) {
          await axios.patch(`/api/users/${reassignUser.id}`, {
            isAvailableForLeadAssignment: false
          });
        }

        notify(res.data.message || `Successfully reassigned leads from ${reassignUser.name}.`);
      }

      setShowReassignModal(false);
      setReassignUser(null);
      await refreshUsers();
    } catch (err: any) {
      alert(`Reassignment failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsReassigning(false);
    }
  };

  const handleToggleActiveStatus = async (user: User) => {
    const leadCount = user.assignedLeadsCount || user._count?.assignedLeads || 0;
    // If deactivating a user who has active leads, offer reassignment
    if (user.isActive && leadCount > 0) {
      const confirmReassign = window.confirm(
        `${user.name} currently has ${leadCount} assigned leads.\n\nWould you like to reassign these leads before deactivating? Click OK to reassign, or Cancel to deactivate without reassigning.`
      );
      if (confirmReassign) {
        handleOpenManualReassign(user);
        return;
      }
    }

    try {
      const nextVal = !user.isActive;
      await axios.patch(`/api/users/${user.id}`, {
        isActive: nextVal,
        isAvailableForLeadAssignment: nextVal ? user.isAvailableForLeadAssignment : false
      });
      notify(`${user.name} status updated.`);
      await refreshUsers();
    } catch (err: any) {
      alert(`Failed to toggle status: ${err.message}`);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.designation && u.designation.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (u.phone && u.phone.includes(searchQuery));

    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (r: UserRole) => {
    switch (r) {
      case 'ADMIN':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">ADMIN</span>;
      case 'MANAGER':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">MANAGER</span>;
      case 'SALES':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">SALES PERSON</span>;
      case 'ACCOUNTS':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">ACCOUNTS</span>;
      case 'DESIGN':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">DESIGN</span>;
      case 'SERVICE':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">SERVICE</span>;
      case 'PRODUCTION':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-500/10 text-orange-400 border border-orange-500/30">PRODUCTION</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/10 text-slate-400 border border-slate-500/30">{r}</span>;
    }
  };

  if (currentUser?.role !== 'ADMIN') {
    return (
      <div className="p-8 max-w-4xl mx-auto my-12 text-center">
        <div className="bg-rose-950/30 border border-rose-500/40 rounded-3xl p-8 shadow-2xl backdrop-blur-md">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-white tracking-wide uppercase">
            Enterprise Administrator Access Required
          </h2>
          <p className="text-sm text-slate-300 mt-2 max-w-lg mx-auto">
            User Management, RBAC configuration, and round-robin sales queues are restricted exclusively to System Administrators.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="text-xs px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 font-mono">
              Logged in as: <strong className="text-white">{currentUser?.name}</strong> ({currentUser?.role})
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-inner">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                User Management & Access Authorization
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  Role-Based Access (7 Roles)
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage Admin, Manager, Sales, Accounts, Design, Service, and Production access with automatic Round-Robin distribution rules.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refreshUsers()}
            className="p-2.5 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 rounded-xl transition text-xs font-semibold flex items-center gap-1.5"
            title="Refresh Users"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleCleanupInactive}
            disabled={isCleaningInactive}
            className="px-3 py-2.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 rounded-xl transition text-xs font-bold flex items-center gap-1.5 shadow"
            title="Permanently remove all inactive dummy/test accounts with 0 leads"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>{isCleaningInactive ? 'Cleaning...' : 'Clean Up Inactive (0 Leads)'}</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl transition text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20 border border-blue-400/20"
          >
            <UserPlus className="w-4 h-4" />
            Add Enterprise User
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3 bg-blue-950/60 border border-blue-500/40 text-blue-200 text-xs font-semibold rounded-xl flex items-center gap-2 shadow-lg">
          <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
          {actionNotice}
        </div>
      )}

      {/* Role Summary Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { role: 'ADMIN', label: 'Admin User', count: users.filter(u => u.role === 'ADMIN').length, color: 'border-rose-500/30 bg-rose-500/5 text-rose-300' },
          { role: 'MANAGER', label: 'Manager User', count: users.filter(u => u.role === 'MANAGER').length, color: 'border-amber-500/30 bg-amber-500/5 text-amber-300' },
          { role: 'SALES', label: 'Sales Person', count: users.filter(u => u.role === 'SALES').length, color: 'border-blue-500/30 bg-blue-500/5 text-blue-300' },
          { role: 'ACCOUNTS', label: 'Account Personal', count: users.filter(u => u.role === 'ACCOUNTS').length, color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300' },
          { role: 'DESIGN', label: 'Design Personal', count: users.filter(u => u.role === 'DESIGN').length, color: 'border-purple-500/30 bg-purple-500/5 text-purple-300' },
          { role: 'SERVICE', label: 'Service Personal', count: users.filter(u => u.role === 'SERVICE').length, color: 'border-cyan-500/30 bg-cyan-500/5 text-cyan-300' },
          { role: 'PRODUCTION', label: 'Production Personal', count: users.filter(u => u.role === 'PRODUCTION').length, color: 'border-orange-500/30 bg-orange-500/5 text-orange-300' }
        ].map((item) => (
          <button
            key={item.role}
            onClick={() => setRoleFilter(roleFilter === item.role ? 'ALL' : item.role)}
            className={`p-3 rounded-xl border transition text-left ${item.color} ${roleFilter === item.role ? 'ring-2 ring-blue-500 shadow-md' : 'hover:opacity-90'}`}
          >
            <div className="text-[10px] uppercase font-bold text-slate-400">{item.label}</div>
            <div className="text-xl font-extrabold mt-1 text-white">{item.count}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Active Staff</div>
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone, role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-slate-400 font-semibold">Filter Role:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Roles ({users.length})</option>
            <option value="ADMIN">Admin User</option>
            <option value="MANAGER">Manager User</option>
            <option value="SALES">Sales Person</option>
            <option value="ACCOUNTS">Account Personal</option>
            <option value="DESIGN">Design Personal</option>
            <option value="SERVICE">Service Personal</option>
            <option value="PRODUCTION">Production Personal</option>
          </select>
        </div>
      </div>

      {/* Users Table with Visible Draggable Horizontal Scrollbar and Locked Column Layout */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="table-scrollbar overflow-x-auto overflow-y-auto max-h-[calc(100vh-290px)] min-h-[350px] pb-2 relative">
          <table className="min-w-[1260px] w-full table-fixed text-left text-xs text-slate-300">
            <colgroup>
              <col style={{ width: '240px' }} />
              <col style={{ width: '160px' }} />
              <col style={{ width: '140px' }} />
              <col style={{ width: '230px' }} />
              <col style={{ width: '110px' }} />
              <col style={{ width: '150px' }} />
              <col style={{ width: '100px' }} />
              <col style={{ width: '180px' }} />
            </colgroup>
            <thead className="sticky top-0 z-20 bg-slate-950 text-slate-300 font-bold uppercase tracking-wider text-[10px] border-b border-slate-800 shadow-md">
              <tr>
                <th className="py-3 px-4 bg-slate-950">Staff Member</th>
                <th className="py-3 px-4 bg-slate-950">Login ID (Mobile No)</th>
                <th className="py-3 px-4 bg-slate-950">Role & Authorization</th>
                <th className="py-3 px-4 bg-slate-950">Department & Designation</th>
                <th className="py-3 px-4 text-center bg-slate-950">Assigned Leads</th>
                <th className="py-3 px-4 text-center bg-slate-950">Round-Robin Ingestion</th>
                <th className="py-3 px-4 text-center bg-slate-950">Status</th>
                <th className="py-3 px-4 text-right sticky right-0 bg-slate-950 z-30 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No enterprise staff members found matching search filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {user.avatar && !user.avatar.includes('unsplash') ? (
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-700 shadow-sm shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600/30 via-slate-800 to-slate-900 border border-blue-500/40 flex items-center justify-center font-bold text-xs text-blue-300 shadow-sm shrink-0 uppercase tracking-wider">
                            {getInitials(user.name)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {user.name}
                            {currentUser?.id === user.id && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-500" />
                              {user.email}
                            </span>
                            {user.mailboxStatus?.hasGmailAppPassword && user.mailboxStatus?.sendEmailsFromPersonal ? (
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${
                                  user.mailboxStatus.gmailSyncStatus === 'CONNECTED'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : user.mailboxStatus.gmailSyncStatus === 'ERROR'
                                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                      : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                }`}
                                title={user.mailboxStatus.gmailLastError || 'Quotations & follow-ups send directly from this personal @aguatech.in email'}
                              >
                                {user.mailboxStatus.gmailSyncStatus === 'CONNECTED'
                                  ? 'Direct Mail Connected'
                                  : user.mailboxStatus.gmailSyncStatus === 'ERROR'
                                    ? 'Mail Error'
                                    : 'Direct Mail Ready'}
                              </span>
                            ) : user.mailboxStatus?.hasGmailAppPassword ? (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                                App Pwd Paused
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs">
                      <div className="flex items-center gap-1.5 text-cyan-300 font-bold bg-cyan-950/40 border border-cyan-800/40 px-2.5 py-1 rounded-lg w-fit">
                        <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{user.phone || 'No Mobile Set'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        <Key className="w-2.5 h-2.5 text-amber-400" />
                        <span>
                          Pwd: {user.isDefaultPassword ? 'Default (Aguatech@123)' : (user.hasPassword || user.passwordHash ? 'Configured (Custom)' : 'Default (Aguatech@123)')}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {getRoleBadge(user.role)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{user.designation || 'Specialist'}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span className="font-mono text-slate-300">{user.department}</span>
                        {(() => {
                          try {
                            const perms = user.permissionsJson ? JSON.parse(user.permissionsJson) : null;
                            if (perms?.additionalDepartments?.length > 0) {
                              return perms.additionalDepartments.map((d: string) => (
                                <span key={d} className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-bold">
                                  +{d}
                                </span>
                              ));
                            }
                          } catch (e) {}
                          return null;
                        })()}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 font-extrabold text-xs border border-blue-500/20">
                        {user.assignedLeadsCount || user._count?.assignedLeads || 0} Leads
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleLeadAssignment(user)}
                        disabled={user.role !== 'SALES' && user.role !== 'MANAGER' && user.role !== 'ADMIN'}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 mx-auto border ${
                          user.isAvailableForLeadAssignment
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        } ${user.role !== 'SALES' && user.role !== 'MANAGER' && user.role !== 'ADMIN' ? 'opacity-40 cursor-not-allowed' : ''}`}
                        title="Toggle whether Gmail/Inbound leads are distributed to this user in Round-Robin"
                      >
                        <Zap className={`w-3 h-3 ${user.isAvailableForLeadAssignment ? 'text-emerald-400 fill-emerald-400' : 'text-slate-500'}`} />
                        {user.isAvailableForLeadAssignment ? 'Active in Queue' : 'Paused'}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        user.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {user.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {user.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center align-middle sticky right-0 bg-slate-900 group-hover:bg-slate-850 z-10 shadow-[-6px_0_12px_rgba(0,0,0,0.6)] border-l border-slate-800 transition-colors">
                      <div className="flex flex-col gap-1 w-full max-w-[160px] mx-auto">
                        {/* Row 1: Primary Edit & Monitor */}
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => handleOpenEditUser(user)}
                            className="flex-1 text-[10px] font-semibold py-1 px-1.5 rounded-md border text-amber-400 border-amber-500/30 hover:bg-amber-500/10 transition flex items-center justify-center gap-1"
                            title="Edit user profile, phone, password & permissions"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {(currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER') && currentUser?.id !== user.id && (
                            <button
                              onClick={() => {
                                startSupervising(user.id);
                                notify(`Now viewing FlowERP through ${user.name}'s portal`);
                              }}
                              className="flex-1 text-[10px] font-semibold py-1 px-1.5 rounded-md border text-cyan-300 border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 transition flex items-center justify-center gap-1"
                              title={`Supervise & view ${user.name}'s portal perspective`}
                            >
                              <Eye className="w-3 h-3 text-cyan-400" />
                              <span>Monitor</span>
                            </button>
                          )}
                          {(user.assignedLeadsCount || user._count?.assignedLeads || 0) > 0 && (
                            <button
                              onClick={() => handleOpenManualReassign(user)}
                              className="text-[10px] font-semibold py-1 px-1.5 rounded-md border text-blue-400 border-blue-500/30 hover:bg-blue-500/10 transition flex items-center justify-center gap-1"
                              title="Reassign allocated leads"
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Row 2: Deactivate / Delete */}
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => handleToggleActiveStatus(user)}
                            className={`flex-1 text-[10px] font-semibold py-0.5 px-1.5 rounded-md border transition text-center ${
                              user.isActive 
                                ? 'text-rose-400 border-rose-500/30 hover:bg-rose-500/10' 
                                : 'text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10'
                            }`}
                          >
                            {user.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                          {currentUser?.id !== user.id && (
                            <button
                              onClick={() => setDeleteModalState({
                                isOpen: true,
                                userId: user.id,
                                userName: user.name,
                                userEmail: user.email,
                                leadsCount: user.assignedLeadsCount || user._count?.assignedLeads || 0
                              })}
                              className="p-1 rounded-md border border-slate-700 bg-slate-800 hover:bg-rose-950/40 hover:border-rose-800 text-slate-400 hover:text-rose-400 transition"
                              title={`Permanently delete user ${user.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">Create New Enterprise Staff</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kulkarni"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Company Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. sales@aguatech.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Login ID (Mobile Number) *
                    <span className="text-[10px] text-cyan-400 font-normal ml-1">(Primary Login ID)</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. +91-9822301760 or 9822301760"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  User Login Password *
                  <span className="text-[10px] text-amber-400 font-normal ml-1">
                    (Set as per user preference or default: Aguatech@123)
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 pr-10 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Enterprise Role *</label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-semibold"
                  >
                    <option value="ADMIN">Admin User</option>
                    <option value="MANAGER">Manager User</option>
                    <option value="SALES">Sales Person</option>
                    <option value="ACCOUNTS">Account Personal</option>
                    <option value="DESIGN">Design Personal</option>
                    <option value="SERVICE">Service Personal</option>
                    <option value="PRODUCTION">Production Personal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Department *</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-semibold"
                  >
                    <option value="SALES">SALES</option>
                    <option value="MANAGEMENT">MANAGEMENT</option>
                    <option value="ACCOUNTS">ACCOUNTS</option>
                    <option value="DESIGN">DESIGN</option>
                    <option value="SERVICE">SERVICE</option>
                    <option value="PRODUCTION">PRODUCTION</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Official Designation</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Sales Engineer (Electric Stackers)"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailableForLeadAssignment}
                    onChange={(e) => setIsAvailableForLeadAssignment(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-200">
                    Include in Gmail & Inbound Lead Round-Robin Distribution
                  </span>
                </label>
                <p className="text-[11px] text-slate-400 pl-6">
                  When enabled, incoming inquiries will automatically be routed one by one to this sales team member in sequence.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30"
                >
                  <UserPlus className="w-4 h-4" />
                  {isSubmitting ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Lead Reassignment Modal */}
      {showReassignModal && reassignUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <RotateCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Reassign Allocated Leads</h3>
                  <p className="text-[11px] text-slate-400">Manage {reassignUser.name}&apos;s existing leads & queue status</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowReassignModal(false); setReassignUser(null); }} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current Leads Banner */}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5 flex items-start gap-3">
              <Zap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-amber-200">
                  {reassignUser.name} currently has {reassignUser.assignedLeadsCount || reassignUser._count?.assignedLeads || 0} active leads
                </div>
                <p className="text-[11px] text-amber-300/80 mt-0.5">
                  {pauseQueueAfterReassign
                    ? 'You are pausing Round-Robin Ingestion for this user. Choose how their existing leads should be handled:'
                    : 'Select how you want to reassign this user’s existing leads across the team:'}
                </p>
              </div>
            </div>

            {/* Reassignment Options */}
            <div className="space-y-2.5 text-xs">
              {/* Option 1: Round-Robin Auto-Redistribute */}
              <label 
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  reassignMode === 'ROUND_ROBIN' 
                    ? 'bg-blue-600/10 border-blue-500/50 shadow-md' 
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="radio"
                  name="reassignMode"
                  value="ROUND_ROBIN"
                  checked={reassignMode === 'ROUND_ROBIN'}
                  onChange={() => setReassignMode('ROUND_ROBIN')}
                  className="mt-1 text-blue-600"
                />
                <div className="flex-1">
                  <div className="font-bold text-white flex items-center gap-2">
                    Distribute Evenly to Active Sales Team (Round-Robin)
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Automatically splits all active leads one-by-one across the remaining active sales team members.
                  </p>
                  {/* Preview active recipients */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {users
                      .filter(u => u.id !== reassignUser.id && u.isActive && u.isAvailableForLeadAssignment && ['SALES', 'MANAGER', 'ADMIN'].includes(u.role))
                      .map(u => (
                        <span key={u.id} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {u.name} ({u.assignedLeadsCount || 0})
                        </span>
                      ))}
                  </div>
                </div>
              </label>

              {/* Option 2: Specific Team Member */}
              <label 
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  reassignMode === 'SPECIFIC_USER' 
                    ? 'bg-blue-600/10 border-blue-500/50 shadow-md' 
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="radio"
                  name="reassignMode"
                  value="SPECIFIC_USER"
                  checked={reassignMode === 'SPECIFIC_USER'}
                  onChange={() => setReassignMode('SPECIFIC_USER')}
                  className="mt-1 text-blue-600"
                />
                <div className="flex-1">
                  <div className="font-bold text-white">Transfer All Leads to a Specific Sales Engineer</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Transfers 100% of this user’s leads to a single designated colleague.
                  </p>
                  {reassignMode === 'SPECIFIC_USER' && (
                    <div className="mt-2" onClick={(e) => e.preventDefault()}>
                      <SearchableSelect
                        value={targetUserId}
                        size="sm"
                        accentColor="blue"
                        placeholder="-- Search & Select Target Staff Member --"
                        searchPlaceholder="Search staff member name, role, email..."
                        options={users
                          .filter(u => u.id !== reassignUser.id && u.isActive && (u.isAvailableForLeadAssignment || ['SALES', 'MANAGER', 'ADMIN'].includes(u.role)))
                          .map((u): SearchableOption => ({
                            value: u.id,
                            label: u.name,
                            sublabel: [u.designation, u.email].filter(Boolean).join(' • '),
                            badge: u.role,
                            badgeColor: 'blue',
                            meta: `${u.assignedLeadsCount || 0} leads`,
                            keywords: [u.name, u.designation, u.role, u.email].filter(Boolean).join(' ')
                          }))}
                        onChange={(val) => setTargetUserId(val)}
                      />
                    </div>
                  )}
                </div>
              </label>

              {/* Option 3: Keep existing leads */}
              {pauseQueueAfterReassign && (
                <label 
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    reassignMode === 'KEEP_LEADS' 
                      ? 'bg-blue-600/10 border-blue-500/50 shadow-md' 
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="reassignMode"
                    value="KEEP_LEADS"
                    checked={reassignMode === 'KEEP_LEADS'}
                    onChange={() => setReassignMode('KEEP_LEADS')}
                    className="mt-1 text-blue-600"
                  />
                  <div className="flex-1">
                    <div className="font-bold text-white">Keep Current Leads (Only Pause Future Ingestion)</div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {reassignUser.name} will keep their existing {reassignUser.assignedLeadsCount || 0} leads, but will not receive any new leads from Gmail or marketplace scrapers.
                    </p>
                  </div>
                </label>
              )}
            </div>

            {/* Internal Discussion / Reason Note */}
            {reassignMode !== 'KEEP_LEADS' && (
              <div>
                <label className="block text-slate-300 font-semibold mb-1 text-xs">
                  Internal Discussion / Transfer Note *
                </label>
                <input
                  type="text"
                  value={reassignNotes}
                  onChange={(e) => setReassignNotes(e.target.value)}
                  placeholder="e.g. Sales team rebalance due to annual leave"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => { setShowReassignModal(false); setReassignUser(null); }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isReassigning}
                onClick={handleExecuteReassign}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <RotateCw className={`w-4 h-4 ${isReassigning ? 'animate-spin' : ''}`} />
                {isReassigning 
                  ? 'Processing...' 
                  : reassignMode === 'KEEP_LEADS' 
                    ? 'Pause Queue Only' 
                    : `Reassign ${reassignUser.assignedLeadsCount || 0} Leads`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Profile & Multi-Department Access Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl p-6 shadow-2xl relative space-y-5 scrollbar-thin scrollbar-thumb-slate-700">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Edit User Profile & Access Authorization</h3>
                  <p className="text-xs text-slate-400">Configure personal contact info and cross-department permissions</p>
                </div>
              </div>
              <button 
                onClick={() => setEditingUser(null)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-4 text-xs">
              {/* Basic Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. Yogesh Patil"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Company Email *</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="e.g. admin@aguatech.in"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Login ID (Mobile / WhatsApp Number) *
                    <span className="text-[10px] text-cyan-400 font-normal ml-1">(Primary Login ID)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91-7030914657"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Reset / Update Password
                    <span className="text-[10px] text-amber-400 font-normal ml-1">(Leave blank to keep existing password)</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showEditPassword ? "text" : "password"}
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="Enter new password as per user preference"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 pr-10 text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Official Designation</label>
                  <input
                    type="text"
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    placeholder="e.g. Managing Director & Systems Administrator"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Personal Google Workspace Mailbox (Option B) */}
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-indigo-500/30 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-indigo-400" />
                    <div>
                      <div className="font-bold text-slate-200 text-xs">
                        Personal Google Workspace Mailbox (Direct Email & Thread Sync)
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Send quotations & automated follow-ups directly From <span className="text-indigo-300 font-mono">{editEmail || 'user@aguatech.in'}</span> instead of info@aguatech.in (keeping info@aguatech.in in CC).
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      editMailboxSyncStatus === 'CONNECTED'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : editMailboxSyncStatus === 'ERROR'
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                          : editHasAppPassword
                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {editMailboxSyncStatus === 'CONNECTED'
                      ? 'Verified Connected'
                      : editMailboxSyncStatus === 'ERROR'
                        ? 'Connection Error'
                        : editHasAppPassword
                          ? 'App Password Saved'
                          : 'Fallback: info@aguatech.in'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                      16-Digit Google App Password{' '}
                      <span className="text-amber-400 font-normal">(NOT FlowERP login password)</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showEditAppPassword ? 'text' : 'password'}
                        value={editAppPassword}
                        onChange={(e) => setEditAppPassword(e.target.value)}
                        placeholder={
                          editHasAppPassword
                            ? '•••••••••••••••• (Saved — leave blank to keep)'
                            : 'e.g. abcd efgh ijkl mnop'
                        }
                        autoComplete="new-password"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 pr-9 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditAppPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        title={showEditAppPassword ? 'Hide App Password' : 'Show App Password'}
                      >
                        {showEditAppPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestPersonalMailbox}
                      disabled={isTestingMailbox || (!editAppPassword.trim() && !editHasAppPassword)}
                      className="flex-1 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/35 disabled:opacity-40 text-indigo-300 border border-indigo-500/40 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {isTestingMailbox ? 'Verifying...' : 'Save & Test SMTP/IMAP'}
                    </button>
                    {editHasAppPassword && (
                      <button
                        type="button"
                        onClick={handleClearPersonalMailbox}
                        disabled={isTestingMailbox}
                        className="px-2.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-[11px] font-semibold transition"
                        title="Remove saved Google App Password"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <label className="flex items-start gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editSendFromPersonal}
                    onChange={(e) => setEditSendFromPersonal(e.target.checked)}
                    disabled={!editHasAppPassword && !editAppPassword.trim()}
                    className="mt-0.5 rounded border-slate-700 text-indigo-500 focus:ring-0 disabled:opacity-40"
                  />
                  <span className="text-[11px] text-slate-300">
                    <strong>Enable Sending From Personal Email</strong> — When active, quotations, replies, and automated CRM follow-ups for leads assigned to {editName || 'this user'} go out From <span className="font-mono text-indigo-300">{editEmail || 'their @aguatech.in'}</span>.
                  </span>
                </label>

                {mailboxTestFeedback && (
                  <div
                    className={`p-2 rounded-lg text-[11px] flex items-start gap-2 border ${
                      mailboxTestFeedback.ok
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {mailboxTestFeedback.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <span>{mailboxTestFeedback.message}</span>
                  </div>
                )}

                {!mailboxTestFeedback && editMailboxLastError && (
                  <div className="p-2 rounded-lg text-[11px] bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Last error: {editMailboxLastError}</span>
                  </div>
                )}
              </div>

              {/* Primary Role & Primary Department */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Primary Enterprise Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="ADMIN">ADMIN (Full Enterprise Superuser)</option>
                    <option value="MANAGER">MANAGER (Operations & Sales Manager)</option>
                    <option value="SALES">SALES (Sales Engineer / Inbound Desk)</option>
                    <option value="ACCOUNTS">ACCOUNTS (Finance & Invoicing Controller)</option>
                    <option value="DESIGN">DESIGN (CAD / SolidWorks Engineer)</option>
                    <option value="SERVICE">SERVICE (Warranty & AMC Specialist)</option>
                    <option value="PRODUCTION">PRODUCTION (Works & Shop Floor Superintendent)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Primary Department</label>
                  <select
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="MANAGEMENT">MANAGEMENT</option>
                    <option value="SALES">SALES</option>
                    <option value="ACCOUNTS">ACCOUNTS</option>
                    <option value="DESIGN">DESIGN</option>
                    <option value="PRODUCTION">PRODUCTION</option>
                    <option value="SERVICE">SERVICE</option>
                    <option value="PROCUREMENT">PROCUREMENT</option>
                    <option value="QUALITY">QUALITY</option>
                  </select>
                </div>
              </div>

              {/* Cross-Department Authorizations (Multi-allocation) */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-200 font-bold text-xs">
                    Multi-Department Allocation & Access Permissions
                  </label>
                  <span className="text-[10px] text-blue-400 font-medium">
                    {editAdditionalDepartments.length} additional department(s) enabled
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Allow this user to operate across multiple enterprise modules (e.g. Sales Manager + Admin System Administration, or Sales Engineer + Accounts):
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {ALL_DEPARTMENTS.map((dept) => {
                    const isChecked = editAdditionalDepartments.includes(dept.key) || editDepartment === dept.key;
                    const isPrimary = editDepartment === dept.key;
                    return (
                      <label
                        key={dept.key}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                          isPrimary
                            ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                            : isChecked
                            ? 'bg-purple-500/10 border-purple-500/40 text-purple-300'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isPrimary}
                          onChange={() => toggleAdditionalDepartment(dept.key)}
                          className="mt-0.5 rounded border-slate-700 text-blue-600 focus:ring-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-white flex items-center gap-1.5">
                            {dept.label}
                            {isPrimary && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-400 font-bold">
                                PRIMARY
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">{dept.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Round-Robin Queue Setting */}
              <div className="pt-2 border-t border-slate-800">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700">
                  <input
                    type="checkbox"
                    checked={editIsAvailableForLeadAssignment}
                    onChange={(e) => setEditIsAvailableForLeadAssignment(e.target.checked)}
                    className="mt-0.5 rounded border-slate-700 text-emerald-500 focus:ring-0"
                  />
                  <div>
                    <span className="font-bold text-slate-200">Include in Gmail & Inbound Lead Round-Robin Queue</span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      When checked, new incoming inquiries from Gmail, IndiaMART, and TradeIndia will be routed one by one to this user.
                    </p>
                  </div>
                </label>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30"
                >
                  <Check className="w-4 h-4" />
                  {isSavingEdit ? 'Saving Profile...' : 'Save Profile & Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Audit Reason Modal */}
      <DeleteAuditModal
        isOpen={deleteModalState.isOpen}
        onClose={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmDeleteUser}
        itemType="Enterprise User Account"
        itemNumber={deleteModalState.userEmail}
        partyName={deleteModalState.userName}
        amount={deleteModalState.leadsCount > 0 ? `${deleteModalState.leadsCount} Allocated Leads` : undefined}
        isTestEntry={deleteModalState.leadsCount === 0}
      />
    </div>
  );
};

