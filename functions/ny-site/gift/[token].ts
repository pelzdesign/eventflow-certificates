interface PagesContext {
  request: Request;
  params: { token: string };
}

/** Pretty activation URL used by QR codes and admin links. */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL("/ny-site/gift.html", context.request.url);
  url.searchParams.set("token", context.params.token);
  return Response.redirect(url.toString(), 302);
}
