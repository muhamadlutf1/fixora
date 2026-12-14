import { getCurrentUser } from '../../_shared/auth';
import { errorResponse, json } from '../../_shared/http';
import type { PagesFunction } from '../../_shared/types';

export const onRequestGet: PagesFunction = async ({ request, env }) => {
  try {
    const user = await getCurrentUser(request, env);
    return user ? json({ user }) : json({ user: null }, 401);
  } catch (error) {
    return errorResponse(error);
  }
};
