import { prisma } from '../db';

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
  avatar?: string | null;
  createdAt: Date;
}

export class UserService {
  /**
   * Seed default role-based enterprise users if none exist
   */
  public static async seedDefaultUsers(): Promise<void> {
    try {
      console.log('👥 Synchronizing Enterprise RBAC User Base...');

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
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80'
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
          avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80'
        }
      ];

      for (const u of defaultUsers) {
        await prisma.user.upsert({
          where: { email: u.email },
          update: {
            whatsappPhone: u.whatsappPhone,
            whatsappStatus: u.whatsappStatus,
            phone: u.phone
          },
          create: u
        });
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
    await this.seedDefaultUsers();
    return prisma.user.findMany({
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
  }

  /**
   * Get all active sales personnel available for lead round-robin distribution
   */
  public static async getAvailableSalesTeam(): Promise<any[]> {
    await this.seedDefaultUsers();
    return prisma.user.findMany({
      where: {
        isActive: true,
        isAvailableForLeadAssignment: true,
        role: { in: ['SALES', 'MANAGER', 'ADMIN'] }
      },
      orderBy: [
        { lastLeadAssignedAt: 'asc' },
        { assignedLeadsCount: 'asc' }
      ]
    });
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
  }): Promise<any> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase().trim(),
        phone: data.phone,
        role: data.role.toUpperCase(),
        department: data.department.toUpperCase(),
        designation: data.designation || `${data.role} Personnel`,
        isAvailableForLeadAssignment: data.isAvailableForLeadAssignment ?? (data.role === 'SALES'),
        permissionsJson: data.permissionsJson
      }
    });
  }

  /**
   * Update an existing user
   */
  public static async updateUser(id: string, data: Partial<{
    name: string;
    email: string;
    phone: string;
    role: string;
    department: string;
    designation: string;
    isActive: boolean;
    isAvailableForLeadAssignment: boolean;
    permissionsJson: string;
  }>): Promise<any> {
    return prisma.user.update({
      where: { id },
      data: {
        ...data,
        email: data.email ? data.email.toLowerCase().trim() : undefined,
        role: data.role ? data.role.toUpperCase() : undefined,
        department: data.department ? data.department.toUpperCase() : undefined
      }
    });
  }

  /**
   * Delete or deactivate user
   */
  public static async deleteUser(id: string): Promise<any> {
    return prisma.user.update({
      where: { id },
      data: { isActive: false, isAvailableForLeadAssignment: false }
    });
  }
}

