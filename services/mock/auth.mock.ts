import type { LoginFormValues } from "@/services/schema/login.schema";
import type { Role } from "@/stores/auth-store";

export type MockAuthUser = {
  id: string;
  phone: string;
  name: string;
  role: Role;
  avatar: string;
  gender?: "male" | "female";
  registeredAt?: string;
};

export type MockLoginResponse = {
  user: MockAuthUser;
  accessToken: string;
};

const mockUsers: Array<MockLoginResponse & { password: string }> = [
  {
    user: {
      id: "1",
      phone: "0123456789",
      name: "Admin User",
      role: "admin",
      avatar: "/avatar.png",
    },
    password: "123456",
    accessToken: "admin-token",
  },
  {
    user: {
      id: "2",
      phone: "0987654321",
      name: "Trainer User",
      role: "trainer",
      avatar: "/avatar.png",
    },
    password: "123456",
    accessToken: "trainer-token",
  },
  {
    user: {
      id: "3",
      phone: "0868729154",
      name: "Member User",
      role: "member",
      avatar: "/avatar.png",
      gender: "male",
      registeredAt: "2026-03-01",
    },
    password: "123456",
    accessToken: "member-token",
  },
];

export const isDemoPhone=(phone:string)=>mockUsers.some(account=>account.user.phone===phone);

export async function loginMockService(
  data: LoginFormValues,
): Promise<MockLoginResponse> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  const identifier = data.identifier.trim().toLowerCase();
  const account = mockUsers.find(({ user, password }) => {
    const aliases = [user.role, `${user.role}@faliz.example`, user.phone];
    return aliases.includes(identifier) && password === data.password;
  });

  if (!account) throw new Error("Invalid credentials");

  const { password: _password, ...response } = account;
  return response;
}
