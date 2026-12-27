"use client";
import {createContext, useContext} from "react";
import {useAuthStore, type User} from "./auth-store";

export const DemoMember = createContext<User | null>(null);
export function useMember() {
  const demo = useContext(DemoMember);
  const account = useAuthStore(state => state.user);
  return demo ?? account;
}
