import type Database from "better-sqlite3";

const people = [
  { id: "demo:an", name: "Minh An", avatar: "/avatar1.jpg", online: true },
  { id: "demo:linh", name: "Thảo Linh", avatar: "/avatar2.jpg", online: false },
  { id: "demo:nam", name: "HLV Hoàng Nam", avatar: "/inboy.jpg", online: true },
];

const groups = [
  { id: "demo:yoga", name: "Yoga buổi sáng", avatar: "/gym1.jpg" },
  { id: "demo:run", name: "Chạy bộ Quận 7", avatar: "/avatar2.jpg" },
  { id: "demo:lift", name: "Hội tập tạ", avatar: "/inboy.jpg" },
];

export const demoChats = [
  ...groups.map(g => ({ ...g, type: "class" as const })),
  ...people.map(p => ({ ...p, type: "direct" as const })),
];

// -1 represents the signed-in member. Demo rooms never share real group history.
const threads: [number, string][][] = [
  [[2,"Sáng mai lớp mình bắt đầu lúc 6:30 ở phòng A nhé."],[-1,"Mình cần mang thảm không anh?"],[2,"Phòng có sẵn thảm, chỉ cần mang nước thôi."],[1,"Hẹn gặp cả nhà sáng mai 🧘"]],
  [[0,"Chủ nhật chạy 5 km quanh hồ Bán Nguyệt nhé?"],[1,"Cho mình xin điểm hẹn với!"],[-1,"Gặp ở cầu Ánh Sao lúc 6 giờ nha."],[0,"Chốt! Mình mang nước cho cả nhóm."]],
  [[2,"Hôm nay tập chân, nhớ khởi động kỹ đầu gối."],[0,"Ai tập lúc 18h không?"],[-1,"Có mình, gặp ở khu squat nhé!"]],
  [[0,"Tối nay tập lưng chung không?"],[-1,"Được, 7 giờ mình tới."],[0,"Ok, mình đợi ở quầy lễ tân nhé 💪"]],
  [[1,"Bạn đặt được lớp Pilates chưa?"],[-1,"Mình đặt suất 17:30 rồi."],[1,"Mình cũng vừa đặt xong!"],[-1,"Hẹn gặp ở phòng B nha."]],
  [[2,"Sau buổi tập hôm qua vai còn đau không em?"],[-1,"Hôm nay em thấy ổn rồi anh."],[2,"Tốt rồi. Buổi tới mình kiểm tra lại kỹ thuật nhé."]],
];

export function seedDemo(db: Database.Database, user: string) {
  const person = db.prepare("INSERT OR IGNORE INTO chat_people VALUES(?,?)");
  const insert = db.prepare("INSERT OR IGNORE INTO chat_messages(room,sender,text,time,nonce) VALUES(?,?,?,?,?)");
  const mark = db.prepare("INSERT OR IGNORE INTO chat_reads VALUES(?,?,?)");
  db.transaction(() => {
    people.forEach(p => person.run(p.id,p.name));
    demoChats.forEach((chat,i) => {
      const room = JSON.stringify(["demo", user, chat.id]);
      if (db.prepare("SELECT 1 FROM chat_messages WHERE room=?").get(room)) return;
      threads[i].forEach(([who,text],j) => {
        const sender = who === -1 ? user : people[who].id;
        const time = Date.now() - ((6-i)*60-j*4)*60000;
        const row = insert.run(room,sender,text,time,room + ":" + j);
        if (who === -1) mark.run(user,room,row.lastInsertRowid);
      });
    });
  })();
}
