import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, JwtPayload } from '@/lib/jwt';
import type { ApiError } from '@carssharekg/shared-types';

export type AuthedRequest = NextRequest & { user: JwtPayload };
export type RouteContext = { params: Promise<Record<string, string>> };

type Handler = (req: AuthedRequest, ctx?: RouteContext) => Promise<NextResponse>;

export function withAuth(handler: Handler) {
  return async (req: NextRequest, ctx: RouteContext): Promise<NextResponse> => {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json<ApiError>(
        { error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    try {
      const token = authHeader.slice(7);
      const payload = verifyAccessToken(token);
      (req as AuthedRequest).user = payload;
      return handler(req as AuthedRequest, ctx);
    } catch {
      return NextResponse.json<ApiError>(
        { error: 'Invalid token', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }
  };
}

export function withAdmin(handler: Handler) {
  return withAuth(async (req: AuthedRequest, ctx?: RouteContext): Promise<NextResponse> => {
    if (req.user.role !== 'admin') {
      return NextResponse.json<ApiError>(
        { error: 'Forbidden', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }
    return handler(req, ctx);
  });
}
