import vTaper from "./v-taper.json";
import type { Exercise } from "../type";

const originals: Exercise[] = [
  {
    id: 1,
    name: "Push Up",
    youtubeId: "IODxDxX7oi4",
    muscles: ["Chest"],
    description: "Push up basic",
    layout: "horizontal", // 🎬 video ngang nổi bật
  },
    {
    id: 5,
    name: "Lunges",
    youtubeId: "UIcct-7b6oE",
    muscles: ["Legs"],
    description: "Leg workout",
    layout: "vertical",
  },
  {
    id: 2,
    name: "Squat",
    youtubeId: "aclHkVaku9U",
    muscles: ["Legs"],
    description: "Squat exercise",
    layout: "vertical", // 📱 video dọc kiểu reels
  },
  {
    id: 3,
    name: "Plank",
    youtubeId: "pSHjTRCQxIw",
    muscles: ["Core"],
    description: "Core stability",
    layout: "vertical",
  },


  {
    id: 6,
    name: "Burpees",
    youtubeId: "TU8QYVW0gDU",
    muscles: ["Full Body"],
    description: "High intensity",
    layout: "horizontal",
  },
];

export const exercises: Exercise[] = [
  ...vTaper.map((item, index): Exercise => ({
    ...item,
    id: item.name === "Pull Up" ? 4 : 100 + index,
    layout: "horizontal",
  })),
  ...originals,
];
