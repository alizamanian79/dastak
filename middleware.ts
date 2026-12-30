import { NextRequest, NextResponse } from 'next/server';

// The proxy can reach any URL, so production requires a password (fails closed).
export function middleware(req: NextRequest) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next();
  if (process.env.PUBLIC_MODE === 'true') return NextResponse.next();
  const { APP_USER, APP_PASSWORD } = process.env;
  if (APP_USER && APP_PASSWORD && req.headers.get('authorization') === 'Basic ' + btoa(`${APP_USER}:${APP_PASSWORD}`))
    return NextResponse.next();
  return new NextResponse('Authentication required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Dastak"' } });
}
