"use client";

import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, ImagePlus, Link2, MessageCircle, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyArt } from "@/components/common/empty-art";
import { useConfirmation } from "@/components/ui/form-feedback";
import { useClasses } from "../../classes/hooks/use-classes";
import { useAuthStore } from "@/stores/auth-store";
import { useMomentInbox } from "../../home/FloatingMoments";
import { resize } from "../../resize-photo";

type Comment = { id: number; name: string; text: string };
type Post = Comment & {
  created: number; mine: number; photo: number; likes: number; liked: number; comments: Comment[];
};

export function FeedList({ mine = false }: { mine?: boolean }) {
  const user = useAuthStore(s => s.user);
  return user ? <MemberFeed key={user.id} user={user} mine={mine} /> : <Skeleton className="h-40" />;
}

function MemberFeed({ user, mine }: { user: {id:string;name:string;avatar:string}; mine:boolean }) {
  const { tr, locale } = useClasses();
  const params = useSearchParams();
  const target = mine ? null : params.get("post");
  const inbox = useMomentInbox();
  const ask = useConfirmation();
  const client = useQueryClient();
  const [limit, setLimit] = useState(20);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState("");
  const [processing, setProcessing] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const endpoint=user.id.startsWith("showcase-")?"/api/portfolio/feeds":"/api/feeds";
  const fail = tr("Không thể cập nhật bảng tin.","Could not update feed.","更新できませんでした。");
  const query = useQuery({
    queryKey: ["feeds", user.id, mine, target, limit],
    refetchInterval: 20000,
    gcTime: 0,
    queryFn: async ({signal}): Promise<Post[]> => {
      const params = new URLSearchParams({limit:String(limit)});
      if (mine) params.set("mine","1");
      if (target) params.set("post",target);
      const response = await fetch(endpoint+"?" + params, {signal,cache:"no-store"});
      if (!response.ok) throw new Error(fail);
      return response.json();
    },
  });
  const change = useMutation({
    mutationFn: async (body: Record<string,unknown>) => {
      const response = await fetch(endpoint, {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
      });
      if (!response.ok) throw new Error(fail);
    },
    onSuccess: () => client.invalidateQueries({queryKey:["feeds",user.id]}),
    onError: () => { toast.error(fail); },
  });
  const busy = change.isPending;
  const send = tr("Gửi","Send","送信");
  const remove = tr("Xóa bài viết","Delete post","投稿を削除");
  const share = tr("Sao chép liên kết","Copy link","リンクをコピー");
  const prompt = tr("Chia sẻ buổi tập với cộng đồng…","Share your workout with the community…","トレーニングを共有…");
  return <div className="mx-auto max-w-xl space-y-4 pb-8">
    {target ? <Link className="text-sm text-primary-text" href={`/${locale}/feeds`}>← {tr("Bảng tin","Feed","フィード")}</Link> :
      <Card className="gap-3 p-4">
        <div className="flex gap-3">
          <Avatar name={user.name} src={user.avatar || undefined} />
          <textarea className="min-h-20 min-w-0 flex-1 resize-y rounded-xl bg-muted/50 p-3 text-sm focus-visible:outline-ring"
            aria-label={prompt} placeholder={prompt} value={text} maxLength={2000} disabled={busy}
            onChange={e => setText(e.target.value)} />
        </div>
        {photo && <div className="relative">
          <div className="h-48 rounded-xl bg-contain bg-center bg-no-repeat" style={{backgroundImage:`url(${photo})`}} />
          <Button className="absolute right-2 top-2" variant="secondary" size="icon" disabled={busy}
            aria-label={tr("Bỏ ảnh","Remove photo","写真を削除")} onClick={()=>setPhoto("")}><X /></Button>
        </div>}
        <div className="flex items-center justify-between border-t pt-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 text-sm focus-within:ring-2">
            <ImagePlus size={18} />{processing ? "…" : tr("Ảnh","Photo","写真")}
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={processing || busy}
              onChange={async e=>{
                const file=e.target.files?.[0];
                e.target.value="";
                if (!file) return;
                setProcessing(true);
                try {
                  if (file.size > 10000000) throw new Error();
                  setPhoto(await resize(file));
                } catch { toast.error(tr("Chọn ảnh hợp lệ dưới 10 MB.","Choose an image under 10 MB.","10 MB未満の画像を選択してください。")); }
                finally { setProcessing(false); }
              }} />
          </label>
          <Button disabled={busy || processing || (!text.trim() && !photo)}
            onClick={()=>change.mutate({action:"post",text,photo},{onSuccess:()=>{setText("");setPhoto("");}})}>
            <Send />{tr("Đăng bài","Post","投稿")}
          </Button>
        </div>
      </Card>}
    {!target && !mine && inbox.uid===user.id && inbox.unread.length>0 &&
      <div className="flex gap-3 overflow-x-auto py-1">{inbox.unread.map(s=>
        <Button key={s.id} variant="outline" onClick={()=>inbox.open(s.id)}>Moments · {s.name}</Button>)}</div>}
    {query.isPending && <Skeleton className="h-52" />}
    {query.isError && <Button variant="outline" onClick={()=>query.refetch()}>{fail} {tr("Thử lại","Retry","再試行")}</Button>}
    {query.data?.length===0 && <EmptyArt text={target ? tr("Không tìm thấy bài viết.","Post unavailable.","投稿がありません。") : tr("Chưa có bài viết.","No posts yet.","まだ投稿がありません。")} />}
    {query.data?.map(p=><Card key={p.id} className="gap-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar name={p.name} src={p.mine ? user.avatar || undefined : undefined} />
        <div className="min-w-0 flex-1"><strong className="block truncate text-sm">{p.name}</strong>
          <time className="text-xs text-muted-foreground">{new Date(p.created).toLocaleString(locale,{dateStyle:"medium",timeStyle:"short"})}</time>
        </div>
        {!!p.mine && <Button size="icon-sm" variant="ghost" aria-label={remove} disabled={busy}
          onClick={async()=>{if(await ask(remove+"?")) change.mutate({action:"delete",id:p.id});}}><Trash2 /></Button>}
      </div>
      {p.text && <p className="whitespace-pre-wrap break-words text-sm">{p.text}</p>}
      {!!p.photo && <Image unoptimized width={1200} height={900} src={`${endpoint}?photo=${p.id}`}
        alt={tr("Ảnh bài viết","Post photo","投稿画像")} className="h-auto max-h-[60vh] w-full rounded-xl object-contain" />}
      <div className="flex items-center gap-2 border-t pt-2">
        <Button variant="ghost" disabled={busy} aria-label={tr("Thích","Like","いいね")} aria-pressed={!!p.liked}
          onClick={()=>change.mutate({action:"like",id:p.id,liked:!p.liked})}>
          <Heart className={p.liked ? "fill-primary text-primary" : ""} />{p.likes}
        </Button>
        <Button variant="ghost" aria-expanded={opened===p.id} aria-label={tr("Bình luận","Comments","コメント")}
          onClick={()=>{setComment(""); setOpened(opened===p.id?null:p.id);}}><MessageCircle />{p.comments.length}</Button>
        <Button className="ml-auto" variant="ghost" size="icon" title={share} aria-label={share} onClick={async()=>{
          const url=location.origin+"/"+locale+"/feeds?post="+p.id;
          try { await navigator.clipboard.writeText(url); toast.success(tr("Đã sao chép liên kết","Link copied","コピーしました")); }
          catch { window.prompt(share,url); }
        }}><Link2 /></Button>
      </div>
      {opened===p.id && <>
        {p.comments.map(c=><p key={c.id} className="break-words rounded-xl bg-muted/60 p-3 text-sm"><strong>{c.name}</strong> {c.text}</p>)}
        <form className="flex gap-2" onSubmit={e=>{
          e.preventDefault();
          const message=comment.trim();
          if (message && !busy) change.mutate({action:"comment",id:p.id,text:message},{onSuccess:()=>setComment("")});
        }}>
          <Input name="message" value={comment} onChange={e=>setComment(e.target.value)} disabled={busy} maxLength={500} placeholder={tr("Viết bình luận…","Write a comment…","コメントを書く…")} />
          {comment.trim() && <Button type="submit" size="icon" disabled={busy} aria-label={send}><Send /></Button>}
        </form>
      </>}
    </Card>)}
    {query.data?.length===limit && limit<200 && <Button variant="outline" onClick={()=>setLimit(limit+20)}>{tr("Xem thêm","Load more","もっと見る")}</Button>}
  </div>;
}
