import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE, authToken } from '@/lib/auth';

export async function proxy(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next(); // tanpa password = akses bebas (lokal)

  const ok = req.cookies.get(AUTH_COOKIE)?.value === (await authToken(password));
  const isLogin = req.nextUrl.pathname === '/login';

  if (!ok && !isLogin) {
    if (req.nextUrl.pathname.startsWith('/api/')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if (ok && isLogin) return NextResponse.redirect(new URL('/', req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
