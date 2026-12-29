"use client";
import { reportFieldError } from "@/components/ui/use-field-validation";
import {useState} from "react";
import {Eye, EyeOff, LoaderCircle, CircleCheck, Copy, Check} from "lucide-react";
import Link from "next/link";
import {messages} from "@/app/[locale]/(auth)/login/messages";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {CardDescription} from "@/components/ui/card";
import {Field} from "@/modules/member/workout/fields";
import type {Locale} from "@/i18n/types";

const inputStyle = "mt-1.5 h-11 border-foreground/20 bg-background/40 px-3 focus-visible:ring-primary/40";

function PasswordField({locale, label, name, hint}: {
  locale: Locale; label: string; name: "password" | "confirm"; hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const t = messages[locale];
  return <div data-slot="form-item">
    <label htmlFor={name} className="font-medium">{label}</label>
    <div className="relative grid">
      <Input id={name} name={name} required minLength={6} maxLength={256} autoComplete="new-password"
        type={visible ? "text" : "password"} className={inputStyle + " pr-12"}
        aria-describedby={hint ? "password-hint" : undefined} />
      <Button type="button" variant="custom" className="absolute right-0 top-1.5 grid size-11 place-items-center text-muted-foreground hover:text-foreground"
        aria-label={visible ? t.hide : t.show} aria-controls={name} onClick={()=>setVisible(!visible)}>
        {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
      </Button>
    </div>
    {hint && <p id="password-hint" className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
  </div>;
}

export function AccountForm({locale,action}:{locale:Locale;action:"register"|"change"|"reset"}){
  const tr=(vi:string,en:string,ja:string)=>locale==="vi"?vi:locale==="ja"?ja:en;
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [code,setCode]=useState("");
  const [copied,setCopied]=useState(false);
  const t=messages[locale];
  const change=action==="change",register=action==="register";
  const title=change?tr("Đổi mật khẩu","Change password","パスワード変更"):tr("Đặt lại mật khẩu","Reset password","パスワード再設定");
  if(code && register)return <div className="grid gap-4 text-sm">
    <p role="status" className="flex items-center gap-2 font-semibold"><CircleCheck className="size-5 text-primary-text"/>{tr("Đã tạo tài khoản","Account created","登録完了")}</p>
    <div className="rounded-xl border border-border bg-background/40 p-4">
      <p className="font-medium">{tr("Mã khôi phục","Recovery code","復旧コード")}</p>
      <code className="my-3 block select-all break-all font-mono">{code}</code>
      <Button type="button" variant="outline" className="w-full" onClick={async()=>{
        try {await navigator.clipboard.writeText(code);setCopied(true);}
        catch {window.prompt(tr("Sao chép mã","Copy code","コードをコピー"),code);}
      }}>{copied ? <Check/> : <Copy/>}{copied ? tr("Đã sao chép","Copied","コピーしました") : tr("Sao chép mã","Copy code","コードをコピー")}</Button>
    </div>
    <p className="text-muted-foreground">{tr("Mã chỉ hiện một lần. Hãy lưu ở nơi an toàn để đặt lại mật khẩu sau này.","Save this one-time code somewhere safe. You’ll need it to reset your password.","このコードは一度だけ表示されます。パスワード再設定のために安全に保管してください。")}</p>
    <Link className="text-center font-semibold text-primary-text hover:underline" href={`/${locale}/login`}>{t.back}</Link>
  </div>;
  if(code)return <div className="space-y-4">
    <p role="status">{tr("Đã cập nhật mật khẩu.","Password updated.","パスワードを更新しました。")}</p>
    <Field>{tr("Mã khôi phục mới","New recovery code","新しい復旧コード")}<Input readOnly value={code} onFocus={e=>e.target.select()}/></Field>
    <CardDescription>{tr("Lưu mã này ở nơi an toàn trước khi rời trang. Mã chỉ hiển thị một lần và thay thế mã cũ.","Save this code securely before leaving. It appears once and replaces the old code.","このコードは一度だけ表示され、以前のコードは無効になります。安全に保管してください。")}</CardDescription>
    {change&&<Button onClick={()=>setCode("")}>{tr("Đã lưu mã","Code saved","保存しました")}</Button>}
  </div>;
  return <form className={change?"space-y-4":"grid gap-4 text-sm"} method="post" onSubmit={async e=>{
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
    {!change ? <>
      {register && <label className="font-medium">{tr("Họ và tên","Full name","氏名")}
        <Input className={inputStyle} name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*"/>
      </label>}
      <label className="font-medium">{tr("Số điện thoại","Phone number","電話番号")}
        <Input className={inputStyle} name="phone" type="tel" autoComplete="tel" pattern="[+]?[0-9]{8,15}" required/>
      </label>
      {!register && <div>
        <label className="font-medium">{tr("Mã khôi phục","Recovery code","復旧コード")}
          <Input className={inputStyle} name="code" autoComplete="off" required pattern="[a-fA-F0-9]{32}" aria-describedby="code-help"/>
        </label>
        <p id="code-help" className="mt-1.5 text-pretty text-xs text-muted-foreground">{tr("Mất mã? Hãy liên hệ lễ tân phòng tập.","Lost your code? Contact the gym’s front desk.","コードを紛失した場合は受付にご相談ください。")}</p>
      </div>}
      <PasswordField name="password" locale={locale} label={register ? t.password : tr("Mật khẩu mới","New password","新しいパスワード")} hint={tr("Ít nhất 6 ký tự","At least 6 characters","6文字以上")}/>
      <PasswordField name="confirm" locale={locale} label={tr("Xác nhận mật khẩu","Confirm password","パスワード確認")}/>
    </> : <>
    <Field>{tr("Mật khẩu hiện tại","Current password","現在のパスワード")}<Input name="current" type="password" autoComplete="current-password" required/></Field>
    <Field>{tr("Mật khẩu mới (ít nhất 6 ký tự)","New password (6+ characters)","新しいパスワード（6文字以上）")}<Input name="password" type="password" autoComplete="new-password" minLength={6} maxLength={256} required/></Field>
    <Field>{tr("Xác nhận mật khẩu","Confirm password","パスワード確認")}<Input name="confirm" type="password" autoComplete="new-password" required/></Field>
    </>}
    {error&&<p role="alert" className="text-destructive">{error}</p>}
    {register ? <>
      <Button disabled={busy} type="submit" variant="gradient" className="h-11 w-full">
        {busy && <LoaderCircle className="animate-spin"/>}{t.register}
      </Button>
      <p className="text-center">{tr("Đã có tài khoản?","Already have an account?","アカウントをお持ちですか？")}{" "}
        <Link href={`/${locale}/login`} className="font-semibold text-primary-text hover:underline">{t.login}</Link>
      </p>
      <Link href={`/${locale}/home#branches`} className="justify-self-center text-xs text-muted-foreground hover:underline">{t.branches}</Link>
    </> : <Button disabled={busy} type="submit" variant={change ? "default" : "gradient"} className={change ? undefined : "h-11 w-full"}>
      {busy && <LoaderCircle className="animate-spin"/>}{title}
    </Button>}
  </form>;
}
