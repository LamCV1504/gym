"use client";
import { useConfirmation } from "@/components/ui/form-feedback";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Images, Minus, Plus, Send, Upload, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/auth-store";
import styles from "./moments.module.css";

type Story = {
  id: string; author: string; name: string; avatar: string; photo: string;
  created: number; kind: string; caption: string; privacy: string;
  seen?: boolean; reaction?: string; replies?: string[]; reported?: boolean;
};
type Collection = { stories: Story[]; blocked: string[]; small: boolean };
const day = 86400000;

function demo(now: number): Collection {
  return { small: false, blocked: [], stories: [
    ["Alex", "/member-hero-male.png", "PR", "Squat · 100 kg"],
    ["Jane", "/member-hero-female.png", "Streak", "7 days 🔥"],
    ["John", "/gym1.jpg", "Check-in", "FALIZ Gym"],
  ].map(([name, photo, kind, caption], i) => ({
    id: name, author: name, name, photo, kind, caption, avatar: i === 1 ? "/avatar2.jpg" : "/avatar1.jpg",
    created: now - (2 + i * 12) * 60000, privacy: "public",
  })) };
}

async function resize(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", .8);
}

export function FloatingMoments({ hidden }: { hidden: boolean }) {
  const user = useAuthStore(s => s.user);
  return user?.role === "member" ? <Moments key={user.id} uid={user.id} name={user.name} hidden={hidden} /> : null;
}

