import type { User } from "@/stores/auth-store";
import { roles, sample, type Role } from "./data";

export function demoRole(value?:string) {
  return roles.find(role=>role===value);
}

export function demoUser(role:Role):User {
  return {
    id:"showcase-"+role, name:sample(role).name,
    role:role==="pt"?"trainer":role==="member"?"member":"admin",
    phone:{staff:"0900000004",member:"0900000001",pt:"0900000002","branch-manager":"0900000003"}[role],
    avatar:role==="member"?"/avatar2.jpg":role==="pt"?"/avatar1.jpg":"/avatar2.jpg",
    gender:"male", registeredAt:"2025-01-01",
  };
}
