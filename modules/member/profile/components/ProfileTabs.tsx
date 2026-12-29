"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { EmptyArt } from "@/components/common/empty-art";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "../../classes/hooks/use-classes";
import { FeedList } from "../../feeds/components/FeedList";
import { PersonalInfo } from "./PersonalInfo";
import { useProfileStore } from "../hooks/useProfile";

function Photos() {
  const {tr,locale}=useClasses();
  const id=useProfileStore(s=>s.profile?.id);
  const endpoint=id?.startsWith("showcase-")?"/api/portfolio/feeds":"/api/feeds";
  const photos=useQuery({
    queryKey:["feeds",id,"photos"],
    queryFn:async ({signal}):Promise<number[]>=>{
      const res=await fetch(endpoint+"?myPhotos=1",{signal,cache:"no-store"});
      if(!res.ok)throw Error();
      return res.json();
    },
  });
  if(photos.isPending)return <Skeleton className="h-48"/>;
  if(photos.isError)return <Button variant="outline" onClick={()=>photos.refetch()}>{tr("Tải lại ảnh","Retry loading photos","再読み込み")}</Button>;
  if(!photos.data.length)return <EmptyArt text={tr("Bạn chưa đăng ảnh nào.","You haven’t posted photos yet.","写真はまだありません。")}/>;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {photos.data.map(post=><Link key={post} href={`/${locale}/feeds?post=${post}`}
      className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
      <Image unoptimized fill src={`${endpoint}?photo=${post}`} className="object-cover transition hover:scale-105"
        alt={tr("Xem bài viết","View post","投稿を見る")+" #"+post}/>
    </Link>)}
  </div>;
}

export function ProfileTabs() {
  const {tr}=useClasses();
  return <Tabs defaultValue="info" className="gap-4">
    <TabsList>
      <TabsTrigger value="info">{tr("Thông tin","Info","情報")}</TabsTrigger>
      <TabsTrigger value="feeds">{tr("Bài viết","Posts","投稿")}</TabsTrigger>
      <TabsTrigger value="photos">{tr("Ảnh","Photos","写真")}</TabsTrigger>
    </TabsList>
    <TabsContent value="info"><PersonalInfo /></TabsContent>
    <TabsContent value="feeds"><FeedList mine /></TabsContent>
    <TabsContent value="photos"><Photos /></TabsContent>
  </Tabs>;
}
