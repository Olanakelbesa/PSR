"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { tokenStorage } from "@/api/client";
import {
  getCurrentUser,
  type CurrentUser,
} from "@/api/services/profile.service";
import type { PermissionValue } from "@/lib/permissions";

export const currentUserKeys = {
  all: ["currentUser"] as const,
  byUser: (userId?: string | null) =>
    ["currentUser", userId ?? "anonymous"] as const,
};

const EMPTY_PERMISSIONS: readonly string[] = [];

export function useCurrentUser() {
  const { data: session, status } = useSession();
  const sessionUserId = session?.user?.id ?? null;
  const isAuthenticated =
    status === "authenticated" &&
    !!session?.backendToken &&
    session.error !== "RefreshTokenError";

  const query = useQuery({
    queryKey: currentUserKeys.byUser(sessionUserId),
    queryFn: async () => {
      if (session?.backendToken) {
        tokenStorage.set(session.backendToken);
      }
      if (session?.backendRefreshToken) {
        tokenStorage.setRefresh(session.backendRefreshToken);
      }
      return getCurrentUser();
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 30,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const user = query.data ?? null;
  const permissions = user?.permissions ?? EMPTY_PERMISSIONS;

  const permissionSet = useMemo(() => {
    return new Set(permissions);
  }, [permissions]);

  const hasPermission = useCallback(
    (permission: PermissionValue | string) => permissionSet.has(permission),
    [permissionSet],
  );

  const hasAny = useCallback(
    (required: readonly (PermissionValue | string)[]) => {
      if (!required.length) return true;
      return required.some((permission) => permissionSet.has(permission));
    },
    [permissionSet],
  );

  const hasAll = useCallback(
    (required: readonly (PermissionValue | string)[]) => {
      if (!required.length) return true;
      return required.every((permission) => permissionSet.has(permission));
    },
    [permissionSet],
  );

  return {
    user,
    permissions,
    permissionSet,
    hasPermission,
    hasAny,
    hasAll,
    isLoading: status === "loading" || (isAuthenticated && query.isLoading),
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export type { CurrentUser };
