import React, { useState } from 'react';
import axios from 'axios';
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
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { User, UserRole } from '../types';

export const UserManagementView: React.FC = () => {
  const { users, refreshUsers, currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [role, setRole] = useState<UserRole>('SALES');
  const [department, setDepartment] = useState<string>('SALES');
  const [designation, setDesignation] = useState<string>('');
  const [isAvailableForLeadAssignment, setIsAvailableForLeadAssignment] = useState<boolean>(true);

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

    try {
      setIsSubmitting(true);
      await axios.post('/api/users', {
        name,
        email,
        phone,
        role,
        department,
        designation,
        isAvailableForLeadAssignment
      });
      notify(`User ${name} created successfully.`);
      setShowAddModal(false);
      // Reset
      setName('');
      setEmail('');
      setPhone('');
      setDesignation('');
      await refreshUsers();
    } catch (err: any) {
      alert(`Failed to create user: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLeadAssignment = async (user: User) => {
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

  const handleToggleActiveStatus = async (user: User) => {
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

      {/* Users Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role & Authorization</th>
                <th className="py-3 px-4">Department & Designation</th>
                <th className="py-3 px-4 text-center">Assigned Leads</th>
                <th className="py-3 px-4 text-center">Round-Robin Ingestion</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No enterprise staff members found matching search filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0284c7&color=fff`}
                          alt={user.name}
                          className="w-9 h-9 rounded-full object-cover border border-slate-700 shadow-sm"
                        />
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {user.name}
                            {currentUser?.id === user.id && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-500" />
                              {user.email}
                            </span>
                            {user.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-500" />
                                {user.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {getRoleBadge(user.role)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{user.designation || 'Specialist'}</div>
                      <div className="text-[11px] text-slate-400">{user.department}</div>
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

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleToggleActiveStatus(user)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition ${
                          user.isActive 
                            ? 'text-rose-400 border-rose-500/30 hover:bg-rose-500/10' 
                            : 'text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10'
                        }`}
                      >
                        {user.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Company Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="ramesh@aguatech.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91-9822301760"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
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
    </div>
  );
};

