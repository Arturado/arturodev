import { NextResponse, type NextRequest } from 'next/server';
import { publicPath } from '@/lib/publicRoutes';

const publicRoute = /^\/(?:$|blog(?:\/[^/]+)?|portfolio\/[^/]+|curriculum|privacidad)$/;

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = url.pathname;
  const spanishPath = pathname === '/es' ? '/' : pathname.startsWith('/es/') ? pathname.slice(3) : pathname;

  if (spanishPath !== pathname && publicRoute.test(spanishPath)) {
    url.pathname = spanishPath;
    url.searchParams.delete('lang');
    return NextResponse.redirect(url, 308);
  }

  const englishPath = pathname === '/en' ? '/' : pathname.startsWith('/en/') ? pathname.slice(3) : pathname;
  if (englishPath !== pathname && publicRoute.test(englishPath) && url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    return NextResponse.redirect(url, 308);
  }

  if (publicRoute.test(spanishPath) && url.searchParams.has('lang')) {
    const requested = url.searchParams.get('lang');
    url.pathname = requested === 'en' ? publicPath(spanishPath, 'en') : pathname;
    url.searchParams.delete('lang');
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/blog/:path*', '/portfolio/:path*', '/curriculum', '/privacidad', '/en/:path*', '/es/:path*'],
};
