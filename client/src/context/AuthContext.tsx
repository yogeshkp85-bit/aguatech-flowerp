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
  isLocalhost: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  quickLoginLocalhost: (userId?: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => void;
  updateUserPassword: (userId: string, newPassword: string, currentPassword?: string) => Promise<{ success: boolean; error?: string }>;
  isSupervising: boolean;
  isRealAdmin: boolean;
  originalAdminUser: User | null;
  startSupervising: (targetUserId: string) => void;
  exitSupervision: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_ACTIVE_USER_KEY = 'aguatech_active_user_id';
const STORAGE_AUTH_TOKEN_KEY = 'aguatech_auth_token';
const STORAGE_SUPERVISING_ADMIN_KEY = 'aguatech_supervising_admin_id';

export const isLocalhostEnvironment = (): boolean => {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
};

// Role permissions mapping (Lead Ingestion, Users, and Automation are strictly restricted to ADMIN)
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'inbound', 'leads', 'campaigns', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 
    'reports', 'automation', 'users'
  ],
  MANAGER: [
    'leads', 'campaigns', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 
    'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports'
  ],
  SALES: [
    'leads', 'sales', 'whatsapp', 'calendar', 'reports'
  ],
  ACCOUNTS: [
    'accounting', 'sales', 'leads', 'masters', 'calendar', 'reports'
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
  MANAGEMENT: ['leads', 'campaigns', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports'],
  SALES: ['leads', 'sales', 'whatsapp', 'calendar', 'reports'],
  ACCOUNTS: ['accounting', 'sales', 'leads', 'masters', 'calendar', 'reports'],
  DESIGN: ['production', 'quality', 'masters', 'calendar', 'reports'],
  SERVICE: ['warranty', 'inventory', 'whatsapp', 'calendar', 'reports'],
  PRODUCTION: ['production', 'quality', 'inventory', 'procurement', 'calendar', 'reports'],
  PROCUREMENT: ['procurement', 'inventory', 'masters', 'calendar', 'reports'],
  QUALITY: ['quality', 'production', 'warranty', 'calendar', 'reports'],
  ADMIN: ['inbound', 'leads', 'campaigns', 'whatsapp', 'calendar', 'masters', 'sales', 'procurement', 'production', 'quality', 'inventory', 'warranty', 'accounting', 'reports', 'automation', 'users']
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

  const isLocalhost = isLocalhostEnvironment();
  const isSupervising = !!originalAdminUser && originalAdminUser.id !== currentUser?.id;
  const isRealAdmin = currentUser?.role === 'ADMIN' || originalAdminUser?.role === 'ADMIN';

  const clearSessionStorage = () => {
    localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
    localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
    localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
  };

  const pickDefaultLocalhostUser = (userList: User[]): User | null => {
    return (
      userList.find((u: User) => u.role === 'ADMIN' && u.isActive !== false) ||
      userList.find((u: User) => u.isActive !== false) ||
      userList[0] ||
      null
    );
  };

  const establishLocalhostSession = (targetUser: User) => {
    const localToken = `aguatech-session-${targetUser.id}-localhost-${Date.now()}`;
    localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
    localStorage.setItem(STORAGE_ACTIVE_USER_KEY, targetUser.id);
    localStorage.setItem(STORAGE_AUTH_TOKEN_KEY, localToken);
    setOriginalAdminUser(null);
    setCurrentUser(targetUser);
  };

  const loadAuthenticatedSession = async (authenticatedFallback?: User): Promise<void> => {
    const savedActiveId = localStorage.getItem(STORAGE_ACTIVE_USER_KEY);
    const savedAuthToken = localStorage.getItem(STORAGE_AUTH_TOKEN_KEY);
    const savedSupervisorId = localStorage.getItem(STORAGE_SUPERVISING_ADMIN_KEY);

    // On production hosts, require BOTH an active user ID and a real login token to keep a session alive.
    // On localhost testing, allow auto-sign-in without requiring Login ID & Password.
    if ((!savedActiveId || !savedAuthToken) && !isLocalhost) {
      clearSessionStorage();
      setUsers([]);
      setOriginalAdminUser(null);
      setCurrentUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await axios.get('/api/users', { timeout: 12000 });
      const userList: User[] = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.users) ? res.data.users : []);

      if (userList.length === 0) {
        if (authenticatedFallback && authenticatedFallback.isActive !== false) {
          setCurrentUser(authenticatedFallback);
        } else {
          clearSessionStorage();
          setUsers([]);
          setOriginalAdminUser(null);
          setCurrentUser(null);
        }
        return;
      }

      setUsers(userList);

      // Localhost bypass: automatically enter as Admin (or saved valid user) without ID & Password prompt
      if (isLocalhost && (!savedActiveId || !savedAuthToken)) {
        const autoUser = (authenticatedFallback && authenticatedFallback.isActive !== false)
          ? authenticatedFallback
          : pickDefaultLocalhostUser(userList);
        if (autoUser) {
          establishLocalhostSession(autoUser);
        } else {
          clearSessionStorage();
          setOriginalAdminUser(null);
          setCurrentUser(null);
        }
        return;
      }

      let validSupervisor: User | null = null;
      if (savedSupervisorId) {
        const foundSupervisor = userList.find(
          (u: User) => u.id === savedSupervisorId && u.role === 'ADMIN' && u.isActive !== false
        );
        if (!foundSupervisor) {
          if (isLocalhost) {
            const autoUser = pickDefaultLocalhostUser(userList);
            if (autoUser) {
              establishLocalhostSession(autoUser);
              return;
            }
          }
          // Supervision origin missing, inactive, or non-Admin -> terminate unverified supervision state
          clearSessionStorage();
          setOriginalAdminUser(null);
          setCurrentUser(null);
          return;
        }
        validSupervisor = foundSupervisor;
      }

      const activeFound = userList.find(
        (u: User) => u.id === savedActiveId && u.isActive !== false
      );
      if (!activeFound) {
        if (isLocalhost) {
          const autoUser = pickDefaultLocalhostUser(userList);
          if (autoUser) {
            establishLocalhostSession(autoUser);
            return;
          }
        }
        clearSessionStorage();
        setOriginalAdminUser(null);
        setCurrentUser(null);
        return;
      }

      // Bind token ownership to the logged-in user (or supervising Admin)
      const sessionOwnerId = validSupervisor ? validSupervisor.id : activeFound.id;
      if (
        savedAuthToken &&
        savedAuthToken.startsWith('aguatech-session-') &&
        !savedAuthToken.startsWith(`aguatech-session-${sessionOwnerId}-`)
      ) {
        if (isLocalhost) {
          const autoUser = pickDefaultLocalhostUser(userList);
          if (autoUser) {
            establishLocalhostSession(autoUser);
            return;
          }
        }
        clearSessionStorage();
        setOriginalAdminUser(null);
        setCurrentUser(null);
        return;
      }

      setOriginalAdminUser(validSupervisor);
      setCurrentUser(activeFound);
    } catch (err) {
      console.warn('Notice: AuthContext user fetch:', err);
      if (authenticatedFallback && authenticatedFallback.isActive !== false) {
        setOriginalAdminUser(null);
        setCurrentUser(authenticatedFallback);
      } else {
        setOriginalAdminUser(null);
        setCurrentUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUsers = async () => {
    await loadAuthenticatedSession();
  };

  useEffect(() => {
    loadAuthenticatedSession();
  }, []);

  const login = async (identifier: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const res = await axios.post('/api/users/login', { identifier, password });
      if (res.data?.success && res.data?.user) {
        const loggedUser: User = res.data.user;
        const issuedToken = res.data.token || `aguatech-session-${loggedUser.id}-${Date.now()}`;
        localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
        localStorage.setItem(STORAGE_ACTIVE_USER_KEY, loggedUser.id);
        localStorage.setItem(STORAGE_AUTH_TOKEN_KEY, issuedToken);
        await loadAuthenticatedSession(loggedUser);
        return { success: true, user: loggedUser };
      }
      return { success: false, error: 'Login failed. Please check credentials.' };
    } catch (err: any) {
      const errMsg = err.response?.data?.error || err.message || 'Authentication failed';
      return { success: false, error: errMsg };
    }
  };

  const quickLoginLocalhost = async (userId?: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    if (!isLocalhost) {
      return { success: false, error: 'Direct passwordless login is only enabled on localhost.' };
    }
    try {
      const res = await axios.get('/api/users', { timeout: 12000 });
      const userList: User[] = Array.isArray(res.data)
        ? res.data
        : (Array.isArray(res.data?.users) ? res.data.users : []);
      setUsers(userList);

      const target = userId
        ? userList.find((u: User) => u.id === userId && u.isActive !== false)
        : pickDefaultLocalhostUser(userList);

      if (!target) {
        return { success: false, error: 'No active user account found for localhost quick entry.' };
      }

      establishLocalhostSession(target);
      return { success: true, user: target };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to load local users.' };
    }
  };

  const logout = () => {
    clearSessionStorage();
    setOriginalAdminUser(null);
    setCurrentUser(null);
    if (!isLocalhost) {
      setUsers([]);
    }
  };

  const updateUserPassword = async (
    userId: string,
    newPassword: string,
    currentPassword?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await axios.put(`/api/users/${userId}/password`, {
        password: newPassword,
        ...(currentPassword !== undefined ? { currentPassword } : {})
      });
      if (res.data?.success) {
        await refreshUsers();
        return { success: true };
      }
      return { success: false, error: res.data?.error || 'Failed to update password.' };
    } catch (e: any) {
      const errMsg = e.response?.data?.error || e.message || 'Password update failed.';
      console.error('Password update failed:', errMsg);
      return { success: false, error: errMsg };
    }
  };

  const startSupervising = (targetUserId: string) => {
    // Strictly only Admin (Yogesh Patil) can initiate or continue Supervision watch mode
    const adminActor =
      originalAdminUser?.role === 'ADMIN'
        ? originalAdminUser
        : currentUser?.role === 'ADMIN'
          ? currentUser
          : null;

    if (!adminActor) return;

    const target = users.find(u => u.id === targetUserId);
    if (!target) return;

    if (target.id === adminActor.id) {
      setOriginalAdminUser(null);
      localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
    } else {
      setOriginalAdminUser(adminActor);
      localStorage.setItem(STORAGE_SUPERVISING_ADMIN_KEY, adminActor.id);
    }

    setCurrentUser(target);
    localStorage.setItem(STORAGE_ACTIVE_USER_KEY, target.id);
  };

  const exitSupervision = () => {
    if (originalAdminUser) {
      setCurrentUser(originalAdminUser);
      localStorage.setItem(STORAGE_ACTIVE_USER_KEY, originalAdminUser.id);
      localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
      setOriginalAdminUser(null);
    }
  };

  const switchUser = (userId: string) => {
    // Strictly only Admin (Yogesh Patil) can live-switch between staff accounts in running mode
    const adminActor =
      originalAdminUser?.role === 'ADMIN'
        ? originalAdminUser
        : currentUser?.role === 'ADMIN'
          ? currentUser
          : null;

    if (!adminActor) return;

    const selected = users.find(u => u.id === userId);
    if (!selected) return;

    if (selected.id === adminActor.id) {
      setOriginalAdminUser(null);
      localStorage.removeItem(STORAGE_SUPERVISING_ADMIN_KEY);
    } else {
      setOriginalAdminUser(adminActor);
      localStorage.setItem(STORAGE_SUPERVISING_ADMIN_KEY, adminActor.id);
    }

    setCurrentUser(selected);
    localStorage.setItem(STORAGE_ACTIVE_USER_KEY, selected.id);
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
      isLocalhost,
      login,
      quickLoginLocalhost,
      logout,
      updateUserPassword,
      isSupervising,
      isRealAdmin,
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

