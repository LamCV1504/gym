import type { LoginFormValues } from "../schema/login.schema";
import { loginMockService } from "@/services/mock/auth.mock";

export const loginApi = (data: LoginFormValues) => loginMockService(data);
