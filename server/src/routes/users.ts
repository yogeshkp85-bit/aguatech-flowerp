import { Router, Request, Response } from 'express';
import { UserService } from '../services/userService';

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

// POST Create new enterprise user
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, role, department, designation, isAvailableForLeadAssignment, permissionsJson } = req.body;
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
      permissionsJson
    });
    return res.status(201).json({ success: true, user, message: 'User created successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH Update user details / role / lead distribution toggle
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = await UserService.updateUser(id, req.body);
    return res.json({ success: true, user, message: 'User updated successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE Deactivate user
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await UserService.deleteUser(id);
    return res.json({ success: true, message: 'User deactivated successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;

