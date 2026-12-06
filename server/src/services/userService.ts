import { prisma, applySafeSqliteSchemaPatches } from '../db';
import { AuditService } from './auditService';
import { UserMailboxService, SafeUserMailboxStatus } from './userMailboxService';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'ADMIN' | 'MANAGER' | 'SALES' | 'ACCOUNTS' | 'DESIGN' | 'SERVICE' | 'PRODUCTION';
  department: string;
  designation?: string | null;
  isActive: boolean;
  isAvailableForLeadAssignment: boolean;
  assignedLeadsCount: number;
  lastLeadAssignedAt?: Date | null;
  permissionsJson?: string | null;
  hasPassword?: boolean;
  isDefaultPassword?: boolean;
  avatar?: string | null;
  whatsappPhone?: string | null;
  whatsappStatus?: string | null;
  createdAt: Date;
}

export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  department: true,
  designation: true,
  isActive: true,
  isAvailableForLeadAssignment: true,
  assignedLeadsCount: true,
  lastLeadAssignedAt: true,
  permissionsJson: true,
  avatar: true,
  whatsappPhone: true,
  whatsappStatus: true,
  createdAt: true
} as const;

export class UserService {
  public static readonly PUBLIC_USER_SELECT = PUBLIC_USER_SELECT;

  /**
   * Strip sensitive passwordHash from user objects before returning over API
   */
  public static sanitizeUser<T extends Record<string, any> | null | undefined>(user: T): any {
    if (!user) return user;
    const { passwordHash, ...rest } = user;
    const trimmed = passwordHash ? String(passwordHash).trim() : '';
    const hasPassword = trimmed.length > 0;
    const isDefaultPassword = !hasPassword || trimmed === 'Aguatech@123';
    return {
      ...rest,
      hasPassword,
      isDefaultPassword
    };
  }

