import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Shell } from '@/components/mykiwi/shell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { meta } from '@/lib/mykiwi';
export const Route=createFileRoute('/reset-password')({head:()=>meta('Reset password — MyKiwi Browser','Securely choose a new password for your MyKiwi cloud account.'),component:Reset});
function Reset(){const [recovery,setRecovery]=useState(false),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);useEffect(()=>{const hash=new URLSearchParams(window.location.hash.slice(1));setRecovery(hash.get('type')==='recovery');const {data}=supabase.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setRecovery(true);});return()=>data.subscription.unsubscribe();},[]);return <Shell><main className="content-page"><div className="auth-panel"><h2>Choose a new password</h2>{!recovery?<p>Open the password-reset link from your email to continue.</p>:<form onSubmit={async e=>{e.preventDefault();if(password.length<8)return;setBusy(true);const {error}=await supabase.auth.updateUser({password});setMessage(error?error.message:'Password updated. You can now sign in with your new password.');setBusy(false);}}><label>New password<Input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label><Button disabled={busy} type="submit">{busy?'Updating…':'Update password'}</Button></form>}{message&&<p role="status">{message}</p>}</div></main></Shell>}
