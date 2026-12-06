
import { useState, useEffect, useMemo } from 'react'
import { Search, Plus, User, LogOut, ExternalLink, Library, Check, X, Flag, Folder } from 'lucide-react'
import libraryBackground from '../background images/761532ffbc33364293c1c6d5a162bbba.jpg'
import { supabase, supabaseConfigured } from './supabase'
import {
 addNovelToCollection,
 createCollection,
 createReport,
 loadLibrary,
 moderateNovel,
 removeReport,
 setReadingStatus,
 submitNovel,
} from './supabaseData'
const GENRES=['Fantasy','Romance','Sci-Fi','Mystery','Horror','Drama','Action','Slice of Life'];
const PLATFORMS=['Wattpad','Royal Road','Webnovel','Scribble Hub','AO3','Other'];
const STATUS=['Ongoing','Completed','Hiatus'];
const LISTS=['Want to Read','Currently Reading','Completed','On Hold','Dropped'];
const normUrl=u=>u.toLowerCase().replace(/^https?:\/\/(www\.)?/,'').split(/[?#]/)[0].replace(/\/$/,'');
const normT=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const icons={Search,Plus,User,LogOut,ExternalLink,Library,Check,X,Flag,Folder};
const I=({n,c='w-4 h-4'})=>{const C=icons[n];return C?<C className={c}/>:null};

function Card({n,db,me,runAction}){
 const my=me&&db.lists[me.id]?.[n.id]||'';
 const cols=me?(db.cols[me.id]||[]):[];
 const author=db.users.find(u=>u.id===n.by);
 const setList=v=>runAction(()=>setReadingStatus(me.id,n.id,v));
 const addCol=cid=>cid&&runAction(()=>addNovelToCollection(cid,n.id));
 const report=t=>t&&runAction(()=>createReport(n.id,me.id,t));
 return <div className="card p-4 flex gap-4 fade">
  <div className="w-20 h-28 shrink-0 rounded-lg overflow-hidden flex items-center justify-center serif text-2xl" style={{background:'linear-gradient(160deg,#2b2540,#121216)',color:'var(--vi)'}}>
   {n.cover?<img src={n.cover} alt="" className="w-full h-full object-cover" onError={e=>e.target.style.display='none'}/>:n.title[0]}</div>
  <div className="min-w-0 flex-1">
   <h3 className="serif text-lg leading-tight truncate">{n.title}</h3>
   <p className="text-sm" style={{color:'var(--mu)'}}>{n.author} · {n.platform}</p>
   <p className="text-xs mt-1" style={{color:'var(--mu)'}}>{n.genre} · {n.status}{author&&<> · by {author.name}</>}</p>
   {me?.id===n.by&&n.state!=='approved'&&<p className="text-xs mt-1" role="status" style={{color:n.state==='rejected'?'#fca5a5':'var(--mu)'}}>{n.state==='rejected'?'Rejected':'Pending review'}</p>}
   <div className="flex flex-wrap gap-2 mt-3 items-center">
    <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="btn !py-1 text-sm"><I n="ExternalLink"/>Read on {n.platform}</a>
    {me&&<>
     <select className="in !w-auto !py-1 text-sm" value={my} onChange={e=>setList(e.target.value)}><option value="">+ Reading list</option>{LISTS.map(l=><option key={l}>{l}</option>)}</select>
     {cols.length>0&&<select className="in !w-auto !py-1 text-sm" value="" onChange={e=>addCol(e.target.value)}><option value="">+ Collection</option>{cols.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>}
     <select className="in !w-auto !py-1 text-sm" value="" onChange={e=>report(e.target.value)}><option value="">Report…</option><option>Broken link</option><option>Inappropriate</option></select></>}
   </div></div></div>;
}

function Auth({go}){
 const [reg,setReg]=useState(false);
 const [name,setName]=useState('');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [errors,setErrors]=useState({});
 const [notice,setNotice]=useState('');
 const [submitting,setSubmitting]=useState(false);
 const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
 const setField=(setter,key)=>(e)=>{setter(e.target.value);if(errors[key])setErrors(current=>({...current,[key]:''}))};
 const submit=async e=>{
  e.preventDefault();
  setErrors({});
  setNotice('');
  const normalizedEmail=email.trim().toLowerCase();
  const nextErrors={};
  if(normalizedEmail.length>254||!emailPattern.test(normalizedEmail))nextErrors.email='Enter a valid email address.';
  if(!password)nextErrors.password='Enter your password.';
  if(reg){
   if(!/^[A-Za-z][A-Za-z0-9_]{2,23}$/.test(name.trim()))nextErrors.name='Use 3–24 characters: start with a letter, then letters, numbers or underscores.';
   if(password.length<8||!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password))nextErrors.password='Use at least 8 characters, including an uppercase letter, a lowercase letter and a number.';
   if(confirmPassword!==password)nextErrors.confirmPassword='Passwords do not match.';
  }
  if(Object.keys(nextErrors).length){setErrors(nextErrors);return}
  setSubmitting(true);
  try{
   if(reg){
    const {data:profiles,error:profileError}=await supabase.from('profiles').select('display_name');
    if(profileError)throw profileError;
    if(profiles.some(profile=>profile.display_name.toLowerCase()===name.trim().toLowerCase())){setErrors({name:'This display name is already taken.'});return}
    const {data,error}=await supabase.auth.signUp({
     email:normalizedEmail,
     password,
     options:{data:{display_name:name.trim()},emailRedirectTo:window.location.origin},
    });
    if(error)throw error;
    if(data.session)go('home');
    else setNotice('Account created. Check your email to confirm your address before logging in.');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:normalizedEmail,password});
    if(error)throw error;
    go('home');
   }
  }catch(error){
   setErrors({form:error.message||'Authentication failed. Please try again.'});
  }finally{
   setSubmitting(false);
  }
 };
 const fieldClass=key=>'in'+(errors[key]?' border-red-400':'');
 return <div className="max-w-sm mx-auto card p-6 fade">
  <h2 className="serif text-2xl mb-4">{reg?'Create account':'Welcome back'}</h2>
  <form className="space-y-3" noValidate onSubmit={submit}>
   {reg&&<div><label className="block text-sm mb-1" htmlFor="auth-name">Display name</label>
    <input id="auth-name" className={fieldClass('name')} autoComplete="nickname" maxLength={24} value={name} onChange={setField(setName,'name')} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name?'auth-name-error':undefined}/>
    {errors.name&&<p id="auth-name-error" className="text-sm text-red-300 mt-1">{errors.name}</p>}</div>}
   <div><label className="block text-sm mb-1" htmlFor="auth-email">Email</label>
    <input id="auth-email" className={fieldClass('email')} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" maxLength={254} placeholder="you@example.com" value={email} onChange={setField(setEmail,'email')} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email?'auth-email-error':undefined}/>
    {errors.email&&<p id="auth-email-error" className="text-sm text-red-300 mt-1">{errors.email}</p>}</div>
   <div><label className="block text-sm mb-1" htmlFor="auth-password">Password</label>
    <input id="auth-password" className={fieldClass('password')} type="password" autoComplete={reg?'new-password':'current-password'} value={password} onChange={setField(setPassword,'password')} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password?'auth-password-error':undefined}/>
    {errors.password&&<p id="auth-password-error" className="text-sm text-red-300 mt-1">{errors.password}</p>}</div>
   {reg&&<div><label className="block text-sm mb-1" htmlFor="auth-confirm-password">Confirm password</label>
    <input id="auth-confirm-password" className={fieldClass('confirmPassword')} type="password" autoComplete="new-password" value={confirmPassword} onChange={setField(setConfirmPassword,'confirmPassword')} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword?'auth-confirm-password-error':undefined}/>
    {errors.confirmPassword&&<p id="auth-confirm-password-error" className="text-sm text-red-300 mt-1">{errors.confirmPassword}</p>}</div>}
   {errors.form&&<p className="text-sm text-red-300" role="alert">{errors.form}</p>}
   <button className="btn w-full justify-center" type="submit" disabled={submitting}>{submitting?'Please wait…':reg?'Create account':'Log in'}</button>
   <button className="text-sm underline" type="button" style={{color:'var(--mu)'}} onClick={()=>{setReg(!reg);setErrors({});setNotice('')}}>{reg?'Have an account? Log in':'New here? Create an account'}</button>
   {notice&&<p className="text-sm text-emerald-300" role="status">{notice}</p>}
   <p className="text-xs" style={{color:'var(--mu)'}}>Sign-in and email confirmation are managed by Supabase Auth.</p>
  </form>
 </div>;
}

