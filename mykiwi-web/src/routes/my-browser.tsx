import { createFileRoute } from '@tanstack/react-router';
import { Overview } from '@/components/mykiwi/overview';
import { meta } from '@/lib/mykiwi';
export const Route=createFileRoute('/my-browser')({head:()=>meta('MyKiwi Browser — Your web. Your rules.','Femi Boy’s independent browser project, extension collection, and private cloud-synced website editor.'),component:Overview});
