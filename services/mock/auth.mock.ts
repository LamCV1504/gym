import type { LoginFormValues } from "@/services/schema/login.schema";
import type { Role } from "@/stores/auth-store";

export type MockAuthUser = {
  id: string;
  phone: string;
  name: string;
  role: Role;
  avatar: string;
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
    },
    password: "123456",
    accessToken: "member-token",
  },
];

export async function loginMockService(
  data: LoginFormValues,
): Promise<MockLoginResponse> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  const account = mockUsers.find(
    ({ user, password }) =>
      user.phone === data.phone && password === data.password,
  );

  if (!account) throw new Error("Invalid phone number or password");

  const { password: _password, ...response } = account;
  return response;
}
