/* Учёт визитов поисковых и ИИ-роботов для статистики x.anuken.kz.
   Обычных посетителей не трогает: страница отдаётся сразу, отметка уходит в фоне только для роботов. */
const BOTS = /Googlebot|Google-InspectionTool|GoogleOther|Google-Extended|GoogleAgent|bingbot|YandexBot|YandexMobileBot|DuckDuckBot|Applebot|ChatGPT-User|OAI-SearchBot|GPTBot|Claude-User|Claude-SearchBot|ClaudeBot|anthropic-ai|Perplexity-User|PerplexityBot|MistralAI-User|DeepSeek|meta-externalagent|meta-externalfetcher|Amazonbot|Bytespider|CCBot|YouBot/i;

export const config = {
  matcher: ['/((?!assets/|images/|audio/|.*\\.(?:css|js|mjs|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|mp3|mp4|webm|pdf|zip)$).*)'],
};

export default function middleware(request, context) {
  /* один адрес сайта: anuken.kz без www навсегда ведёт на www.anuken.kz */
  const here = new URL(request.url);
  if (here.hostname === 'anuken.kz') {
    here.hostname = 'www.anuken.kz';
    here.protocol = 'https:';
    here.port = '';
    return Response.redirect(here.toString(), 308);
  }
  const ua = request.headers.get('user-agent') || '';
  if (BOTS.test(ua) && context && context.waitUntil) {
    const u = new URL(request.url);
    context.waitUntil(
      fetch('https://x.anuken.kz/api/b', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ua: ua.slice(0, 300), p: u.pathname, h: u.hostname }),
      }).catch(() => {})
    );
  }
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}
