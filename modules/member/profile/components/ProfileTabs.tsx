"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PersonalInfo } from "./PersonalInfo";
// import { Membership } from "./Membership"; // future

export function ProfileTabs() {
  return (
    <Tabs defaultValue="info">
      {/* Tab header */}
      <TabsList>
        <TabsTrigger value="info">Info</TabsTrigger>
        <TabsTrigger value="Feeds">Feeds</TabsTrigger>
        <TabsTrigger value="Photos">Photos</TabsTrigger>

        {/* <TabsTrigger value="membership">Membership</TabsTrigger> */}
      </TabsList>

      {/* Tab content */}
      <TabsContent value="info">
        <PersonalInfo />
      </TabsContent>



      <TabsContent value="Feeds"></TabsContent>

      {/* Future */}
      {/* 
      <TabsContent value="membership" >
  >
        <Membership />
      </TabsContent> 
      */}
    </Tabs>
  );
}
