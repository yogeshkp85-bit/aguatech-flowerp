import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { User, UserRole } from '../types';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  switchUser: (userId: string) => void;
  canAccessTab: (tabId: string) => boolean;
  getDefaultTabForRole: (role?: UserRole) => string;
  refreshUsers: () => Promise<void>;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => void;
  updateUserPassword: (userId: string, newPassword: string) => Promise<boolean>;
  isSupervising: boolean;
  originalAdminUser: User | null;
  startSupervising: (targetUserId: string) => void;
  exitSupervision: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Default fallback user (Admin - Yogesh Patil)
const DEFAULT_USER: User = {
  id: 'default-admin',
  name: 'Yogesh Patil',
  email: 'admin@aguatech.in',
  phone: '+91-7030914657',
  role: 'ADMIN',
  department: 'MANAGEMENT',
  designation: 'Managing Director & Systems Administrator',
  isActive: true,
  isAvailableForLeadAssignment: true,
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'
};

// Role permissions mapping (Lead Ingestion, Users, and Automation are strictly restricted to ADMIN)
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'inbound', 'leads', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 
    'reports', 'automation', 'users'
  ],
  MANAGER: [
    'leads', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports'
  ],
  SALES: [
    'leads', 'sales', 'whatsapp', 'calendar', 'reports'
  ],
  ACCOUNTS: [
    'accounting', 'sales', 'masters', 'calendar', 'reports'
  ],
  DESIGN: [
    'production', 'quality', 'masters', 'calendar', 'reports'
  ],
  SERVICE: [
    'warranty', 'inventory', 'whatsapp', 'calendar', 'reports'
  ],
  PRODUCTION: [
    'production', 'quality', 'inventory', 'procurement', 'calendar', 'reports'
  ]
};

