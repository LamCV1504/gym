"use client";
import {Camera, Pencil} from "lucide-react";
import {Dialog,DialogHeader,DialogContent} from "@/components/ui/dialog";
import {Skeleton} from "@/components/ui/skeleton";
import {Badge} from "@/components/ui/badge";
import {resize} from "@/modules/member/resize-photo";
import {useMembership} from "@/modules/member/membership/use-membership";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Card,CardTitle,CardDescription} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from "@/components/ui/select";
import {Avatar} from "@/components/ui/avatar";
import {Field} from "@/modules/member/workout/fields";
import {useProfileStore} from "@/modules/member/profile/hooks/useProfile";
import {saveProfile} from "@/modules/member/profile/hooks/use-preferences";
import {useAuthStore} from "@/stores/auth-store";
import {useClasses} from "@/modules/member/classes/hooks/use-classes";
import {ProfileTabs} from "@/modules/member/profile/components/ProfileTabs";

export default function ProfilePage(){
  const {tr}=useClasses();
  const {profile,revision}=useProfileStore();
  const [editing,edit]=useState(false);
  const [busy,pending]=useState(false);
  const [message,notify]=useState("");
  const {query}=useMembership();
  const [avatar,setAvatar]=useState("");
  const [processing,setProcessing]=useState(false);
  const title=tr("Sửa hồ sơ","Edit profile","プロフィール編集");
  const close=()=>{if(!busy && !processing){edit(false);notify("");}};
  if(!profile)return <Skeleton className="h-40" />;
  const fields=[
    ["yearOfBirth",tr("Năm sinh","Birth year","生年")],
    ["height",tr("Chiều cao","Height","身長")+" (cm)"],
    ["weight",tr("Cân nặng","Weight","体重")+" (kg)"],
    ["targetWeight",tr("Cân nặng mục tiêu","Target weight","目標体重")+" (kg)"],
    ["bodyFat",tr("Mỡ cơ thể","Body fat","体脂肪")+" (%)"],
    ["chest",tr("Ngực","Chest","胸囲")+" (cm)"],
    ["waist",tr("Eo","Waist","腹囲")+" (cm)"],
    ["hip",tr("Hông","Hip","ヒップ")+" (cm)"],
    ["arm",tr("Tay","Arm","腕")+" (cm)"],
    ["thigh",tr("Đùi","Thigh","太もも")+" (cm)"]
  ] as const;
  return <div className="space-y-5 pb-8">
    <Card className="flex-row flex-wrap items-center gap-4 px-5">
      <Avatar className="size-20 text-xl [&_img]:object-cover" src={profile.avatar || undefined} name={profile.name}/>
      <div className="min-w-0 flex-1 basis-44 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="break-words text-xl">{profile.name}</CardTitle>
          {query.data && <Badge variant="secondary">{query.data.tier}</Badge>}
        </div>
        <CardDescription className="break-words">{[profile.phone,profile.email].filter(Boolean).join(" · ")}</CardDescription>
      </div>
      {(profile.id.startsWith("member-") || profile.id.startsWith("showcase-")) && <Button variant="outline" onClick={()=>{
        setAvatar(profile.avatar?.startsWith("data:image/jpeg;base64,") ? profile.avatar : "");
        edit(true);notify("");
      }}><Pencil/>{title}</Button>}
    </Card>
    {!editing && message && <p role="status" className="text-sm">{message}</p>}
    <ProfileTabs/>
    <Dialog open={editing} onOpenChange={open=>{if(!open)close();}}>
      <DialogContent className="inset-0 m-auto h-fit max-h-[90dvh] w-[min(44rem,94vw)] space-y-4 rounded-3xl p-5 text-sm">
        <DialogHeader title={title} closeLabel={tr("Đóng","Close","閉じる")} onClose={close}/>
      <form method="post" className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if(busy || processing)return;
        const form=new FormData(e.currentTarget);
        const details={email:form.get("email")||undefined,gender:form.get("gender")||undefined,
          goal:form.get("goal")||undefined,avatar:avatar||undefined,
          ...Object.fromEntries(fields.map(([key])=>[key,form.get(key)?Number(form.get(key)):undefined]))};
        pending(true);notify("");
        try{
          const res=await saveProfile(profile.id,{revision,name:form.get("name"),details});
          if(res.status===409)return notify(tr("Hồ sơ đã thay đổi. Tải lại trang trước khi sửa.","Profile changed. Reload before editing.","再読み込みしてください。"));
          if(!res.ok)throw Error();
          const saved=await res.json();
          const user=useAuthStore.getState().user;
          const demo=profile.id.startsWith("showcase-");
          if(!demo && user?.id!==profile.id)return;
          useProfileStore.setState({profile:saved.profile,revision:saved.revision});
          const gender=saved.profile.gender;
          if(!demo && user) useAuthStore.getState().setUser({...user,avatar:saved.profile.avatar,name:saved.profile.name,gender:gender==="male"||gender==="female"?gender:undefined});
          edit(false);notify(tr("Đã lưu hồ sơ.","Profile saved.","保存しました。"));
        }catch{notify(tr("Không lưu được hồ sơ.","Could not save profile.","保存できません。"))}
        finally{pending(false)}
      }}>
        <div className="flex items-center gap-3">
          <Avatar className="size-16 [&_img]:object-cover" name={profile.name} src={avatar || profile.avatar || undefined}/>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-muted px-3 py-2 focus-within:ring-2">
            <Camera size={16}/>{processing ? "…" : tr("Đổi ảnh đại diện","Change photo","写真を変更")}
            <input type="file" className="sr-only" disabled={busy||processing} accept="image/jpeg,image/png,image/webp"
              onChange={async e=>{
                const file=e.target.files?.[0];
                e.target.value="";
                if(!file)return;
                setProcessing(true);notify("");
                try{
                  if(file.size>10000000)throw Error();
                  setAvatar(await resize(file,384));
                }catch{notify(tr("Chọn ảnh hợp lệ dưới 10 MB.","Choose an image under 10 MB.","10 MB未満の画像を選択してください。"))}
                finally{setProcessing(false)}
              }}/>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 [&_button[role=combobox]]:w-full">
          <Field>{tr("Họ tên","Name","氏名")}<Input name="name" required maxLength={100} defaultValue={profile.name}/></Field>
          <Field>Email<Input name="email" type="email" defaultValue={profile.email}/></Field>
          <Select name="gender" defaultValue={profile.gender}>
            <Field>{tr("Giới tính","Gender","性別")}<SelectTrigger><SelectValue placeholder="—"/></SelectTrigger></Field>
            <SelectContent>
              <SelectItem value="male">{tr("Nam","Male","男性")}</SelectItem>
              <SelectItem value="female">{tr("Nữ","Female","女性")}</SelectItem>
              <SelectItem value="other">{tr("Khác","Other","その他")}</SelectItem>
            </SelectContent>
          </Select>
          <Select name="goal" defaultValue={profile.goal}>
            <Field>{tr("Mục tiêu tập luyện","Fitness goal","運動の目標")}<SelectTrigger><SelectValue placeholder="—"/></SelectTrigger></Field>
            <SelectContent>
              <SelectItem value="lose_weight">{tr("Giảm cân","Lose weight","減量")}</SelectItem>
              <SelectItem value="gain_muscle">{tr("Tăng cơ","Gain muscle","筋力アップ")}</SelectItem>
              <SelectItem value="maintain">{tr("Duy trì","Maintain","維持")}</SelectItem>
            </SelectContent>
          </Select>
          {fields.map(([key,label])=><Field key={key}>{label}<Input name={key} type="number" defaultValue={profile[key]}
            min={key==="yearOfBirth"?1900:key==="bodyFat"?0:0.01} max={key==="yearOfBirth"?new Date().getFullYear():key==="bodyFat"?100:undefined} step={key==="yearOfBirth"?1:"any"}/></Field>)}
        </div>
        {message && <p role="alert" className="text-destructive">{message}</p>}
        <div className="flex justify-end gap-2">
          <Button disabled={busy||processing} type="button" variant="outline" onClick={()=>{edit(false);notify("")}}>{tr("Hủy","Cancel","キャンセル")}</Button>
          <Button disabled={busy||processing} type="submit">{tr("Lưu hồ sơ","Save profile","保存")}</Button>
        </div>
      </form>
      </DialogContent>
    </Dialog>
  </div>;
}
