import { z } from 'zod';
export const repoUrl = 'https://github.com/femiboy97-commits/gpu-';
export const editSchema = z.object({ page_url: z.url().max(2048).refine(v => /^https?:\/\//.test(v), 'Use an HTTP or HTTPS website'), selector: z.string().trim().min(1).max(1000), replacement: z.string().max(10000), enabled: z.boolean().default(true) });
export function pageKey(url: string) { const u = new URL(url); u.hash = ''; return u.href; }
export const extensions = [
 {name:'MyKiwi Cloud Editor',tag:'Made for you',symbol:'✦',tone:'lime',description:'Save words and numbers as private, cloud-synced website overlays.',url:'/install'},
 {name:'uBlock Origin',tag:'Ad blocking',symbol:'盾',tone:'red',description:'Block ads, trackers, and unwanted requests in a compatible browser.',url:'https://ublockorigin.com/'},
 {name:'Dark Reader',tag:'Night mode',symbol:'◒',tone:'amber',description:'A comfortable dark theme for your favorite websites.',url:'https://darkreader.org/'},
 {name:'Bitwarden',tag:'Passwords',symbol:'▣',tone:'blue',description:'Keep passwords securely organized across your devices.',url:'https://bitwarden.com/download/'},
 {name:'Tampermonkey',tag:'Customization',symbol:'••',tone:'neutral',description:'Run your own userscripts on supported websites.',url:'https://www.tampermonkey.net/'},
 {name:'SponsorBlock',tag:'Video',symbol:'▷',tone:'green',description:'Skip community-reported sponsored segments on YouTube.',url:'https://sponsor.ajay.app/'}
];
export function meta(title: string, description: string) { return { meta:[{title},{name:'description',content:description},{property:'og:title',content:title},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}] }; }
export async function downloadExtension() { const r=await fetch('/mykiwi-extension.zip'); if(!r.ok) throw new Error('Extension download unavailable'); const u=URL.createObjectURL(await r.blob()); const a=document.createElement('a'); a.href=u;a.download='mykiwi-extension.zip';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000); }