function Moments({ uid, name, hidden }: { uid: string; name: string; hidden: boolean }) {
  const ask = useConfirmation();
  const { i18n } = useTranslation();
  const tr = (vi: string, en: string, ja: string) => i18n.language === "vi" ? vi : i18n.language === "ja" ? ja : en;
  const key = "faliz:moments:v1:" + uid;
  const [shown, setShown] = useState(false);
  const [data, setData] = useState<Collection>();
  const [now, setNow] = useState(0);
  const [view, setView] = useState("list");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function refresh() {
      const time = Date.now();
      setNow(time);
      setData(previous => {
        let value = previous;
        if (!value) {
          try { value = JSON.parse(localStorage.getItem(key) || "null"); } catch { /* use demo */ }
        }
        const base = value ?? demo(time);
        const stories = base.stories.filter(s => time - s.created < day);
        return stories.length === base.stories.length ? base : { ...base, stories };
      });
    }
    const start = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    return () => { clearTimeout(start); clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [key]);

  useEffect(() => {
    if (!data) return;
    let failure = false;
    try { localStorage.setItem(key, JSON.stringify(data)); }
    catch { failure = true; }
    const status = setTimeout(() => setFailed(failure), 0);
    return () => clearTimeout(status);
  }, [data, key]);

  if (!data) return null;
  const stories = data.stories.filter(s => !data.blocked.includes(s.author) && now - s.created < day);
  const unread = stories.filter(s => !s.seen);
  const index = stories.findIndex(s => s.id === view);
  const active = stories[index];
  const age = (s: Story) => {
    const m = Math.max(0, Math.floor((now - s.created) / 60000));
    return m < 60 ? m + "m" : Math.floor(m / 60) + "h";
  };
  const privacy = { private: tr("Chỉ mình tôi","Only me","自分のみ"), followers: tr("Người theo dõi","Followers","フォロワー"), public: tr("Công khai","Public","公開") };
  function dismiss() {
    setShown(false);
    setView("list");
    setPhoto("");
    setError(false);
  }
  function picker(label: string, items: Record<string,string>, field: string, value?: string) {
    return (
      <Select items={items} name={field} value={value} defaultValue={value ? undefined : Object.keys(items)[0]}
        onValueChange={next => { if (value && next) update(active.id, { privacy: next }); }}>
        <SelectTrigger aria-label={label} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          {Object.entries(items).map(([id,text]) => <SelectItem key={id} value={id}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  }
  const update = (id: string, patch: Partial<Story>) => setData({ ...data, stories: data.stories.map(s => s.id === id ? {...s, ...patch} : s) });
  const open = (s: Story) => { update(s.id, { seen:true }); setView(s.id); };
  const badge = unread.length > 0 && <span className="absolute -right-1 -top-1 grid size-7 place-items-center rounded-full bg-amber-400 text-xs font-bold text-black shadow">{unread.length}</span>;
  const avatar = (s: Story) => <Avatar src={s.avatar} name={s.name} className="size-8 border-2 border-white/70" />;
  const add = tr("Thêm Moment","Add Moment","Momentを追加");
  const close = tr("Đóng","Close","閉じる");
  const audience = tr("Quyền riêng tư","Privacy","公開範囲");
  return <>
    <div hidden={hidden} className="absolute bottom-16 right-0">
      {data.small || !stories.length ?
        <Button variant="custom" aria-label={tr("Mở rộng Moments","Expand Moments","Momentsを展開")} className="relative grid size-14 place-items-center rounded-2xl border bg-popover shadow-lg" onClick={() => stories.length ? setData({...data, small:false}) : setShown(true)}><Images />{badge}</Button>
        : <>
          <Button variant="custom" className={styles.stack} aria-label={"Moments · " + unread.length + tr(" chưa xem"," unseen"," 未読")} onClick={() => setShown(true)}>
            {stories.slice(0,3).map((s,i) => <span key={s.id} className={styles.card} data-depth={i} style={{backgroundImage:"linear-gradient(transparent 45%,#000c),url(" + s.photo + ")"}}>
              {avatar(s)}<span className="w-full truncate text-left text-xs font-semibold">{s.name.split(" ")[0]} · {age(s)}</span>
            </span>).reverse()}
            {badge}
          </Button>
          <Button variant="custom" aria-label={tr("Thu gọn Moments","Collapse Moments","Momentsを縮小")} className="absolute right-1 top-7 grid size-7 place-items-center rounded-full bg-black/55 text-white" onClick={() => setData({...data,small:true})}><Minus size={16}/></Button>
        </>}
    </div>
    <Dialog open={shown} onOpenChange={next => { if (!next) dismiss(); }}>
    <DialogContent className={styles.panel}>
      <header className="mb-2 flex items-center gap-2">
        {view !== "list" && <Button variant="custom" aria-label={tr("Quay lại","Back","戻る")} onClick={() => setView("list")}><ChevronLeft/></Button>}
        <DialogTitle className="flex-1 text-lg font-bold">{view === "add" ? add : "Moments · " + unread.length}</DialogTitle>
        <Button variant="custom" aria-label={close} onClick={() => dismiss()}><X size={20}/></Button>
      </header>
      {failed && <p role="alert">{tr("Không lưu được. Hãy giải phóng bộ nhớ.","Storage unavailable. Free up space.","保存できません。空き容量を確認してください。")}</p>}
      {view === "add" ? <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const caption = String(fields.get("caption")).trim();
        if (!caption && !photo) return;
        const created = Date.now();
        const story = {id:String(created), author:uid, name, avatar:"/avatar1.jpg", photo:photo || "/gym1.jpg", created, caption, kind:String(fields.get("kind")), privacy:String(fields.get("privacy")), seen:true};
        setNow(created);
        setData({...data,stories:[story,...data.stories]});
        setView(story.id);
        setPhoto("");
      }}>
        {photo && <div className="h-44 rounded-2xl bg-cover bg-center" style={{backgroundImage:"url("+photo+")"}}/>}
        <div className="flex justify-around">
          {[true,false].map(camera => <label key={String(camera)} className="flex gap-2 border focus-within:ring">
            {camera ? <><Camera/>{tr("Chụp ảnh","Camera","カメラ")}</> : <><Upload/>{tr("Tải ảnh","Upload","アップロード")}</>}
            <Input className="sr-only" type="file" accept="image/*" capture={camera ? "environment" : undefined} disabled={busy} onChange={async e => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              setBusy(true); setError(false);
              try { setPhoto(await resize(file)); } catch { setError(true); }
              finally { setBusy(false); }
            }}/>
          </label>)}
        </div>
        {error && <p role="alert">{tr("Ảnh không hợp lệ","Invalid image","無効な画像")}</p>}
        {picker("Moment", {Moment:"Moment", Workout:"Workout", PR:"PR", Streak:"Streak", "Check-in":"Check-in"}, "kind")}
        <Input name="caption" required={!photo} pattern={photo ? undefined : ".*\\S.*"} maxLength={160} placeholder={tr("Thành tích hoặc lời nhắn…","Achievement or caption…","記録やメッセージ…")}/>
        <div>{audience}{picker(audience, privacy, "privacy")}</div>
        <Button variant="custom" type="submit" disabled={busy} className="mt-3 w-full bg-amber-400 font-semibold text-black">{tr("Đăng","Post","投稿")} · 24h</Button>
      </form> : active ? <div key={active.id} className="space-y-2">
        <div className="relative flex h-[min(48dvh,430px)] flex-col justify-between overflow-auto rounded-3xl bg-stone-800 bg-cover bg-center p-4 text-white" style={{backgroundImage:"linear-gradient(#0009,transparent 35%,#000c),url("+active.photo+")"}}>
          <div className="flex items-center gap-2">{avatar(active)}{active.name} · {age(active)}</div>
          <div className="flex justify-between">
            {[-1,1].map(d => <Button variant="custom" key={d} className="bg-black/40" aria-label={d<0 ? tr("Tin trước","Previous","前へ") : tr("Tin sau","Next","次へ")} disabled={!stories[index+d]} onClick={() => open(stories[index+d])}>{d<0 ? <ChevronLeft/> : <ChevronRight/>}</Button>)}
          </div>
          <div className="wrap-anywhere"><strong className="text-amber-300">{active.kind}</strong><p className="text-lg">{active.caption}</p></div>
        </div>
        {active.author === uid ? <div className="flex gap-2">
          {picker(audience, privacy, "privacy", active.privacy)}
          <Button variant="custom" className="text-red-500" onClick={async () => {
            if (!await ask(tr("Xóa tin này?","Delete Moment?","削除しますか？"))) return;
            setData({...data,stories:data.stories.filter(s => s.id !== active.id)}); setView("list");
          }}>{tr("Xóa","Delete","削除")}</Button>
        </div> : <>
          <div className="flex justify-around">{["🔥","💪","❤️","👏"].map(r => <Button variant="custom" key={r} className="text-xl" aria-pressed={active.reaction === r} onClick={() => update(active.id,{reaction:active.reaction === r ? undefined : r})}>{r}</Button>)}</div>
          {active.replies?.map((r,i) => <p className="wrap-anywhere rounded-xl bg-muted p-2" key={i}>{r}</p>)}
          <form className="flex" onSubmit={e => {
            e.preventDefault();
            const reply = String(new FormData(e.currentTarget).get("reply")).trim();
            if (reply) update(active.id,{replies:[...active.replies ?? [],reply]});
            e.currentTarget.reset();
          }}>
            <Input name="reply" maxLength={300} placeholder={tr("Trả lời…","Reply…","返信…")} required/>
            <Button variant="custom" type="submit" aria-label={tr("Gửi","Send","送信")}><Send size={18}/></Button>
          </form>
          <Button variant="custom" onClick={async () => {
            if (!await ask(tr("Chặn ","Block ","ブロック: ")+active.name+"?")) return;
            setData({...data,blocked:[...data.blocked,active.author]}); setView("list");
          }}>{tr("Chặn","Block","ブロック")}</Button>
          <Button variant="custom" disabled={active.reported} onClick={() => update(active.id,{reported:true})}>{active.reported ? tr("Đã ghi nhận","Recorded locally","記録済み") : tr("Báo cáo","Report","報告")}</Button>
        </>}
      </div> : <>
        <Button variant="custom" className="flex w-full items-center gap-3 font-medium" onClick={() => {setPhoto(""); setError(false); setView("add");}}><Plus className="size-10 rounded-full bg-amber-400 p-2 text-black"/>{add}</Button>
        {stories.map(s => <Button variant="custom" key={s.id} onClick={() => open(s)} className="flex w-full items-center gap-3 text-left">
          <span className={s.seen ? "" : "rounded-full ring-2 ring-amber-400"}>{avatar(s)}</span>
          <span className="flex-1">{s.name}<small className="block text-muted-foreground">{s.kind} · {age(s)}</small></span>
          <span className="h-14 w-11 rounded-xl bg-cover bg-center" style={{backgroundImage:"url("+s.photo+")"}}/>
        </Button>)}
        {data.blocked.map(id => <Button variant="custom" key={id} onClick={() => setData({...data,blocked:data.blocked.filter(b => b !== id)})}>{tr("Bỏ chặn","Unblock","解除")} · {id}</Button>)}
      </>}
      <p className="mt-3 text-xs text-muted-foreground">{tr("Bản thử nghiệm · Tin, quyền riêng tư và tương tác chỉ lưu trên thiết bị này.","Demo · Stories, privacy and interactions stay on this device.","デモ · 投稿、公開設定、反応は端末内のみ。")}</p>
    </DialogContent>
    </Dialog>
  </>;
}
