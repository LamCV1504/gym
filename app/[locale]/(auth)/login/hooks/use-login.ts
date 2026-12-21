import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import { loginApi } from "@/services/api/auth.api";
import type { LoginFormValues } from "@/services/schema/login.schema";

export class SessionError extends Error {}

export function useLogin() {
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: async ({ credentials, remember }: { credentials: LoginFormValues; remember: boolean }) => {
      const {user}=await loginApi(credentials,remember);
      try {
        const session=await fetch("/api/session",{cache:"no-store"});
        if(!session.ok||(await session.json()).user?.id!==user.id)throw new SessionError();
        setUser(user);
      } catch {
        await fetch("/api/session",{method:"DELETE"}).catch(()=>null);
        throw new SessionError();
      }
    },
  });
}
