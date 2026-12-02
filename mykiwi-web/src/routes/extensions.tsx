import { createFileRoute, Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { ArrowUpRight, Search, Download } from 'lucide-react';
import { useState } from 'react';
import { Shell } from '@/components/mykiwi/shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { extensions, meta, downloadExtension } from '@/lib/mykiwi';
import { toast } from 'sonner';
export const Route=createFileRoute('/extensions')({head:()=>meta('Extensions — MyKiwi Browser','Discover each extension’s purpose and download the MyKiwi Cloud Editor for your compatible browser.'),component:Extensions});
function Extensions(){const [search,setSearch]=useState('');return <Shell><main className="content-page"><span className="eyebrow">YOUR BROWSER’S SUPERPOWERS</span><h1>Small tools.<br/><em>Endless possibilities.</em></h1><p className="page-intro">Install extensions in Chrome or a compatible Chromium browser. Third-party extensions are recommendations, not bundled or verified native fork integrations.</p><div className="search-field"><Search size={18}/><Input aria-label="Search extensions" placeholder="Find your next favorite extension" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="extensions-grid catalog">{extensions.filter(e=>(e.name+e.description+e.tag).toLowerCase().includes(search.toLowerCase())).map((e,i)=><motion.article className="extension-card" key={e.name} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*.06}}><span className={`extension-symbol tone-${e.tone}`}>{e.symbol}</span><h3>{e.name}</h3><p>{e.description}</p><span className="extension-category">{e.tag}</span><div className="mt-5">{e.url==='/install'?<Button onClick={()=>downloadExtension().catch(e=>toast.error(e.message))}><Download/>Download extension</Button>:<Button asChild variant="outline"><a href={e.url} target="_blank" rel="noreferrer">Visit extension<ArrowUpRight/></a></Button>}</div></motion.article>)}</div><Button asChild variant="link"><Link to="/install">Installation guide<ArrowUpRight/></Link></Button></main></Shell>}
