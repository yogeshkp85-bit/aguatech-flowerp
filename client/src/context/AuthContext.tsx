import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { User, UserRole } from '../types';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  switchUser: (userId: string) => void;
  canAccessTab: (tabId: string) => boolean;
  refreshUsers: () => Promise<void>;
  isLoading: boolean;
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

// Role permissions mapping (Lead Ingestion & Portal is strictly restricted to ADMIN)
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'inbound', 'leads', 'whatsapp', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 
    'reports', 'automation', 'users'
  ],
  MANAGER: [
    'leads', 'whatsapp', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'reports', 'users'
  ],
  SALES: [
    'leads', 'sales', 'whatsapp', 'reports'
  ],
  ACCOUNTS: [
    'accounting', 'sales', 'reports', 'masters'
  ],
  DESIGN: [
    'production', 'quality', 'masters', 'reports'
  ],
  SERVICE: [
    'warranty', 'inventory', 'whatsapp', 'reports'
  ],
  PRODUCTION: [
    'production', 'quality', 'inventory', 'procurement', 'reports'
  ]
};

// Department to tabs mapping for multi-department allocations
const DEPARTMENT_TABS: Record<string, string[]> = {
  MANAGEMENT: ['leads', 'whatsapp', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports', 'automation', 'users'],
  SALES: ['leads', 'sales', 'whatsapp', 'reports'],
  ACCOUNTS: ['accounting', 'sales', 'reports', 'masters'],
  DESIGN: ['production', 'quality', 'masters', 'reports'],
  SERVICE: ['warranty', 'inventory', 'whatsapp', 'reports'],
  PRODUCTION: ['production', 'quality', 'inventory', 'procurement', 'reports'],
  PROCUREMENT: ['procurement', 'inventory', 'masters', 'reports'],
  QUALITY: ['quality', 'production', 'warranty', 'reports'],
  ADMIN: ['inbound', 'leads', 'whatsapp', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports', 'automation', 'users']
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUsers = async () => {
    try {
      const res = await axios.get('/api/users');
      if (res.data?.users && res.data.users.length > 0) {
        setUsers(res.data.users);
        
        // Restore from localStorage or pick the first user / saved user
        const savedUserId = localStorage.getItem('aguatech_active_user_id');
        const found = res.data.users.find((u: User) => u.id === savedUserId);
        if (found) {
          setCurrentUser(found);
        } else {
          setCurrentUser(res.data.users[0]);
          localStorage.setItem('aguatech_active_user_id', res.data.users[0].id);
        }
      } else {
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

  const switchUser = (userId: string) => {
    const selected = users.find(u => u.id === userId);
    if (selected) {
      setCurrentUser(selected);
      localStorage.setItem('aguatech_active_user_id', selected.id);
    }
  };

  const canAccessTab = (tabId: string): boolean => {
    if (!currentUser) return true;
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

    return allowed.has(tabId);
  };

  return (
    <AuthContext.Provider value={{ currentUser, users, switchUser, canAccessTab, refreshUsers, isLoading }}>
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

