import { Children, cloneElement, isValidElement, useId, type ReactNode } from "react";
import { FormItem } from "@/components/ui/form";

export function Field({children,className}:{children:ReactNode;className?:string}){
  const id=useId();
  const parts=Children.toArray(children);
  const input=parts.pop();
  return <FormItem className={className}>
    <div><label htmlFor={id}>{parts}</label></div>
    {isValidElement<{id?:string}>(input)?cloneElement(input,{id}):input}
  </FormItem>;
}