  public static async attachMailboxStatuses(users: any[]): Promise<any[]> {
    const statuses = await UserMailboxService.getAllSafeStatuses().catch(
      () => ({} as Record<string, SafeUserMailboxStatus>)
    );
    const defaultStatus = UserMailboxService.toSafeStatus(null);
    return users.map((u) => ({
      ...u,
      mailboxStatus: statuses[u.id] || defaultStatus
    }));
  }
  /**
   * Seed default role-based enterprise users if none exist
   */
  public static async seedDefaultUsers(force: boolean = false): Promise<void> {
    try {
      // Ensure SQLite schema columns exist on table User before any queries run
      await applySafeSqliteSchemaPatches().catch((e) => {
        console.warn('Schema patch note in seedDefaultUsers:', e.message);
      });

      const existingCount = await prisma.user.count();
      if (existingCount > 0 && !force) {
        // Users already exist in DB! Never re-seed or resurrect deleted accounts.
        return;
      }

      console.log('👥 Initializing Enterprise RBAC User Base...');

      // Check audit log to ensure deleted accounts are never resurrected
      let deletedEmails = new Set<string>();
      try {
        const deletedRecords: any = await prisma.$queryRawUnsafe(
          `SELECT "entityNumber" FROM "DeletedRecordLog" WHERE "entityType" = 'ENTERPRISE_USER'`
        );
        if (Array.isArray(deletedRecords)) {
          deletedEmails = new Set(deletedRecords.map((r: any) => String(r.entityNumber || '').toLowerCase().trim()));
        }
      } catch (e) {}

      const defaultUsers = [
        {
          name: 'Yogesh Patil',
          email: 'admin@aguatech.in',
          phone: '+91-7030914657',
          whatsappPhone: '+91-7030914657',
          whatsappStatus: 'CONNECTED',
          role: 'ADMIN',
          department: 'MANAGEMENT',
          designation: 'Managing Director & Systems Administrator',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Rajesh Sharma',
          email: 'rajesh.sales@aguatech.in',
          phone: '+91-7030914656',
          whatsappPhone: '+91-7030914656',
          whatsappStatus: 'CONNECTED',
          role: 'MANAGER',
          department: 'SALES',
          designation: 'General Manager — B2B Sales & Operations',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Yogiraj Burase',
          email: 'yogiraj.b@aguatech.in',
          phone: '+91-9004052655',
          whatsappPhone: '+91-9004052655',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Senior Sales Engineer (Hydraulic & Lifting Solutions)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Pratiksha Chafe',
          email: 'pratiksha.c@aguatech.in',
          phone: '+91-9574463725',
          whatsappPhone: '+91-9574463725',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Sales Engineer (Material Handling Equipment)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Akshay Patil',
          email: 'akshay.p@aguatech.in',
          phone: '+91-9822301760',
          whatsappPhone: '+91-9822301760',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Senior Sales & Key Accounts Engineer (AVP)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Amit Kulkarni',
          email: 'amit.k@aguatech.in',
          phone: '+91-8956482548',
          whatsappPhone: '+91-8956482548',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Senior Sales Engineer (Hydraulic & Lifting Solutions)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Pooja Deshmukh',
          email: 'pooja.d@aguatech.in',
          phone: '+91-9822301761',
          whatsappPhone: '+91-9822301761',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Sales Engineer (Electric Stackers & Material Handling)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Suresh Verma',
          email: 'suresh.v@aguatech.in',
          phone: '+91-9822301762',
          whatsappPhone: '+91-9822301762',
          whatsappStatus: 'CONNECTED',
          role: 'SALES',
          department: 'SALES',
          designation: 'Technical Sales Specialist (Goods Lifts & Custom Cranes)',
          isAvailableForLeadAssignment: true,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Sneha Joshi',
          email: 'accounts@aguatech.in',
          phone: '+91-9822301763',
          whatsappPhone: '+91-9822301763',
          whatsappStatus: 'CONNECTED',
          role: 'ACCOUNTS',
          department: 'ACCOUNTS',
          designation: 'Finance Controller & GST Invoicing Officer',
          isAvailableForLeadAssignment: false,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Nikhil Rathi',
          email: 'design@aguatech.in',
          phone: '+91-9822301764',
          whatsappPhone: '+91-9822301764',
          whatsappStatus: 'CONNECTED',
          role: 'DESIGN',
          department: 'DESIGN',
          designation: 'Chief Design Engineer (SolidWorks & Machinery BOM)',
          isAvailableForLeadAssignment: false,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Mahesh Pawar',
          email: 'production@aguatech.in',
          phone: '+91-9822301765',
          whatsappPhone: '+91-9822301765',
          whatsappStatus: 'CONNECTED',
          role: 'PRODUCTION',
          department: 'PRODUCTION',
          designation: 'Works Manager & Shop Floor Superintendent',
          isAvailableForLeadAssignment: false,
          passwordHash: 'Aguatech@123',
          avatar: null
        },
        {
          name: 'Ganesh Shinde',
          email: 'service@aguatech.in',
          phone: '+91-9822301766',
          whatsappPhone: '+91-9822301766',
          whatsappStatus: 'CONNECTED',
          role: 'SERVICE',
          department: 'SERVICE',
          designation: 'Head of Customer Service, Commissioning & AMC',
          isAvailableForLeadAssignment: false,
          passwordHash: 'Aguatech@123',
          avatar: null
        }
      ];

      // Remove legacy default stock photos from any existing user records
      try {
        await prisma.user.updateMany({
          where: {
            OR: [
              { avatar: { contains: 'unsplash' } },
              { avatar: { contains: 'images.unsplash.com' } }
            ]
          },
          data: { avatar: null }
        });
      } catch (e) {}

      for (const u of defaultUsers) {
        if (deletedEmails.has(u.email.toLowerCase().trim())) {
          continue; // User was previously purged and logged to DeletedRecordLog - do not resurrect
        }
        try {
          await prisma.user.upsert({
            where: { email: u.email },
            update: {
              whatsappPhone: u.whatsappPhone,
              whatsappStatus: u.whatsappStatus,
              phone: u.phone,
              name: u.name,
              designation: u.designation,
              department: u.department,
              role: u.role
            },
            create: u
          });
        } catch (itemErr: any) {
          console.warn(`Seed notice for user ${u.email}:`, itemErr.message);
        }
      }

      console.log('✅ Enterprise Users successfully initialized for all 7 roles.');
    } catch (err: any) {
      console.warn('Notice: Default users init:', err.message);
    }
  }

  /**
   * Get all users with their assigned lead count
   */
  public static async getAllUsers(): Promise<any[]> {
    const users = await prisma.user.findMany({
      orderBy: [
        { role: 'asc' },
        { name: 'asc' }
      ],
      include: {
        _count: {
          select: { assignedLeads: true }
        }
      }
    });
    return UserService.attachMailboxStatuses(users.map(u => UserService.sanitizeUser(u)));
  }

