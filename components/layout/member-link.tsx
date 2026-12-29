"use client";
import Link from "next/link";
import {useContext, type ComponentProps} from "react";
import {DemoMember} from "@/stores/demo-member";
import {previewScreen} from "@/lib/member-preview";

export default function MemberLink({href, ...props}: ComponentProps<typeof Link>) {
  const demo = useContext(DemoMember);
  if (demo?.id === "showcase" && typeof href === "string" && href.startsWith("/")) {
    const url = new URL(href,"https://local.invalid");
    if (previewScreen(url.pathname)) {
      url.searchParams.set("demo","1");
      href = url.pathname + url.search + url.hash;
    }
  }
  return <Link {...props} href={href}/>;
}