function Submit({db,runAction,me}){
 const [f,setF]=useState({title:'',url:'',author:'',genre:GENRES[0],platform:PLATFORMS[0],status:STATUS[0],cover:''});
 const [msg,setMsg]=useState(null);
 const s=k=>e=>setF({...f,[k]:e.target.value});
 const send=async()=>{
  if(!f.title.trim()||!/^https?:\/\//i.test(f.url)||!f.author.trim())return setMsg({e:1,t:'Title, author and a valid http(s) URL are required.'});
  const dup=db.novels.find(n=>normUrl(n.url)===normUrl(f.url)||(normT(n.title)===normT(f.title)&&normT(n.author)===normT(f.author)));
  if(dup){
   const stateMessage=dup.state==='pending'?' Its submission is awaiting review.':dup.state==='rejected'?' Its submission was rejected.':' It is already in the library.';
   return setMsg({e:1,t:`Duplicate detected: “${dup.title}” by ${dup.author}.${stateMessage}`});
  }
  const saved=await runAction(()=>submitNovel({...f,title:f.title.trim(),url:f.url.trim(),author:f.author.trim()},me.id,me.role==='admin'));
  if(!saved)return;
  setMsg({t:me.role==='admin'?'Published.':'Submitted! An admin will review it soon.'});setF({...f,title:'',url:'',author:'',cover:''})};
 return <div className="max-w-xl card p-6 fade"><h2 className="serif text-2xl mb-1">Submit a novel link</h2>
  <p className="text-sm mb-4" style={{color:'var(--mu)'}}>Link only. Never paste chapters or copyrighted text.</p>
  <div className="grid gap-3 sm:grid-cols-2">
   <input className="in sm:col-span-2" placeholder="Novel title" value={f.title} onChange={s('title')}/>
   <input className="in sm:col-span-2" placeholder="Original URL (https://…)" value={f.url} onChange={s('url')}/>
   <input className="in" placeholder="Author" value={f.author} onChange={s('author')}/>
   <select className="in" value={f.genre} onChange={s('genre')}>{GENRES.map(g=><option key={g}>{g}</option>)}</select>
   <select className="in" value={f.platform} onChange={s('platform')}>{PLATFORMS.map(g=><option key={g}>{g}</option>)}</select>
   <select className="in" value={f.status} onChange={s('status')}>{STATUS.map(g=><option key={g}>{g}</option>)}</select>
   <input className="in sm:col-span-2" placeholder="Cover image URL (optional)" value={f.cover} onChange={s('cover')}/></div>
  {msg&&<p className={'text-sm mt-3 '+(msg.e?'text-red-300':'text-emerald-300')}>{msg.t}</p>}
  <button className="btn mt-4" onClick={send}><I n="Plus"/>Submit</button></div>;
}

function Archive({db,runAction,me}){
 const [tab,setTab]=useState('Want to Read');const [nm,setNm]=useState('');
 const cols=db.cols[me.id]||[];const L=db.lists[me.id]||{};
 const ns=db.novels.filter(n=>n.state==='approved');
 const items=LISTS.includes(tab)?ns.filter(n=>L[n.id]===tab):ns.filter(n=>cols.find(c=>c.id===tab)?.ids.includes(n.id));
 const add=async()=>{if(!nm.trim())return;const created=await runAction(()=>createCollection(me.id,nm.trim()));if(created)setNm('')};
 return <div className="fade"><h2 className="serif text-2xl mb-4">My Archive</h2>
  <div className="flex flex-wrap gap-2 mb-3">{LISTS.map(l=><button key={l} onClick={()=>setTab(l)} className="btn2" style={tab===l?{borderColor:'var(--vi)',color:'var(--vi)'}:{}}>{l} ({ns.filter(n=>L[n.id]===l).length})</button>)}</div>
  <div className="flex flex-wrap gap-2 mb-5 items-center">{cols.map(c=><button key={c.id} onClick={()=>setTab(c.id)} className="btn2" style={tab===c.id?{borderColor:'var(--vi)',color:'var(--vi)'}:{}}><I n="Folder"/>{c.name} ({c.ids.length})</button>)}
   <input className="in !w-40" placeholder="New collection" value={nm} onChange={e=>setNm(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()}/><button className="btn2" onClick={add}><I n="Plus"/></button></div>
  <Grid list={items} db={db} me={me} runAction={runAction} empty="Nothing here yet. Browse and add novels to your lists."/></div>;
}
const Grid=({list,db,me,runAction,empty})=>list.length?<div className="grid gap-4 md:grid-cols-2">{list.map(n=><Card key={n.id} n={n} db={db} me={me} runAction={runAction}/>)}</div>:<p style={{color:'var(--mu)'}}>{empty}</p>;

function Browse({db,me,runAction}){
 const [q,setQ]=useState('');const [g,setG]=useState('');const [p,setP]=useState('');const [st,setSt]=useState('');
 const list=useMemo(()=>db.novels.filter(n=>n.state==='approved'&&(!g||n.genre===g)&&(!p||n.platform===p)&&(!st||n.status===st)&&(!q||(n.title+' '+n.author).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>b.at-a.at),[db,q,g,p,st]);
 const Sel=({v,set,ph,o})=><select className="in !w-auto" value={v} onChange={e=>set(e.target.value)}><option value="">{ph}</option>{o.map(x=><option key={x}>{x}</option>)}</select>;
 return <div className="fade"><h2 className="serif text-2xl mb-4">Browse the shelves</h2>
  <div className="flex flex-wrap gap-2 mb-5"><div className="relative flex-1 min-w-[200px]"><span className="absolute left-3 top-3" style={{color:'var(--mu)'}}><I n="Search"/></span><input className="in !pl-9" placeholder="Title or author…" value={q} onChange={e=>setQ(e.target.value)}/></div>
   <Sel v={g} set={setG} ph="Genre" o={GENRES}/><Sel v={p} set={setP} ph="Platform" o={PLATFORMS}/><Sel v={st} set={setSt} ph="Status" o={STATUS}/></div>
  <Grid list={list} db={db} me={me} runAction={runAction} empty="No novels match."/></div>;
}

function Admin({db,runAction}){
 const pend=db.novels.filter(n=>n.state==='pending');
 const set=(id,s)=>runAction(()=>moderateNovel(id,s));
 return <div className="fade space-y-8"><section><h2 className="serif text-2xl mb-3">Pending submissions ({pend.length})</h2>
  {pend.map(n=><div key={n.id} className="card p-3 mb-2 flex flex-wrap gap-3 items-center justify-between"><div><b>{n.title}</b> <span style={{color:'var(--mu)'}}>— {n.author}, {n.platform}</span><br/><a className="text-sm underline" style={{color:'var(--vi)'}} href={n.url} target="_blank" rel="noopener noreferrer nofollow">{n.url}</a></div>
   <div className="flex gap-2"><button className="btn" onClick={()=>set(n.id,'approved')}><I n="Check"/>Approve</button><button className="btn2" onClick={()=>set(n.id,'rejected')}><I n="X"/>Reject</button></div></div>)}
  {!pend.length&&<p style={{color:'var(--mu)'}}>Queue is empty.</p>}</section>
 <section><h2 className="serif text-2xl mb-3">Reports ({db.reports.length})</h2>
  {db.reports.map(r=>{const n=db.novels.find(x=>x.id===r.nid);return <div key={r.id} className="card p-3 mb-2 flex flex-wrap gap-3 items-center justify-between"><span><I n="Flag" c="w-4 h-4 inline mr-1"/>{r.type}: <b>{n?n.title:'(removed)'}</b></span>
   <div className="flex gap-2">{n&&<button className="btn2" onClick={()=>set(n.id,null)}>Remove novel</button>}<button className="btn2" onClick={()=>runAction(()=>removeReport(r.id))}>Dismiss</button></div></div>})}
  {!db.reports.length&&<p style={{color:'var(--mu)'}}>No reports.</p>}</section></div>;
}

function Profile({db,me,runAction,who}){
 const [tab,setTab]=useState('submitted');
 const u=db.users.find(x=>x.id===who);if(!u)return null;
 const mine=db.novels.filter(n=>n.by===u.id&&(n.state==='approved'||me?.id===u.id));
 const submitted=mine.filter(n=>n.state!=='rejected');
 const rejected=mine.filter(n=>n.state==='rejected');
 const ownProfile=me?.id===u.id;
 const visible=ownProfile&&tab==='rejected'?rejected:submitted;
 return <div className="fade"><div className="flex items-center gap-4 mb-6"><div className="w-14 h-14 rounded-full flex items-center justify-center serif text-2xl" style={{background:'#2b2540',color:'var(--vi)'}}>{u.name[0].toUpperCase()}</div>
  <div><h2 className="serif text-2xl">{u.name}</h2><p className="text-sm" style={{color:'var(--mu)'}}>{mine.length} submissions{u.role==='admin'&&' · Librarian'}</p></div></div>
  {ownProfile&&<nav aria-label="Submission status" className="flex flex-wrap gap-2 mb-5">
   <button className="btn2" aria-pressed={tab==='submitted'} onClick={()=>setTab('submitted')} style={tab==='submitted'?{borderColor:'var(--vi)',color:'var(--vi)'}:{}}>SUBMITTED ({submitted.length})</button>
   <button className="btn2" aria-pressed={tab==='rejected'} onClick={()=>setTab('rejected')} style={tab==='rejected'?{borderColor:'var(--vi)',color:'var(--vi)'}:{}}>REJECTED ({rejected.length})</button>
  </nav>}
  <Grid list={visible} db={db} me={me} runAction={runAction} empty={ownProfile&&tab==='rejected'?'No rejected submissions.':'No submissions yet.'}/></div>;
}

function App(){
 const [db,setDb]=useState({users:[],novels:[],lists:{},cols:{},reports:[]});
 const [session,setSession]=useState(null);
 const [authReady,setAuthReady]=useState(false);
 const [sessionError,setSessionError]=useState('');
 const [loading,setLoading]=useState(false);
 const [dataError,setDataError]=useState('');
 const [actionError,setActionError]=useState('');
 const [reloadKey,setReloadKey]=useState(0);
 const [view,setView]=useState('home');const [who,setWho]=useState(null);
 const me=session?db.users.find(user=>user.id===session.user.id)||{
  id:session.user.id,
  name:session.user.user_metadata?.display_name||session.user.email?.split('@')[0]||'Reader',
  role:'user',
 }:null;
 useEffect(()=>{
  if(!supabaseConfigured)return;
  let active=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{
   setSession(nextSession);
   setSessionError('');
  });
  supabase.auth.getSession().then(({data,error})=>{
   if(!active)return;
   if(error)setSessionError(error.message);
   setSession(data.session);
   setAuthReady(true);
  }).catch(error=>{
   if(!active)return;
   setSessionError(error.message||'Could not restore your sign-in session.');
   setAuthReady(true);
  });
  return ()=>{active=false;subscription.unsubscribe()};
 },[reloadKey]);
 useEffect(()=>{
  if(!supabaseConfigured||!authReady||sessionError)return;
  let active=true;
  setLoading(true);
  setDataError('');
  loadLibrary(session?.user.id).then(nextDb=>{
   if(active)setDb(nextDb);
  }).catch(error=>{
   if(active)setDataError(error.message||'Could not load the library from Supabase.');
  }).finally(()=>{
   if(active)setLoading(false);
  });
  return ()=>{active=false};
 },[authReady,session?.user.id,sessionError,reloadKey]);
 const runAction=async action=>{
  setActionError('');
  try{
   await action();
   setDb(await loadLibrary(session?.user.id));
   return true;
  }catch(error){
   setActionError(error.message||'The request failed. Please try again.');
   return false;
  }
 };
 const go=v=>{setView(v);window.scrollTo(0,0)};
 const logout=async()=>{
  const {error}=await supabase.auth.signOut();
  if(error)setActionError(error.message);
  else go('home');
 };
 const latest=db.novels.filter(n=>n.state==='approved').sort((a,b)=>b.at-a.at).slice(0,4);
 const NB=({v,children})=><button onClick={()=>go(v)} className="px-2 py-1 text-sm" style={{color:view===v?'var(--vi)':'var(--tx)'}}>{children}</button>;
 const showBackground=view==='home'||view==='auth';
 return <div className={showBackground?'image-backdrop':''} style={showBackground?{backgroundImage:`linear-gradient(90deg, rgba(12,12,14,.84), rgba(12,12,14,.57)), url("${libraryBackground}")`}:undefined}>
  <header className="sticky top-0 z-10 border-b" style={{background:'rgba(12,12,14,.9)',backdropFilter:'blur(8px)',borderColor:'var(--line)'}}>
   <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
    <button onClick={()=>go('home')} className="serif text-lg flex items-center gap-2 mr-auto"><span style={{color:'var(--vi)'}}><I n="Library" c="w-5 h-5"/></span>ASH NOVEL’S LIBRARY</button>
    <NB v="browse">Browse</NB>{me&&<><NB v="submit">Submit</NB><NB v="archive">Archive</NB></>}
    {me?.role==='admin'&&<NB v="admin">Admin{db.novels.filter(n=>n.state==='pending').length>0&&` (${db.novels.filter(n=>n.state==='pending').length})`}</NB>}
    {me?<><button className="btn2 !py-1 text-sm" onClick={()=>{setWho(me.id);go('profile')}}><I n="User"/>{me.name}</button><button title="Log out" onClick={logout}><I n="LogOut"/></button></>:<button className="btn !py-1 text-sm" onClick={()=>go('auth')}>Log in</button>}
   </div></header>
  <main className="max-w-5xl mx-auto px-4 py-8">
   {!supabaseConfigured?<div className="max-w-xl mx-auto card p-6">
    <h1 className="serif text-2xl mb-3">Connect Supabase</h1>
    <p className="mb-3">Add your Supabase project URL and publishable/anon key to a local <code>.env</code> file, then run <code>supabase/schema.sql</code> in the Supabase SQL Editor and restart Vite.</p>
    <p className="text-sm" style={{color:'var(--mu)'}}>Copy <code>.env.example</code> to <code>.env</code>. Never put a service-role key in this app.</p>
   </div>:!authReady?<p role="status">Checking your sign-in…</p>:sessionError?<div className="card p-6" role="alert">
    <h2 className="serif text-2xl mb-2">Could not restore your sign-in</h2><p className="text-sm mb-4">{sessionError}</p><button className="btn" onClick={()=>{setSessionError('');setAuthReady(false);setReloadKey(key=>key+1)}}>Retry</button>
   </div>:loading?<p role="status">Loading the library…</p>:dataError?<div className="card p-6" role="alert">
    <h2 className="serif text-2xl mb-2">Could not load the library</h2><p className="text-sm mb-4">{dataError}</p><button className="btn" onClick={()=>setReloadKey(key=>key+1)}>Retry</button>
   </div>:<>
   {actionError&&<p className="card p-3 mb-5 text-sm text-red-300" role="alert">{actionError}</p>}
   {view==='home'&&<div className="fade">
    <section className="grid md:grid-cols-5 gap-8 items-end mb-12"><div className="md:col-span-3"><p className="text-xs tracking-[.3em] mb-3" style={{color:'var(--vi)'}}>COMMUNITY NOVEL DIRECTORY</p>
     <h1 className="serif text-5xl md:text-6xl leading-[1.05]">Every Story<br/>Has a Place.</h1></div>
     <div className="md:col-span-2 text-sm" style={{color:'var(--mu)'}}><p className="mb-4">Collect, organize and archive novel links from across the web. We host no chapters. Every link takes you to the original site.</p>
     <button className="btn" onClick={()=>go(me?'submit':'auth')}><I n="Plus"/>Add a novel</button> <button className="btn2" onClick={()=>go('browse')}>Browse</button></div></section>
    <h2 className="serif text-2xl mb-4">Latest submissions</h2><Grid list={latest} db={db} me={me} runAction={runAction} empty="No novels yet."/></div>}
   {view==='browse'&&<Browse db={db} me={me} runAction={runAction}/>}
   {view==='auth'&&<Auth go={go}/>}
   {view==='submit'&&me&&<Submit db={db} runAction={runAction} me={me}/>}
   {view==='archive'&&me&&<Archive db={db} runAction={runAction} me={me}/>}
   {view==='admin'&&(me?.role==='admin'?<Admin db={db} runAction={runAction}/>:<p>Admins only.</p>)}
   {view==='profile'&&<Profile db={db} me={me} who={who} runAction={runAction}/>}
   </>}
  </main>
  <footer className="text-center text-xs py-8" style={{color:'var(--mu)'}}>ASH NOVEL’S LIBRARY is a link directory. All works belong to their authors and original platforms.</footer></div>;
}

export default App
