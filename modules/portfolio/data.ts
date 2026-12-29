export const roles = ["branch-manager", "staff", "pt", "member"] as const;
export type Role = typeof roles[number];

const samples: Record<Role, {name:string; branch:string; rows:[string,string,string,number,number][]}> = {
  "branch-manager": {
    name: "Minh Nguyễn", branch: "FALIZ · Quận 1",
    rows: [
      ["07:00","Morning Yoga","Mai Anh",16,18],
      ["09:30","Pilates","Linh Trần",12,12],
      ["16:00","Strength","An Phạm",9,16],
      ["18:30","Boxing","Huy Lê",14,20],
      ["20:00","Cycling","Vy Hồ",18,20],
    ],
  },
  staff: { name: "Linh Tran", branch: "FALIZ · Quận 1", rows: [] },
  pt: {
    name: "An Phạm", branch: "FALIZ · Quận 1",
    rows: [
      ["08:00","Alex Tran","Upper body",8,12],
      ["10:30","Minh Lê","Mobility",3,10],
      ["15:00","Hà Nguyễn","Lower body",6,16],
      ["18:00","Ryan Phan","Full body",10,12],
    ],
  },
  member: {name:"Alex Tran", branch:"FALIZ · Quận 1", rows:[]},
};

export function sample(role:Role) {
  const {name,branch,rows}=samples[role];
  return {name,branch,rows:rows.map(([time,title,detail,value,total],i)=>({
    time,title,detail,value,total,done:i===0,
  }))};
}
export type PreviewData = ReturnType<typeof sample>;
