import { Router, Request, Response } from 'express';
import { UserService } from '../services/userService';
import { LeadDistributionService } from '../services/leadDistributionService';
import { UserMailboxService } from '../services/userMailboxService';

const router = Router();

// GET all users
router.get('/', async (_req: Request, res: Response) => {
  try {
    const users = await UserService.getAllUsers();
    return res.json({ success: true, users });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET sales team available for round-robin / reassignments
router.get('/sales-team', async (_req: Request, res: Response) => {
  try {
    const team = await UserService.getAvailableSalesTeam();
    return res.json({ success: true, team });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Login via Mobile Number (Login ID) or Official Email & Password
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please provide both Login ID (Mobile / Email) and Password.' });
    }
    const user = await UserService.authenticate(identifier, password);
    return res.json({
      success: true,
      user,
      token: `aguatech-session-${user.id}-${Date.now()}`,
      message: `Welcome back, ${user.name}!`
    });
  } catch (err: any) {
    return res.status(401).json({ error: err.message });
  }
});

// PUT Update User Password (accepts optional currentPassword for self-service verification)
router.put('/:id/password', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { password, currentPassword } = req.body;
    if (!password) {
      return res.status(400).json({ error: 'Password is required.' });
    }
    const user = await UserService.updatePassword(id, password, currentPassword);
    return res.json({ success: true, user, message: 'Password updated successfully.' });
  } catch (err: any) {
    const status = err.message?.includes('Current password') || err.message?.includes('at least') ? 400 : 500;
    return res.status(status).json({ error: err.message });
  }
});

// POST Create new enterprise user
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, role, department, designation, isAvailableForLeadAssignment, permissionsJson, password } = req.body;
    if (!name || !email || !role || !department) {
      return res.status(400).json({ error: 'Name, email, role, and department are required.' });
    }
    const user = await UserService.createUser({
      name,
      email,
      phone,
      role,
      department,
      designation,
      isAvailableForLeadAssignment,
      permissionsJson,
      password
    });
    return res.status(201).json({ success: true, user, message: 'User created successfully with login credentials.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH Update user details / role / lead distribution toggle
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { autoReassignLeads, reassignMode, targetUserId, internalNotes, ...userData } = req.body;
    const user = await UserService.updateUser(id, userData);

    let reassignResult = null;
    if (autoReassignLeads && (userData.isAvailableForLeadAssignment === false || userData.isActive === false)) {
      try {
        reassignResult = await LeadDistributionService.bulkReassignUserLeads({
          sourceUserId: id,
          mode: reassignMode || 'ROUND_ROBIN',
          targetUserId,
          internalNotes: internalNotes || 'Automatic rebalance upon pausing Round-Robin Ingestion'
        });
      } catch (reassignErr: any) {
        console.warn('Auto-reassign note on user update:', reassignErr.message);
      }
    }

    return res.json({
      success: true,
      user,
      reassignResult,
      message: reassignResult
        ? `User updated and ${reassignResult.reassignedCount} leads reassigned.`
        : 'User updated successfully.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET personal Gmail mailbox connection status for a user
router.get('/:id/mailbox', async (req: Request, res: Response) => {
  try {
    const mailboxStatus = await UserMailboxService.getUserSafeStatus(req.params.id);
    return res.json({ success: true, mailboxStatus });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT save / update / clear 16-digit Google App Password & personal-sender toggle
router.put('/:id/mailbox', async (req: Request, res: Response) => {
  try {
    const { appPassword, sendEmailsFromPersonal, clearPassword } = req.body || {};
    const mailboxStatus = await UserMailboxService.saveUserMailboxConfig(req.params.id, {
      appPassword,
      sendEmailsFromPersonal,
      clearPassword
    });
    return res.json({
      success: true,
      mailboxStatus,
      message: clearPassword
        ? 'Personal Google App Password cleared. Outbound emails will fall back to info@aguatech.in.'
        : mailboxStatus.hasGmailAppPassword
          ? mailboxStatus.sendEmailsFromPersonal
            ? 'Personal Google App Password saved and enabled for outbound emails & Gmail sync.'
            : 'Personal Google App Password saved (currently paused — using info@aguatech.in fallback).'
          : 'Mailbox settings updated.'
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// POST test SMTP & IMAP login for a user's personal Google App Password
router.post('/:id/mailbox/test', async (req: Request, res: Response) => {
  try {
    const { appPassword } = req.body || {};
    const result = await UserMailboxService.testMailboxConnection(req.params.id, appPassword);
    return res.json({ success: result.ok, ...result });
  } catch (err: any) {
    return res.status(400).json({ success: false, ok: false, error: err.message });
  }
});

// POST Bulk reassign all active leads from this user
router.post('/:id/bulk-reassign', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { mode = 'ROUND_ROBIN', targetUserId, reassignOnlyActive = true, internalNotes, reassignedByName, reassignedByRole } = req.body;
    const result = await LeadDistributionService.bulkReassignUserLeads({
      sourceUserId: id,
      mode,
      targetUserId,
      reassignOnlyActive,
      internalNotes,
      reassignedByName,
      reassignedByRole
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST Bulk cleanup all inactive users who have 0 leads
router.post('/cleanup-inactive', async (req: Request, res: Response) => {
  try {
    const { deletedByName = 'Admin' } = req.body || {};
    const result = await UserService.cleanupInactiveUsers(deletedByName);
    return res.json({
      success: true,
      message: `Cleaned up ${result.deletedCount} unused inactive accounts: ${result.deletedNames.join(', ') || 'None found'}.`,
      result
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Permanently delete user with full audit logging & lead safety reallocation
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reasonCategory, reasonText, deletedByName, reassignToUserId } = req.body || {};
    const user = await UserService.permanentDeleteUser(id, reasonCategory, reasonText, deletedByName, reassignToUserId);
    return res.json({ 
      success: true, 
      message: `User account "${user.name}" (${user.email}) permanently deleted and logged to Audit Register.`,
      user 
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;

