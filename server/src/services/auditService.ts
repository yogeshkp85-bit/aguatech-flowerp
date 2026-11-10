import crypto from 'crypto';
import { prisma, applySafeSqliteSchemaPatches } from '../db';

export interface DeletionLogPayload {
  entityType: 'INVOICE' | 'CHALLAN' | 'QUOTATION' | 'SALES_ORDER' | 'PRODUCTION_INPUT_VOUCHER' | 'PRODUCTION_OUTPUT_VOUCHER' | 'WORK_ORDER' | 'PURCHASE_ORDER' | 'VENDOR_RFQ' | 'AMC_CONTRACT' | 'WARRANTY_RECORD' | 'INVENTORY_ITEM' | string;
  entityId: string;
  entityNumber: string;
  partyName?: string | null;
  amount?: number | null;
  reasonCategory?: string;
  reasonText: string;
  deletedByName?: string;
  deletedByRole?: string;
  details?: any;
}

export class AuditService {
  /**
   * Record a deleted entry with logical reason, user metadata and full data snapshot
   */
  public static async logDeletion(payload: DeletionLogPayload): Promise<void> {
    try {
      await applySafeSqliteSchemaPatches().catch(() => { });

      const id = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `del-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const detailsJson = payload.details ? JSON.stringify(payload.details) : null;

      await prisma.$executeRawUnsafe(
        `INSERT INTO "DeletedRecordLog" (
          "id", "entityType", "entityId", "entityNumber", "partyName", "amount", 
          "reasonCategory", "reasonText", "deletedByName", "deletedByRole", "detailsJson", "createdAt"
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        id,
        payload.entityType,
        payload.entityId,
        payload.entityNumber,
        payload.partyName || 'N/A',
        payload.amount || 0,
        payload.reasonCategory || 'TEST_DEVELOPMENT_CLEANUP',
        payload.reasonText || 'Test entry created during development, need to delete',
        payload.deletedByName || 'Admin',
        payload.deletedByRole || 'ADMIN',
        detailsJson
      );

      console.log(`🗑️ [AUDIT TRAIL] ${payload.entityType} (${payload.entityNumber}) deletion recorded by ${payload.deletedByName}. Reason: "${payload.reasonText}"`);
    } catch (err: any) {
      console.warn('Audit logging note:', err.message);
    }
  }

  /**
   * Retrieve all deleted records for audit review
   */
  public static async getDeletedRecords(entityType?: string): Promise<any[]> {
    try {
      await applySafeSqliteSchemaPatches().catch(() => { });

      let query = `SELECT * FROM "DeletedRecordLog"`;
      if (entityType && entityType !== 'ALL') {
        query += ` WHERE "entityType" = '${entityType}'`;
      }
      query += ` ORDER BY "createdAt" DESC LIMIT 300`;

      const rows: any = await prisma.$queryRawUnsafe(query);
      return rows || [];
    } catch (err: any) {
      console.warn('Failed to retrieve deleted record logs:', err.message);
      return [];
    }
  }
}

