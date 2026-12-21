"use client";

import { Button } from "@/components/ui/button";
import {AccountForm} from "@/components/account-form";
import {useAuthStore} from "@/stores/auth-store";
import { locales } from "@/i18n/types";
import {usePreferences} from "@/modules/member/profile/hooks/use-preferences";

const languages = { vi: "Tiếng Việt", en: "English", ja: "日本語" };
const labels = {
  vi: { title: "Cài đặt", language: "Ngôn ngữ", theme: "Giao diện", light: "Sáng", dark: "Tối" },
  en: { title: "Settings", language: "Language", theme: "Appearance", light: "Light", dark: "Dark" },
  ja: { title: "設定", language: "言語", theme: "外観", light: "ライト", dark: "ダーク" },
};

export default function SettingsPage() {
  const {currentLocale,changeLocale,mode,setMode}=usePreferences();
  const t = labels[currentLocale];
  const personal=useAuthStore(s=>s.user?.id.startsWith("member-"));

  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-2xl bg-card/80 p-6">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm text-muted-foreground">{t.language}</legend>
        {locales.map(locale => (
          <Button key={locale} aria-pressed={currentLocale === locale}
            variant={currentLocale === locale ? "default" : "outline"} onClick={() => changeLocale(locale)}>
            {languages[locale]}
          </Button>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm text-muted-foreground">{t.theme}</legend>
        {(["light", "dark"] as const).map(value => (
          <Button key={value} aria-pressed={mode === value}
            variant={mode === value ? "default" : "outline"} onClick={() => setMode(value)}>
            {t[value]}
          </Button>
        ))}
      </fieldset>
      {personal&&<AccountForm action="change" locale={currentLocale}/>}
    </section>
  );
}
