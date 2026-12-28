import { Hono } from 'hono';
import { Prisma, Role } from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import { adminUserRoleSchema, formatZodFieldErrors } from '../lib/admin-validation';

const adminUsersRouter = new Hono<{ Variables: AuthVariables }>();
adminUsersRouter.use('*', requireAuth, requireAdmin);

adminUsersRouter.get('/', async (c) => {
  try {
    const q = c.req.query('q')?.trim();
    const roleParam = c.req.query('role')?.trim().toUpperCase();

    const where: Prisma.UserWhereInput = { deletedAt: null };
    if (roleParam === 'USER' || roleParam === 'ADMIN') {
      where.role = roleParam as Role;
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({
      success: true,
      data: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        ordersCount: u._count.orders,
        createdAt: u.createdAt.toISOString(),
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load user records.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminUsersRouter.patch('/:id/role', async (c) => {
  try {
    const id = c.req.param('id');
    const actor = c.get('user');
    const body = await c.req.json();
    const parsed = adminUserRoleSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid role payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'User not found.' }, 404);
    }

    const nextRole = parsed.data.role;
    if (existing.id === actor.id && nextRole !== 'ADMIN') {
      return c.json(
        {
          success: false,
          error: 'You cannot revoke your own administrator privileges.',
          code: 'SELF_DEMOTION_FORBIDDEN',
        },
        400
      );
    }

    if (existing.role === 'ADMIN' && nextRole === 'USER') {
      const adminCount = await prisma.user.count({ where: { role: 'ADMIN', deletedAt: null } });
      if (adminCount <= 1) {
        return c.json(
          {
            success: false,
            error: 'At least one administrator account must remain active.',
            code: 'LAST_ADMIN_PROTECTED',
          },
          400
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: nextRole },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    });

    return c.json({
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
        ordersCount: updated._count.orders,
        createdAt: updated.createdAt.toISOString(),
      },
      message: `${updated.name} role updated to ${updated.role}.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update user role.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminUsersRouter;

