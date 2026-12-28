import type { Context, Next } from 'hono';
import { verifyJwt, type JwtUserPayload } from '../lib/jwt';
import { prisma } from '../lib/prisma';

export type AuthVariables = {
  user: JwtUserPayload;
};

export async function requireAuth(c: Context<{ Variables: AuthVariables }>, next: Next) {
  const authHeader = c.req.header('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json(
      { success: false, error: 'Access denied. Authentication token is missing.', code: 'UNAUTHORIZED' },
      401
    );
  }

  const token = authHeader.slice(7).trim();
  const payload = await verifyJwt(token);
  if (!payload) {
    return c.json(
      { success: false, error: 'Invalid or expired authentication token.', code: 'UNAUTHORIZED' },
      401
    );
  }

  c.set('user', payload);
  await next();
}

export async function requireAdmin(c: Context<{ Variables: AuthVariables }>, next: Next) {
  const user = c.get('user');
  if (!user || user.role !== 'ADMIN') {
    return c.json(
      { success: false, error: 'Access denied. Administrator privileges required.', code: 'FORBIDDEN' },
      403
    );
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, deletedAt: true },
  });
  if (!dbUser || dbUser.deletedAt || dbUser.role !== 'ADMIN') {
    return c.json(
      { success: false, error: 'Access denied. Administrator privileges required.', code: 'FORBIDDEN' },
      403
    );
  }
  await next();
}

