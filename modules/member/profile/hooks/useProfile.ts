// profile.store.ts
import { create } from "zustand";
import { Membership, UserProfile } from "../typpe";

interface ProfileState {
  profile: UserProfile | null;
  revision:number;
  membership: Membership | null;

  setProfile: (data: UserProfile) => void;
  setMembership: (data: Membership) => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  profile:null,
  revision:0,
  membership:null,

  setProfile: (data) => set({ profile: data }),
  setMembership: (data) => set({ membership: data }),
}));
