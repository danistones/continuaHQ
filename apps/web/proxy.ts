import { convexAuthNextjsProxy, nextjsProxyRedirect } from "@/lib/convexAuth";

const PUBLIC_PATHS = ["/sign-in", "/sign-up", "/invite", "/staff-sign-in"];

function isPublicProgramPath(path: string): boolean {
  return path === "/programs" || path.startsWith("/programs/");
}

export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.includes(path) || path === "/" || isPublicProgramPath(path);
  const authed = await isAuthenticated();
  if (!isPublic && !authed) {
    return nextjsProxyRedirect(request, "/sign-in");
  }
  if ((path === "/sign-in" || path === "/sign-up" || path === "/staff-sign-in") && authed) {
    return nextjsProxyRedirect(request, "/account");
  }
});

export const config = {
  matcher: ["/((?!auth(?:/|$)|_next/static|_next/image|favicon.ico).*)"],
};
