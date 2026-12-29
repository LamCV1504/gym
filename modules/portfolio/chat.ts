import {chats} from "@/modules/chat/chat-data";

export function demoChat(uid:string, refresh:()=>void) {
  const items=chats.map((c,i)=>({...c,id:"demo:"+c.id,pinned:0,frequency:1,latest:i+1,recent:i+1,
    preview:["Yoga · 07:00 🧘","HIIT · 18:30 🔥","Ready for leg day?","Great workout! 💪"][i]}));
  const messages=items.map(c=>[{id:c.latest,sender:c.id,name:c.name,text:c.preview,time:Date.now()-600000}]);
  return {
    emit(event:string,body:{id:string;pinned?:boolean;last?:number|null}){
      const item=items.find(c=>c.id===body.id);
      if(!item)return;
      if(event==="chat:pin")item.pinned=Number(body.pinned);
      if(event==="chat:read" && !item.unread)return;
      if(event==="chat:read")item.unread=0;
      refresh();
    },
    timeout(){
      return {async emitWithAck(event:string,body?:{id:string;text?:string;before?:number;nonce?:string}){
        if(event==="chat:list")return structuredClone(items);
        const index=items.findIndex(c=>c.id===body?.id);
        if(index<0)return false;
        if(event==="chat:history")return messages[index].filter(m=>m.id<(body?.before??Infinity)).slice(-50);
        if(event==="message:send" && body?.text){
          const id=Date.now();
          messages[index].push({id,sender:uid,name:"",text:body.text,time:id});
          Object.assign(items[index],{preview:body.text,latest:id,recent:id});
          refresh();
          return true;
        }
        return false;
      }};
    }
  };
}
