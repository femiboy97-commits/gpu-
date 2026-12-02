import { createFileRoute, redirect } from '@tanstack/react-router';
import { meta } from '@/lib/mykiwi';
export const Route=createFileRoute('/')({head:()=>meta('MyKiwi Browser — Femi Boy’s browser','Discover MyKiwi Browser and your private cloud editor.'),beforeLoad:()=>{throw redirect({to:'/my-browser'});}});
