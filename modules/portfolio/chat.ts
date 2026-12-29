import {chats} from "@/modules/chat/chat-data";

export function createDemoChat(uid:string) {
  const items=chats.map((c,i)=>({...c,id:"demo:"+c.id,pinned:0,frequency:1,latest:i+1,recent:i+1,
    preview:["Yoga · 07:00 🧘","HIIT · 18:30 🔥","Ready for leg day?","Great workout! 💪"][i]}));
  const messages=items.map(c=>[{id:c.latest,sender:c.id,name:c.name,text:c.preview,time:Date.now()-600000}]);
  return (event:string, body?:{id:string; pinned?:boolean; text?:string; before?:number}) => {
    if (event === "chat:list") return items;
    const index = items.findIndex(item => item.id === body?.id);
    if (index < 0 || !body) return false;
    const item = items[index];
    switch (event) {
      case "chat:history":
        return messages[index].filter(m => m.id < (body.before ?? Infinity)).slice(-50);
      case "chat:pin":
        item.pinned = Number(body.pinned);
        return true;
      case "chat:read":
        item.unread = 0;
        return true;
      case "message:send": {
        if (!body.text) return false;
        const id = Date.now();
        messages[index].push({id,sender:uid,name:"",text:body.text,time:id});
        Object.assign(item,{preview:body.text,latest:id,recent:id});
        return true;
      }
      default:
        return false;
    }
  };
}

export function demoChat(refresh:()=>void) {
  async function request(event:string,body?:object) {
    const response = await fetch("/api/portfolio/chat", {
      method:"POST", body:JSON.stringify({event,body}),
    });
    if (!response.ok) throw new Error("Demo chat unavailable");
    const result = await response.json();
    if (event === "message:send" || event === "chat:read" || event === "chat:pin") refresh();
    return result;
  }
  return {
    emit(event:string,body:object){ void request(event,body).catch(()=>refresh()); },
    timeout(){ return {emitWithAck:request}; },
  };
}
