# Time_loop_chor

30 second ka chori wala puzzle game. Har loop ke baad aap ka ghost wahi harkatein dohrata hai.

## Chalana
```
npm install
npm run dev
```
APK (Windows): `.\build-apk.ps1 -SiteUrl https://aap-ki-site.vercel.app`

## Vercel
1. Vercel par "Add New > Project" se ye repo import karein. Build settings `vercel.json` se khud aa jati hain.
2. Project ke **Storage** tab mein **Upstash for Redis** bana kar project se connect karein. `KV_REST_API_URL` aur `KV_REST_API_TOKEN` khud lag jate hain.
3. **Settings > Environment Variables** mein `ADMIN_KEY` banayein: lamba password jo sirf aap ko pata ho.
4. **Deployments** se **Redeploy** karein, warna naye variables nahi lagte.

## Database check karna
- `https://aap-ki-site.vercel.app/admin.html` : suggestions aur ilaqe (ADMIN_KEY se khulta hai)
- `https://aap-ki-site.vercel.app/api/records?level=0` : Level 1 ka top 10. `{"top":[]}` = database chal raha hai magar khali hai. `server not ready` = database juda nahi ya redeploy nahi hua.
- Upstash ke **Data Browser** mein: `rec:v1:0` se `rec:v1:9` (records), `names` (naam), `ideas` (suggestions), `opens` (ilaqe), `lim:...` (rozana ki had).

## Tests
`npx vite build` ke baad: `node test/levels.test.js`, `node test/server.test.js`, `node test/region.test.js`, `node test/tutorial.mjs`, `node test/browser.mjs shots`, `node test/online.mjs shots`
