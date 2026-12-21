"use client";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardContent,CardDescription} from "@/components/ui/card";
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
  if(!profile)return null;
  const fields=[
    ["yearOfBirth",tr("Năm sinh","Birth year","生年")],
    ["height",tr("Chiều cao","Height","身長")+" (cm)"],
    ["weight",tr("Cân nặng","Weight","体重")+" (kg)"],
    ["bodyFat",tr("Mỡ cơ thể","Body fat","体脂肪")+" (%)"],
    ["chest",tr("Ngực","Chest","胸囲")+" (cm)"],
    ["waist",tr("Eo","Waist","腹囲")+" (cm)"],
    ["hip",tr("Hông","Hip","ヒップ")+" (cm)"],
    ["arm",tr("Tay","Arm","腕")+" (cm)"],
    ["thigh",tr("Đùi","Thigh","太もも")+" (cm)"]
  ] as const;
  return <div className="space-y-4">
    <Card><CardHeader>
      <Avatar src={profile.avatar} name={profile.name}/>
      <CardTitle>{profile.name}</CardTitle>
      <CardDescription>{profile.phone}{profile.email&&" · "+profile.email}</CardDescription>
    </CardHeader>
    {profile.id.startsWith("member-")&&<CardContent>
      {!editing?<Button onClick={()=>{edit(true);notify("")}}>{tr("Sửa hồ sơ","Edit profile","編集")}</Button>:
      <form method="post" className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if(busy)return;
        const form=new FormData(e.currentTarget);
        const details={email:form.get("email")||undefined,gender:form.get("gender")||undefined,
          goal:profile.goal,targetWeight:profile.targetWeight,
          ...Object.fromEntries(fields.map(([key])=>[key,form.get(key)?Number(form.get(key)):undefined]))};
        pending(true);notify("");
        try{
          const res=await saveProfile(profile.id,{revision,name:form.get("name"),details});
          if(res.status===409)return notify(tr("Hồ sơ đã thay đổi. Tải lại trang trước khi sửa.","Profile changed. Reload before editing.","再読み込みしてください。"));
          if(!res.ok)throw Error();
          const saved=await res.json();
          const user=useAuthStore.getState().user;
          if(user?.id!==profile.id)return;
          useProfileStore.setState({profile:saved.profile,revision:saved.revision});
          const gender=saved.profile.gender;
          useAuthStore.getState().setUser({...user,name:saved.profile.name,gender:gender==="male"||gender==="female"?gender:undefined});
          edit(false);notify(tr("Đã lưu hồ sơ.","Profile saved.","保存しました。"));
        }catch{notify(tr("Không lưu được hồ sơ.","Could not save profile.","保存できません。"))}
        finally{pending(false)}
      }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
          {fields.map(([key,label])=><Field key={key}>{label}<Input name={key} type="number" defaultValue={profile[key]}
            min={key==="yearOfBirth"?1900:key==="bodyFat"?0:0.01} max={key==="yearOfBirth"?new Date().getFullYear():key==="bodyFat"?100:undefined} step={key==="yearOfBirth"?1:"any"}/></Field>)}
        </div>
        <div className="flex justify-end gap-2">
          <Button disabled={busy} type="button" variant="outline" onClick={()=>{edit(false);notify("")}}>{tr("Hủy","Cancel","キャンセル")}</Button>
          <Button disabled={busy} type="submit">{tr("Lưu hồ sơ","Save profile","保存")}</Button>
        </div>
      </form>}
      <CardDescription role="status">{message}</CardDescription>
    </CardContent>}
    </Card>
    {!editing&&<ProfileTabs/>}
  </div>;
}
