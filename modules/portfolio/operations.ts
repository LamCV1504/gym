export const operations = {
  members: [
    "Members",
    "Alex Tran · Active",
    "Minh Lê · Active",
    "Hà Nguyễn · Expiring",
  ],
  visits: ["Check-in & Visits", "Alex Tran · 08:15", "Minh Lê · 09:30"],
  retention: [
    "Member Retention",
    "Hà Nguyễn · 14 days inactive",
    "Ryan Phan · 21 days inactive",
  ],
  classes: [
    "Classes",
    "07:00 · Morning Yoga · 16/18",
    "09:30 · Pilates · 12/12",
    "16:00 · Strength · 9/16",
  ],
  waitlist: ["Waitlist", "Pilates · Alex Tran", "Pilates · Hà Nguyễn"],
  shifts: [
    "Work Shifts",
    "06:00 – 14:00 · Linh Tran",
    "14:00 – 22:00 · Mai Anh",
  ],
  equipment: ["Equipment", "Treadmill 01 · Ready", "Bike 03 · Maintenance"],
  cases: ["Support Cases", "Locker 12 · Lost key", "Bike 03 · Repair"],
  cash: [
    "Cash Reconciliation",
    "Morning shift · 2,400,000 ₫",
    "Evening shift · 1,800,000 ₫",
  ],
  transfers: ["Branch Transfers", "Alex Tran · Quận 1 → Quận 3"],
  reports: [
    "Reports",
    "Revenue · 4,200,000 ₫",
    "Peak occupancy · 82%",
    "Retention · 91%",
  ],
  settings: ["Branch Settings", "FALIZ · Quận 1", "Peak hours · 17:00 – 20:00"],
};
export type Operation = keyof typeof operations;
export function branchMenu(manager: boolean) {
  return (Object.keys(operations) as Operation[])
    .filter((k) => manager || !["members", "reports", "settings"].includes(k))
    .map((k) => ({ label: operations[k][0], href: "/home?branch=" + k }));
}
