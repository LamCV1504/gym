"use client";
import { reportFieldError } from "@/components/ui/use-field-validation";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {CardDescription} from "@/components/ui/card";
import {Field} from "@/modules/member/workout/fields";
import type {Locale} from "@/i18n/types";

export function AccountForm({locale,action}:{locale:Locale;action:"register"|"change"|"reset"}){
  const tr=(vi:string,en:string,ja:string)=>locale==="vi"?vi:locale==="ja"?ja:en;
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [code,setCode]=useState("");
  const change=action==="change",register=action==="register";
  const title=register?tr("Đăng ký","Register","登録"):change?tr("Đổi mật khẩu","Change password","パスワード変更"):tr("Đặt lại mật khẩu","Reset password","パスワード再設定");
  if(code)return <div className="space-y-4">
    <p role="status">{register?tr("Đã tạo tài khoản.","Account created.","登録完了。"):tr("Đã cập nhật mật khẩu.","Password updated.","パスワードを更新しました。")}</p>
    <Field>{tr("Mã khôi phục mới","New recovery code","新しい復旧コード")}<Input readOnly value={code} onFocus={e=>e.target.select()}/></Field>
    <CardDescription>{tr("Lưu mã này ở nơi an toàn trước khi rời trang. Mã chỉ hiển thị một lần và thay thế mã cũ.","Save this code securely before leaving. It appears once and replaces the old code.","このコードは一度だけ表示され、以前のコードは無効になります。安全に保管してください。")}</CardDescription>
    {change&&<Button onClick={()=>setCode("")}>{tr("Đã lưu mã","Code saved","保存しました")}</Button>}
  </div>;
  return <form className="space-y-4" method="post" onSubmit={async e=>{
    e.preventDefault();
    if(busy)return;
    const form = e.currentTarget;
    setError("");
    const {confirm,...fields}=Object.fromEntries(new FormData(e.currentTarget));
    if(confirm!==fields.password)return reportFieldError(form,"confirm",tr("Mật khẩu không khớp.","Passwords do not match.","パスワードが一致しません。"));
    if(change&&fields.current===fields.password)return reportFieldError(form,"password",tr("Hãy chọn mật khẩu khác.","Choose a different password.","別のパスワードを指定してください。"));
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,action})});
      if(res.ok)setCode((await res.json()).code);
      else if(res.status===429)setError(tr("Thử lại sau 10 phút.","Retry in 10 minutes.","10分後に再試行してください。"));
      else if(register&&res.status===409)reportFieldError(form,"phone",tr("Số điện thoại này không khả dụng.","Phone number unavailable.","この番号は使用できません。"));
      else setError(tr("Kiểm tra lại thông tin và thử lại.","Check your details and retry.","入力内容をご確認ください。"));
    }catch{setError(tr("Không kết nối được máy chủ.","Cannot reach server.","接続できません。"))}
    finally{setBusy(false)}
  }}>
    {register&&<Field>{tr("Họ tên","Full name","氏名")}<Input name="name" autoComplete="name" required maxLength={100}/></Field>}
    {change?<Field>{tr("Mật khẩu hiện tại","Current password","現在のパスワード")}<Input name="current" type="password" autoComplete="current-password" required/></Field>:
      <Field>{tr("Số điện thoại","Phone","電話番号")}<Input name="phone" type="tel" autoComplete="username" pattern="[+]?[0-9]{8,15}" required/></Field>}
    {action==="reset"&&<Field>{tr("Mã khôi phục","Recovery code","復旧コード")}<Input name="code" autoComplete="off" required pattern="[a-fA-F0-9]{32}"/></Field>}
    <Field>{tr("Mật khẩu mới (ít nhất 12 ký tự)","New password (12+ characters)","新しいパスワード（12文字以上）")}<Input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required/></Field>
    <Field>{tr("Xác nhận mật khẩu","Confirm password","パスワード確認")}<Input name="confirm" type="password" autoComplete="new-password" required/></Field>
    {error&&<p role="alert">{error}</p>}
    <Button disabled={busy} type="submit">{busy?"…":title}</Button>
  </form>;
}
