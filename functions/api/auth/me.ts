import { getCurrentUser } from '../../_shared/auth';
import { errorResponse, json } from '../../_shared/http';
import type { ApiHandler } from '../../_shared/types';

export const onRequestGet: ApiHandler = async ({ request, env }) => {
  try {
    const user = await getCurrentUser(request, env);
    return user ? json({ user }) : json({ user: null }, 401);
  } catch (error) {
    return errorResponse(error);
  }
};
