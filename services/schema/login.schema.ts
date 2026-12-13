import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(6, "Minimum 6 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
