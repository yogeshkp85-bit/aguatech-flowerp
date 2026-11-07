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

// Role permissions mapping
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'inbound', 'leads', 'whatsapp', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 
    'reports', 'automation', 'users'
  ],
  MANAGER: [
    'inbound', 'leads', 'whatsapp', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'reports', 'users'
  ],
  SALES: [
    'leads', 'inbound', 'sales', 'whatsapp', 'reports'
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
    const allowed = ROLE_PERMISSIONS[currentUser.role] || [];
    return allowed.includes(tabId);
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

