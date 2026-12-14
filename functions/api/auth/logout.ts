import { deleteSession, expiredSessionCookie } from '../../_shared/auth';
import { errorResponse, json, requireSameOrigin } from '../../_shared/http';
import type { PagesFunction } from '../../_shared/types';

export const onRequestPost: PagesFunction = async ({ request, env }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    await deleteSession(request, env);
    return json({ success: true }, 200, { 'Set-Cookie': expiredSessionCookie() });
  } catch (error) {
    return errorResponse(error);
  }
};
