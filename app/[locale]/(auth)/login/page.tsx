import Image from "next/image";
import Background from "@/public/log-in-background.jpg";
import type { Metadata } from "next";
import Link from "next/link";
import { landingPath } from "@/modules/landing/config";
import { LoginForm } from "./components/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập | FALIZ Gym",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen overflow-hidden">
      <Image
        src={Background}
        alt="background"
        fill
        className="object-cover scale-105"
      />

      <div className="relative flex w-full items-center justify-end px-8 ">
        <div
          className="relative w-full max-w-lg p-10 rounded-[15px]
          border border-border bg-popover/95 text-popover-foreground
          backdrop-blur-[13px] shadow-xl
        "
        >
          <div className="absolute inset-0 rounded-2xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex flex-col w-full justify-center">
              <h1 className="text-3xl font-semibold mb-1">Welcome back</h1>

              <p className="text-base text-muted-foreground mb-15">
                Please enter your details to log in to your account.
              </p>
            </div>

            <LoginForm />

            <p className="text-sm text-center mt-6 text-muted-foreground">
              {`Don't have an account?`}
              <Link href={`${landingPath}#dang-ky`} className="ml-2 font-medium text-primary-text hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
