import { getAuthenticatedUser } from '@/app/auth';

export const runtime = 'edge';

export async function GET(request: Request) {
  const user = getAuthenticatedUser(request);
  return Response.json(
    user ? { authenticated: true, user } : { authenticated: false, user: null },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
