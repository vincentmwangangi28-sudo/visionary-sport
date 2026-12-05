import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';

export const PRIMARY_ADMIN_NAME = 'Vincent Mwangangi';
export const PRIMARY_ADMIN_EMAIL = 'vincentmwangangi28@gmail.com';
const CUSTOM_ADMINS_UPDATED_EVENT = 'predictpro:custom-admins-updated';

/**
 * Validates whether the provided user object or email strictly matches Vincent Mwangangi's
 * designated root administrator email (never trusting mutable display names).
 */
export function isPrimaryAdmin(
  userOrEmail: { email?: string | null; user_metadata?: { full_name?: string } } | string | null | undefined
): boolean {
  if (!userOrEmail) return false;
  if (typeof userOrEmail === 'string') {
    return userOrEmail.toLowerCase().trim() === PRIMARY_ADMIN_EMAIL.toLowerCase();
  }
  const email = (userOrEmail.email || '').toLowerCase().trim();
  return email === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

function hasVerifiedAdminAuthToken(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const tokenEmail = (
          parsed?.user?.email ||
          parsed?.currentSession?.user?.email ||
          ''
        )
          .toLowerCase()
          .trim();
        const hasToken = Boolean(parsed?.access_token || parsed?.currentSession?.access_token);
        if (hasToken && tokenEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
          return true;
        }
      }
    }
  } catch {
    return false;
  }
  return false;
}

export function useAdmin() {
  const { user, session, loading: authLoading } = useAuth();
  const isVerifiedPrimaryAdmin =
    isPrimaryAdmin(user) &&
    (isPrimaryAdmin(session?.user) || hasVerifiedAdminAuthToken());

  const [isAdmin, setIsAdmin] = useState<boolean>(() => isVerifiedPrimaryAdmin);
  const [checking, setChecking] = useState(true);
  const [roleSource, setRoleSource] = useState('');

  const checkAdminStatus = useCallback(async () => {
    if (!user) {
      setIsAdmin(false);
      setRoleSource('Not authenticated');
      setChecking(false);
      return;
    }

    setChecking(true);

    try {
      const isVincent =
        isPrimaryAdmin(user) &&
        (isPrimaryAdmin(session?.user) || hasVerifiedAdminAuthToken());

      if (isVincent) {
        setIsAdmin(true);
        setRoleSource('Root Designated Administrator (Vincent Mwangangi)');
      } else {
        // Single Administrator Architecture: Vincent Mwangangi is the ONLY admin
        setIsAdmin(false);
        setRoleSource('Unauthorized (Access restricted exclusively to Vincent Mwangangi)');
      }
    } catch {
      const fallback =
        isPrimaryAdmin(user) &&
        (isPrimaryAdmin(session?.user) || hasVerifiedAdminAuthToken());
      setIsAdmin(fallback);
      setRoleSource(fallback ? 'Authorized Administrator (Verified Session)' : 'Authorization check failed');
    } finally {
      setChecking(false);
    }
  }, [user, session]);

  useEffect(() => {
    if (!authLoading) {
      checkAdminStatus();
    }
  }, [user, session, authLoading, checkAdminStatus]);

  // Listen to custom admins table updates
  useEffect(() => {
    const handleAdminsUpdate = () => {
      checkAdminStatus();
    };

    window.addEventListener(CUSTOM_ADMINS_UPDATED_EVENT, handleAdminsUpdate);
    return () => {
      window.removeEventListener(CUSTOM_ADMINS_UPDATED_EVENT, handleAdminsUpdate);
    };
  }, [checkAdminStatus]);

  return {
    isAdmin: !!isAdmin && isVerifiedPrimaryAdmin,
    isPrimaryAdmin: isVerifiedPrimaryAdmin,
    designatedAdminName: PRIMARY_ADMIN_NAME,
    designatedAdminEmail: PRIMARY_ADMIN_EMAIL,
    checking: authLoading || checking,
    roleSource,
    grantAdminSession: () => {},
    revokeAdminSession: checkAdminStatus,
    refetch: checkAdminStatus,
  };
}
