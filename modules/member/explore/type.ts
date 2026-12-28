
export type Exercise = {
  id: number;
  name: string;
  vi?: string;
  gear?: string;
  musclesVi?: string;
  stepsVi?: string;
  cue?: string;
  cueVi?: string;
  plan?: { day: string; sets: string; priority: string }[];
  youtubeId: string;
  muscles: string[];
  description: string;
  layout: "square" | "vertical" | "horizontal";
};