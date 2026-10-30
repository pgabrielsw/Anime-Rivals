import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { cloudKeys, fetchProfile } from "@/lib/cloud";

type AuthState = { user: User | null; ready: boolean };

const AuthContext = createContext<AuthState>({ user: null, ready: false });

/** Session state for the whole app (one listener, mounted in the root route). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ user: null, ready: false });

  useEffect(() => {
    const apply = (user: User | null) =>
      setState((prev) =>
        prev.ready && prev.user?.id === user?.id && prev.user?.updated_at === user?.updated_at
          ? prev
          : { user, ready: true },
      );

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      apply(session?.user ?? null);
      if (event === "SIGNED_OUT") queryClient.removeQueries({ queryKey: cloudKeys.all });
    });
    void supabase.auth.getSession().then(({ data }) => apply(data.session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, [queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Signed-in user's profile row, with name/avatar fallbacks from the sign-in provider. */
export function useProfile() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: user ? cloudKeys.profile(user.id) : ["cloud", "profile", "none"],
    queryFn: () => fetchProfile(user!.id),
    enabled: Boolean(user),
    staleTime: 5 * 60_000,
  });
  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const name =
    query.data?.username ||
    meta["username"] ||
    meta["full_name"] ||
    meta["name"] ||
    user?.email?.split("@")[0] ||
    "Otaku";
  const avatarUrl = query.data?.avatarUrl || meta["avatar_url"] || meta["picture"] || null;
  return {
    user,
    profile: query.data ?? null,
    name,
    avatarUrl,
    loading: query.isPending && Boolean(user),
  };
}

export async function signOut(queryClient: ReturnType<typeof useQueryClient>) {
  await queryClient.cancelQueries({ queryKey: cloudKeys.all });
  queryClient.removeQueries({ queryKey: cloudKeys.all });
  await supabase.auth.signOut();
}
