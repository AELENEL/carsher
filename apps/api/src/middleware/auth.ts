import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, JwtPayload } from '@/lib/jwt';
import type { ApiError } from '@carssharekg/shared-types';

export type AuthedRequest = NextRequest & { user: JwtPayload };

type Handler = (req: AuthedRequest) => Promise<NextResponse>;

export function withAuth(handler: Handler) {
  return async (req: NextRequest): Promise<NextResponse> => {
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
      return handler(req as AuthedRequest);
    } catch {
      return NextResponse.json<ApiError>(
        { error: 'Invalid token', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }
  };
}

export function withAdmin(handler: Handler) {
  return withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
    if (req.user.role !== 'admin') {
      return NextResponse.json<ApiError>(
        { error: 'Forbidden', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }
    return handler(req);
  });
}