  /**
   * Authenticate a user by Mobile Number (Login ID) or Email, and Password
   */
  public static async authenticate(identifier: string, password: string): Promise<any> {
    if (!identifier || !password) {
      throw new Error('Please enter both Login ID (Mobile Number / Email) and Password.');
    }

    const cleanInput = identifier.trim();
    const digitsOnly = cleanInput.replace(/\D/g, '');
    const isPhone = digitsOnly.length >= 10 && !cleanInput.includes('@');

    let user: any = null;
    if (isPhone) {
      const last10 = digitsOnly.slice(-10);
      const candidates = await prisma.user.findMany({
        where: {
          OR: [
            { phone: { contains: last10 } },
            { whatsappPhone: { contains: last10 } }
          ]
        }
      });
      user = candidates.find(u => {
        const p10 = (u.phone || '').replace(/\D/g, '').slice(-10);
        const w10 = (u.whatsappPhone || '').replace(/\D/g, '').slice(-10);
        return p10 === last10 || w10 === last10;
      }) || null;
    } else {
      user = await prisma.user.findFirst({
        where: {
          email: { equals: cleanInput.toLowerCase() }
        }
      });
    }

    if (!user) {
      throw new Error(`No staff account found for "${identifier}". Please verify your registered 10-digit Mobile Number or Official Email.`);
    }

    if (!user.isActive) {
      throw new Error('This user account is currently deactivated. Please contact System Administrator.');
    }

    // Strictly verify Password against the user's stored password (fallback to initial enterprise password only when unset)
    const targetHash = user.passwordHash && String(user.passwordHash).trim().length > 0
      ? String(user.passwordHash)
      : 'Aguatech@123';
    const isValid = password === targetHash;

    if (!isValid) {
      throw new Error('Incorrect password. Please try again or contact System Administrator (Yogesh Patil) for a password reset.');
    }

    return UserService.sanitizeUser(user);
  }

