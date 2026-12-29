import { previewScreen } from "./lib/member-preview";
import { demoRole } from "./modules/portfolio/identity";
import { localGym } from "./lib/local-gym";
import { NextRequest, NextResponse } from "next/server";
import { sessionUser } from "./lib/member-session";

import { defaultLocale, locales } from "./i18n/types";

function getLocale(pathname: string) {
  const locale = pathname.split("/")[1];

  if (locales.includes(locale as (typeof locales)[number])) {
    return locale;
  }

  return null;
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Files in public are served from the site root, without a locale prefix.
  // Older asset URLs may already contain a locale, so rewrite those to root.
  if (/\.[^/]+$/.test(pathname)) {
    const assetLocale = getLocale(pathname);
    if (assetLocale) {
      const url = req.nextUrl.clone();
      url.pathname = pathname.slice(assetLocale.length + 1);
      return NextResponse.rewrite(url);
    }

    return NextResponse.next();
  }

  if (/^\/jp(?:\/|$)/.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/jp/, "/ja");
    return NextResponse.redirect(url);
  }

  const entry = /^\/(en|vi|ja)\/demo\/?$/.test(pathname);
  if (entry && !req.nextUrl.searchParams.has("view")) {
    const role = demoRole(req.nextUrl.searchParams.get("role") ?? undefined);
    if (!role) return NextResponse.next();
    const response = NextResponse.redirect(new URL("/" + getLocale(pathname) + "/home", req.url));
    response.cookies.set("falizDemo", role, { path: "/", sameSite: "lax" });
    return response;
  }
  const preview = previewScreen(pathname) && req.nextUrl.searchParams.get("demo") === "1";
  if (getLocale(pathname) && (entry || preview)) {
    const url = req.nextUrl.clone();
    if (entry) {
      const view = url.searchParams.get("view");
      const screen = view === "workout" || view === "classes" ? view : "home";
      url.pathname = "/" + getLocale(pathname) + "/" + screen;
      url.searchParams.delete("view");
    }
    url.searchParams.delete("demo");
    const response = NextResponse.redirect(url);
    if (!sessionUser(req.cookies.get("accessToken")?.value)) {
      response.cookies.set("falizDemo", "member", { path: "/", sameSite: "lax" });
    }
    return response;
  }
  if (
    localGym() &&
    /^\/(en|vi|ja)\/(member|login|register)\/?$/.test(pathname)
  ) {
    const [, lang, page] = pathname.split("/");
    if (page === "member") return NextResponse.next();
    return NextResponse.redirect(
      new URL("/" + lang + "/member?mode=" + page, req.url),
    );
  }
  const cookie = req.cookies.get("accessToken")?.value;
  const token = sessionUser(cookie);
  if (cookie && !token) req.cookies.delete("accessToken");

  const locale = getLocale(pathname);

  if (!locale) {
    const preferredLocale = req.cookies.get("NEXT_LOCALE")?.value;

    const targetLocale = locales.includes(
      preferredLocale as (typeof locales)[number],
    )
      ? preferredLocale
      : pathname === "/" && !token
        ? "vi"
        : defaultLocale;

    const url = req.nextUrl.clone();

    url.pathname =
      pathname === "/"
        ? `/${targetLocale}/home`
        : `/${targetLocale}${pathname}`;

    return NextResponse.redirect(url);
  }

  const pathnameWithoutLocale =
    pathname.slice(locale.length + 1).replace(/\/$/, "") || "/";
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(
    pathnameWithoutLocale,
  );

  if (pathnameWithoutLocale === "/") {
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}/home`;
    return NextResponse.redirect(url);
  }

  const demo =
    demoRole(req.cookies.get("falizDemo")?.value) &&
    /^\/(home|workout|classes|membership|profile|feeds|explore|settings|about)\/?$/.test(
      pathnameWithoutLocale,
    );
  if (!token && !demo && !isAuthPage && pathnameWithoutLocale !== "/home") {
    return NextResponse.redirect(new URL(`/${locale}/login`, req.url));
  }

  if (token && isAuthPage) {
    return NextResponse.redirect(new URL(`/${locale}/home`, req.url));
  }

  return NextResponse.next({ request: { headers: req.headers } });
}

export const config = {
  matcher: [
    "/((?!_next|api|favicon.ico|robots.txt|sitemap.xml|log-in-background.jpg).*)",
  ],
};