// Department to tabs mapping for multi-department allocations
const DEPARTMENT_TABS: Record<string, string[]> = {
  MANAGEMENT: ['leads', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports'],
  SALES: ['leads', 'sales', 'whatsapp', 'calendar', 'reports'],
  ACCOUNTS: ['accounting', 'sales', 'masters', 'calendar', 'reports'],
  DESIGN: ['production', 'quality', 'masters', 'calendar', 'reports'],
  SERVICE: ['warranty', 'inventory', 'whatsapp', 'calendar', 'reports'],
  PRODUCTION: ['production', 'quality', 'inventory', 'procurement', 'calendar', 'reports'],
  PROCUREMENT: ['procurement', 'inventory', 'masters', 'calendar', 'reports'],
  QUALITY: ['quality', 'production', 'warranty', 'calendar', 'reports'],
  ADMIN: ['inbound', 'leads', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports', 'automation', 'users']
};

export const getDefaultTabForRole = (role?: UserRole): string => {
  switch (role) {
    case 'ADMIN': return 'leads';
    case 'MANAGER': return 'leads';
    case 'SALES': return 'leads';
    case 'ACCOUNTS': return 'accounting';
    case 'PRODUCTION': return 'production';
    case 'DESIGN': return 'production';
    case 'SERVICE': return 'warranty';
    default: return 'leads';
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [originalAdminUser, setOriginalAdminUser] = useState<User | null>(null);

  const isSupervising = !!originalAdminUser && originalAdminUser.id !== currentUser?.id;

  const refreshUsers = async () => {
    try {
      const res = await axios.get('/api/users');
      const userList: User[] = Array.isArray(res.data) 
        ? res.data 
        : (Array.isArray(res.data?.users) ? res.data.users : []);

      if (userList.length > 0) {
        setUsers(userList);
        
        // Restore supervision state if present
        const savedSupervisorId = localStorage.getItem('aguatech_supervising_admin_id');
        const savedActiveId = localStorage.getItem('aguatech_active_user_id');

        if (savedSupervisorId) {
          const supervisor = userList.find((u: User) => u.id === savedSupervisorId);
          if (supervisor) {
            setOriginalAdminUser(supervisor);
          }
        }

        const activeFound = userList.find((u: User) => u.id === savedActiveId);
        if (activeFound) {
          setCurrentUser(activeFound);
        } else {
          // Default to Admin Yogesh Patil
          const adminFound = userList.find((u: User) => u.role === 'ADMIN') || userList[0];
          setCurrentUser(adminFound);
          localStorage.setItem('aguatech_active_user_id', adminFound.id);
        }
      } else {
        setUsers([]);
        setCurrentUser(DEFAULT_USER);
      }
    } catch (err) {
      console.warn('Notice: AuthContext user fetch:', err);
      setCurrentUser(DEFAULT_USER);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const login = async (identifier: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const res = await axios.post('/api/users/login', { identifier, password });
      if (res.data?.success && res.data?.user) {
        const loggedUser: User = res.data.user;
        setCurrentUser(loggedUser);
        setOriginalAdminUser(null);
        localStorage.removeItem('aguatech_supervising_admin_id');
        localStorage.setItem('aguatech_active_user_id', loggedUser.id);
        if (res.data.token) {
          localStorage.setItem('aguatech_auth_token', res.data.token);
        }
        await refreshUsers();
        return { success: true, user: loggedUser };
      }
      return { success: false, error: 'Login failed. Please check credentials.' };
    } catch (err: any) {
      const errMsg = err.response?.data?.error || err.message || 'Authentication failed';
      return { success: false, error: errMsg };
    }
  };

  const logout = () => {
    localStorage.removeItem('aguatech_active_user_id');
    localStorage.removeItem('aguatech_auth_token');
    localStorage.removeItem('aguatech_supervising_admin_id');
    setOriginalAdminUser(null);
    setCurrentUser(null);
  };

  const updateUserPassword = async (userId: string, newPassword: string): Promise<boolean> => {
    try {
      await axios.put(`/api/users/${userId}/password`, { password: newPassword });
      return true;
    } catch (e) {
      console.error('Password update failed:', e);
      return false;
    }
  };

  const startSupervising = (targetUserId: string) => {
    const target = users.find(u => u.id === targetUserId);
    if (!target) return;

    // Only allow Admin or Manager to initiate supervision
    const activeIsSuperUser = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';
    if (!originalAdminUser && activeIsSuperUser) {
      setOriginalAdminUser(currentUser);
      localStorage.setItem('aguatech_supervising_admin_id', currentUser.id);
    }

    setCurrentUser(target);
    localStorage.setItem('aguatech_active_user_id', target.id);
  };

  const exitSupervision = () => {
    if (originalAdminUser) {
      setCurrentUser(originalAdminUser);
      localStorage.setItem('aguatech_active_user_id', originalAdminUser.id);
      localStorage.removeItem('aguatech_supervising_admin_id');
      setOriginalAdminUser(null);
    }
  };

  const switchUser = (userId: string) => {
    const selected = users.find(u => u.id === userId);
    if (!selected) return;

    const currentIsSupervisor = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';
    if (!originalAdminUser && currentIsSupervisor && selected.role !== 'ADMIN') {
      setOriginalAdminUser(currentUser);
      localStorage.setItem('aguatech_supervising_admin_id', currentUser.id);
    } else if (selected.role === 'ADMIN' && originalAdminUser?.role === 'ADMIN') {
      setOriginalAdminUser(null);
      localStorage.removeItem('aguatech_supervising_admin_id');
    }

    setCurrentUser(selected);
    localStorage.setItem('aguatech_active_user_id', selected.id);
  };

  const canAccessTab = (tabId: string): boolean => {
    if (!currentUser) return false;

    // Strict Admin-Only Modules: User Management, Inbound Webhooks/IMAP sync, and Visual Automation Canvas
    if (tabId === 'users' || tabId === 'inbound' || tabId === 'automation') {
      return currentUser.role === 'ADMIN';
    }

    // Admin always has full access to all operational modules
    if (currentUser.role === 'ADMIN') return true;

    const allowed = new Set(ROLE_PERMISSIONS[currentUser.role] || []);

    // Include primary department tabs
    if (currentUser.department && DEPARTMENT_TABS[currentUser.department]) {
      DEPARTMENT_TABS[currentUser.department].forEach(t => allowed.add(t));
    }

    // Check custom permissions & cross-department access from permissionsJson
    if (currentUser.permissionsJson) {
      try {
        const perms = JSON.parse(currentUser.permissionsJson);
        if (Array.isArray(perms.additionalDepartments)) {
          perms.additionalDepartments.forEach((dept: string) => {
            (DEPARTMENT_TABS[dept.toUpperCase()] || []).forEach(t => allowed.add(t));
          });
        }
        if (Array.isArray(perms.additionalRoles)) {
          perms.additionalRoles.forEach((r: UserRole) => {
            (ROLE_PERMISSIONS[r] || []).forEach(t => allowed.add(t));
          });
        }
        if (Array.isArray(perms.additionalTabs)) {
          perms.additionalTabs.forEach((t: string) => allowed.add(t));
        }
      } catch (e) {}
    }

    // Hard Security Guardrail: Non-admin users can never access admin-only tabs even if present in JSON
    allowed.delete('users');
    allowed.delete('inbound');
    allowed.delete('automation');

    return allowed.has(tabId);
  };

  return (
    <AuthContext.Provider value={{ 
      currentUser, 
      users, 
      switchUser, 
      canAccessTab, 
      getDefaultTabForRole,
      refreshUsers, 
      isLoading,
      login,
      logout,
      updateUserPassword,
      isSupervising,
      originalAdminUser,
      startSupervising,
      exitSupervision
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