  /**
   * Update User Password (with optional currentPassword verification for staff self-service)
   */
  public static async updatePassword(id: string, newPassword: string, currentPassword?: string): Promise<any> {
    if (!newPassword || newPassword.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new Error('User not found.');
    }
    if (currentPassword !== undefined) {
      const targetHash = existing.passwordHash && String(existing.passwordHash).trim().length > 0
        ? String(existing.passwordHash)
        : 'Aguatech@123';
      if (currentPassword !== targetHash) {
        throw new Error('Current password is incorrect.');
      }
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { passwordHash: newPassword }
    });
    const sanitized = UserService.sanitizeUser(updated);
    const mailboxStatus = await UserMailboxService.getUserSafeStatus(updated.id).catch(() =>
      UserMailboxService.toSafeStatus(null)
    );
    return { ...sanitized, mailboxStatus };
  }

  /**
   * Get all active personnel enrolled in the Inbound Lead Round-Robin Queue
   */
  public static async getRoundRobinSalesTeam(): Promise<any[]> {
    const team = await prisma.user.findMany({
      where: {
        isActive: true,
        isAvailableForLeadAssignment: true
      },
      orderBy: [
        { lastLeadAssignedAt: 'asc' },
        { assignedLeadsCount: 'asc' }
      ]
    });
    return UserService.attachMailboxStatuses(team.map(u => UserService.sanitizeUser(u)));
  }

  /**
   * Get all active sales & customer-facing personnel available for lead reassignments & dropdowns
   */
  public static async getAvailableSalesTeam(): Promise<any[]> {
    const team = await prisma.user.findMany({
      where: {
        isActive: true,
        OR: [
          { isAvailableForLeadAssignment: true },
          { department: 'SALES' },
          { role: { in: ['SALES', 'MANAGER', 'ADMIN', 'SERVICE'] } }
        ]
      },
      orderBy: [
        { isAvailableForLeadAssignment: 'desc' },
        { lastLeadAssignedAt: 'asc' },
        { assignedLeadsCount: 'asc' }
      ]
    });
    return UserService.attachMailboxStatuses(team.map(u => UserService.sanitizeUser(u)));
  }

  /**
   * Create new enterprise user
   */
  public static async createUser(data: {
    name: string;
    email: string;
    phone?: string;
    role: string;
    department: string;
    designation?: string;
    isAvailableForLeadAssignment?: boolean;
    permissionsJson?: string;
    password?: string;
    whatsappPhone?: string;
  }): Promise<any> {
    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase().trim(),
        phone: data.phone,
        whatsappPhone: data.whatsappPhone || data.phone,
        whatsappStatus: 'CONNECTED',
        role: data.role.toUpperCase(),
        department: data.department.toUpperCase(),
        designation: data.designation || `${data.role} Personnel`,
        isAvailableForLeadAssignment: data.isAvailableForLeadAssignment ?? (data.role === 'SALES'),
        permissionsJson: data.permissionsJson,
        passwordHash: data.password && data.password.trim() ? data.password.trim() : 'Aguatech@123'
      }
    });
    return UserService.sanitizeUser(created);
  }

  /**
   * Update an existing user
   */
  public static async updateUser(id: string, data: Partial<{
    name: string;
    email: string;
    phone: string;
    whatsappPhone: string;
    role: string;
    department: string;
    designation: string;
    isActive: boolean;
    isAvailableForLeadAssignment: boolean;
    permissionsJson: string;
    passwordHash: string;
  }>): Promise<any> {
    const { passwordHash, ...restData } = data;
    const trimmedPassword = typeof passwordHash === 'string' ? passwordHash.trim() : undefined;
    if (trimmedPassword !== undefined && trimmedPassword.length > 0 && trimmedPassword.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...restData,
        ...(trimmedPassword && trimmedPassword.length >= 4 ? { passwordHash: trimmedPassword } : {}),
        email: restData.email ? restData.email.toLowerCase().trim() : undefined,
        role: restData.role ? restData.role.toUpperCase() : undefined,
        department: restData.department ? restData.department.toUpperCase() : undefined
      }
    });
    const sanitized = UserService.sanitizeUser(updated);
    const mailboxStatus = await UserMailboxService.getUserSafeStatus(updated.id).catch(() =>
      UserMailboxService.toSafeStatus(null)
    );
    return { ...sanitized, mailboxStatus };
  }

  /**
   * Permanently delete user with full audit log and safe lead reassignment
   */
  public static async permanentDeleteUser(
    id: string, 
    reasonCategory: string = 'TEST_DEVELOPMENT_CLEANUP', 
    reasonText: string = 'User account deleted from User Management', 
    deletedByName: string = 'Admin',
    reassignToUserId?: string
  ): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { assignedLeads: true }
    });

    if (!user) throw new Error('User not found');

    // 1. Reassign or unassign leads if any
    const leadCount = user.assignedLeads?.length || 0;
    if (leadCount > 0) {
      let targetId = reassignToUserId;
      if (!targetId) {
        const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN', isActive: true } });
        targetId = adminUser?.id;
      }

      if (targetId && targetId !== id) {
        await prisma.lead.updateMany({
          where: { assignedUserId: id },
          data: { assignedUserId: targetId }
        });
        const count = await prisma.lead.count({ where: { assignedUserId: targetId } });
        await prisma.user.update({
          where: { id: targetId },
          data: { assignedLeadsCount: count }
        });
      } else {
        await prisma.lead.updateMany({
          where: { assignedUserId: id },
          data: { assignedUserId: null }
        });
      }
    }

    // 2. Audit Trail
    await AuditService.logDeletion({
      entityType: 'ENTERPRISE_USER',
      entityId: user.id,
      entityNumber: user.email,
      partyName: user.name,
      amount: leadCount,
      reasonCategory,
      reasonText: `${reasonText} (${leadCount} leads safely reallocated)`,
      deletedByName,
      deletedByRole: 'ADMIN',
      details: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        department: user.department,
        designation: user.designation,
        leadCount
      }
    });

    // 3. Delete user record from database
    const deleted = await prisma.user.delete({ where: { id } });
    return UserService.sanitizeUser(deleted);
  }

  /**
   * Bulk delete inactive users who have 0 leads
   */
  public static async cleanupInactiveUsers(deletedByName: string = 'Admin'): Promise<{ deletedCount: number; deletedNames: string[] }> {
    const inactiveUsers = await prisma.user.findMany({
      where: {
        isActive: false,
        assignedLeadsCount: 0
      }
    });

    const deletedNames: string[] = [];
    for (const u of inactiveUsers) {
      await UserService.permanentDeleteUser(u.id, 'TEST_DEVELOPMENT_CLEANUP', 'Automated cleanup of inactive staff with 0 leads', deletedByName);
      deletedNames.push(u.name);
    }

    return { deletedCount: deletedNames.length, deletedNames };
  }

  /**
   * Delete or deactivate user (Soft deactivate fallback)
   */
  public static async deleteUser(id: string): Promise<any> {
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: false, isAvailableForLeadAssignment: false }
    });
    const sanitized = UserService.sanitizeUser(updated);
    const mailboxStatus = await UserMailboxService.getUserSafeStatus(updated.id).catch(() =>
      UserMailboxService.toSafeStatus(null)
    );
    return { ...sanitized, mailboxStatus };
  }
}

