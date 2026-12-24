import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { getCache, setCache } from '../lib/redis';

const cmsRouter = new Hono();
const CMS_CACHE_KEY = 'cms:public:v1';
const CMS_CACHE_TTL_SECONDS = 300;
const CMS_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
};

cmsRouter.get('/', async (c) => {
  try {
    const cached = await getCache<Record<string, string>>(CMS_CACHE_KEY);
    if (cached) {
      return c.json({ success: true, data: cached }, 200, CMS_CACHE_HEADERS);
    }

    const rows = await prisma.siteContent.findMany();
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    await setCache(CMS_CACHE_KEY, map, CMS_CACHE_TTL_SECONDS);
    return c.json({ success: true, data: map }, 200, CMS_CACHE_HEADERS);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load site content.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default cmsRouter;
