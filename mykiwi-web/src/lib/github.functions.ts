import { createServerFn } from '@tanstack/react-start';
export const githubStatus = createServerFn({method:'GET'}).handler(async () => {
 const base='https://api.github.com/repos/femiboy97-commits/gpu-';
 async function get(path:string) { const r=await fetch(base+path,{headers:{Accept:'application/vnd.github+json','User-Agent':'MyKiwi-Website'},signal:AbortSignal.timeout(10000)}); if(r.status===404)return null;if(!r.ok)throw new Error('GitHub status temporarily unavailable');return r.json(); }
 const [repo,runs,release]=await Promise.all([get(''),get('/actions/workflows/build_apk.yml/runs?per_page=5'),get('/releases/latest')]);
 return {repo,runs:runs?.workflow_runs??[],release,checkedAt:new Date().toISOString()};
});
