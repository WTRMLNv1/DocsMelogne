import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AddRegular, ArrowDownloadRegular, ArrowLeftRegular, ArrowRightRegular, BookOpenRegular, ChevronDownRegular, ChevronRightRegular, CodeRegular, DocumentRegular, EyeRegular, GridRegular, PanelRightRegular, SearchRegular, SettingsRegular, ShareRegular, SparkleRegular, CheckmarkRegular, AppsListDetailRegular, MoreHorizontalRegular, TableRegular, WarningRegular, ImageRegular, NumberSymbolRegular, TextBulletListLtrRegular } from '@fluentui/react-icons';
import './styles.css';

const initial = [
'# Build docs that feel like home', '',
'Everything your team needs to explain a product, all in one calm, considered place. This page is your component playground — edit the source and see your changes come to life.', '',
'## Start with a building block', '',
':::cards',
'Callouts | Bring a little clarity',
'Cards | Make the next step obvious',
'Code groups | Show, don’t just tell',
':::', '',
'## Callouts', '',
':::tip A small tip',
'Use a gentle nudge to share a shortcut or a best practice.',
':::', '',
':::note Just so you know',
'A note adds useful context without interrupting the flow.',
':::', '',
':::warning Take care',
'Keep readers informed when an action needs a little extra attention.',
':::', '',
'## Cards', '',
':::cards',
'Your first project | Go from a blank page to a polished docs site in a few minutes.',
'Thoughtful by default | Every detail is designed to make your content easier to follow.',
'Made for builders | Write in a familiar, flexible Markdown-like format.',
':::', '',
'## Tables', '',
'| Plan | Best for | Pages | Price |',
'|:--|:--|--:|--:|',
'| Starter | Personal projects | 3 | Free |',
'| Studio | Small teams | Unlimited | $12 / month |',
'| Company | Growing teams | Unlimited | Let’s talk |', '',
'## Accordions & expandables', '',
':::accordion Frequently asked questions',
'Can I use my own domain? | Absolutely. Bring a domain you already own or choose one when you publish.',
'Can I work with my team? | Invite your teammates and build a shared source of truth together.',
'Is my content portable? | Your source is plain text. Take it anywhere, whenever you like.',
':::', '',
':::expandable A little more detail',
'Here’s a longer explanation that stays tucked away until someone wants to read it. Great for edge cases and supporting context.',
':::', '',
'## Code groups', '',
':::codegroup TypeScript · install',
'npm install docsmelogne',
'pnpm add docsmelogne',
':::', '',
'## Columns & frames', '',
':::columns',
'Write once | Keep content in readable .dm.md files, right alongside your project.',
'Publish anywhere | Build a fast static site that you can host wherever you like.',
':::', '',
':::frame Preview frame · local development',
'npx docsmelogne dev',
':::', '',
'## Steps', '',
':::steps',
'Create a page | Add a .dm.md file to your docs folder.',
'Write naturally | Use headings, links, lists, and rich components.',
'Build your site | Preview locally, then publish when it’s ready.',
':::', '',
'## Fields', '',
':::fields',
'Project name · text | my-awesome-docs',
'Visibility · select | Public     Anyone with the link can read',
':::', '',
'## Tree navigation', '',
':::tree',
'docs/','  introduction.dm.md','  getting-started.dm.md','  components/','    cards.dm.md','    callouts.dm.md','docsmelogne.toml',
':::', '',
'## Icons', '',
'Use Fluent UI React icons like BookOpenRegular and SparkleRegular in your own React components. The Studio interface uses the same icon set throughout.'
].join('\n').replace(':::cards\nCallouts | Bring a little clarity',':::cards quick\nCallouts | Bring a little clarity');

function escapeHtml(s: string) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)); }
function inline(s: string) { return escapeHtml(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'); }
function render(source: string) {
 const lines=source.split('\n'); let out=''; let p: string[]=[]; let table: string[][]=[]; let block: string[]=[]; let type=''; let title='';
 const flush=()=>{ if(p.length){out+='<p>'+inline(p.join(' '))+'</p>';p=[];} };
 const endBlock=()=>{ if(!type)return; const content=block; if(type==='tip'||type==='note'||type==='warning') out+='<div class="callout '+type+'"><b>'+escapeHtml(title||type)+'</b><p>'+inline(content.join(' '))+'</p></div>';
 else if(type==='cards'||type==='columns') out+='<div class="'+(type==='cards'?(title==='quick'?'quick-grid':'card-grid'):'columns')+'">'+content.map((x,i)=>{let [a,b]=x.split(' | ');const variant=title==='quick'?'quick':(['image','icon','horizontal'][i%3]);return '<div class="'+(type==='cards'?(title==='quick'?'quick-card':'feature-card '+variant):'column')+'">'+(type==='cards'&&variant==='image'?'<img class="card-image" alt="Abstract colorful landscape" src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=80">':'')+(type==='cards'&&variant==='quick'?'<span class="quick-icon"><span class="quick-icon-glyph">'+['▤','▦','‹›'][i%3]+'</span></span>':'')+(type==='cards'&&variant==='icon'?'<span class="mini-icon">✦</span>':'')+'<div class="card-copy"><h3>'+inline(a)+'</h3><p>'+inline(b||'')+'</p></div>'+(type==='cards'&&variant!=='quick'?'<a href="#">Explore <span>↗</span></a>':'')+(variant==='quick'?'<span class="quick-arrow">→</span>':'')+'</div>';}).join('')+'</div>';
 else if(type==='accordion') out+='<div class="accordion"><h3>'+escapeHtml(title)+'</h3>'+content.map((x,i)=>{let [a,b]=x.split(' | ');return '<details '+(!i?'open':'')+'><summary>'+escapeHtml(a)+'<span>⌄</span></summary><p>'+inline(b||'')+'</p></details>';}).join('')+'</div>';
 else if(type==='expandable') out+='<details class="expandable"><summary>'+escapeHtml(title)+'<span>⌄</span></summary><p>'+inline(content.join(' '))+'</p></details>';
 else if(type==='codegroup') out+='<div class="code-group"><div class="code-tabs"><button class="selected">'+escapeHtml(title)+'</button><button>JavaScript · install</button></div><pre><code>'+escapeHtml(content.join('\n'))+'</code></pre></div>';
 else if(type==='frame') out+='<div class="frame"><div class="frame-bar"><span>● ● ●</span>'+escapeHtml(title)+' <span>↗</span></div><pre><code>'+escapeHtml(content.join('\n'))+'</code></pre></div>';
 else if(type==='steps') out+='<ol class="steps">'+content.map(x=>{let [a,b]=x.split(' | ');return '<li><b>'+inline(a)+'</b><p>'+inline(b||'')+'</p></li>';}).join('')+'</ol>';
 else if(type==='fields') out+='<div class="fields">'+content.map(x=>{let [a,b]=x.split(' | ');return '<div class="field"><label>'+escapeHtml(a)+'</label><div>'+escapeHtml(b||'')+'</div></div>';}).join('')+'</div>';
 else if(type==='tree') out+='<div class="tree">'+content.map(x=>'<div style="padding-left:'+((x.match(/^\s*/)?.[0].length||0)*9)+'px">⌞ &nbsp;'+escapeHtml(x.trim())+'</div>').join('')+'</div>';
 type='';block=[];title='';
 };
 for(const line of lines) {
  const open=line.match(/^:::(tip|note|warning|cards|columns|accordion|expandable|codegroup|frame|steps|fields|tree)(?:\s+(.*))?$/);
  if(open){flush();endBlock();type=open[1];title=open[2]||'';continue;}
  if(line===':::'){flush();endBlock();continue;}
  if(type){block.push(line);continue;}
  if(line.startsWith('|')){flush();if(!/^\|[:\- |]+\|$/.test(line))table.push(line.replace(/^\||\|$/g,'').split('|').map(x=>x.trim()));continue;}
  if(table.length&&!line.startsWith('|')){out+='<div class="table-wrap"><table><thead><tr>'+table[0].map(x=>'<th>'+inline(x)+'</th>').join('')+'</tr></thead><tbody>'+table.slice(1).map(row=>'<tr>'+row.map(x=>'<td>'+inline(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';table=[];}
  const heading=line.match(/^(#{1,3})\s+(.*)$/); if(heading){flush();const id=heading[2].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');out+='<h'+heading[1].length+' id="'+id+'">'+inline(heading[2])+'</h'+heading[1].length+'>';continue;}
  if(!line.trim()){flush();continue;} p.push(line);
 }
 flush();endBlock();if(table.length)out+='<div class="table-wrap"><table><thead><tr>'+table[0].map(x=>'<th>'+inline(x)+'</th>').join('')+'</tr></thead><tbody>'+table.slice(1).map(row=>'<tr>'+row.map(x=>'<td>'+inline(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 return out;
}

const groups=[{title:'GETTING STARTED',items:['Introduction','Quickstart','Your first site']},{title:'COMPONENTS',items:['Components','Callouts','Cards','Code groups','Tables','Layouts']},{title:'REFERENCE',items:['Custom syntax','Configuration']}];
function App(){
 const [source,setSource]=useState(initial),[editing,setEditing]=useState(false),[selected,setSelected]=useState('Components'),[query,setQuery]=useState(''),[outline,setOutline]=useState(true),[toast,setToast]=useState('');
 const notify=(s:string)=>{setToast(s);setTimeout(()=>setToast(''),2200);};
 const html=render(source),toc=[...source.matchAll(/^##\s+(.+)$/gm)].map(x=>x[1]);
 const exportSite=()=>{const page='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+selected+' · Fieldnotes</title><style>body{font:16px/1.7 system-ui;max-width:780px;margin:56px auto;padding:0 24px;color:#24252a}h1,h2,h3{line-height:1.25}a{color:#6554d9}.callout,.feature-card,.column,.frame{border:1px solid #e9e8ed;border-radius:14px;padding:18px;margin:12px 0}.tip{background:#f3faf6}.note{background:#f5f7ff}.warning{background:#fff8ed}.card-grid,.columns{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px;border-bottom:1px solid #eee}pre{background:#f5f5f8;padding:20px;border-radius:12px}</style><article>'+html+'</article>';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([page],{type:'text/html'}));a.download=selected.toLowerCase().replace(/\s+/g,'-')+'.html';a.click();notify('Your page is ready to download');};
 return <div className="app-shell">
 <header className="topbar"><a className="brand"><span className="brand-mark"><BookOpenRegular/></span><span>docs<span className="brand-light">melogne</span></span></a><span className="top-divider"/><button className="workspace-button"><span className="workspace-avatar">S</span>Studio workspace<ChevronDownRegular/></button><div className="top-spacer"/><div className="save-status"><i/> All changes saved</div><button className="icon-button"><SettingsRegular/></button><button className="avatar">S</button></header>
 <div className="workspace"><aside className="sidebar"><div className="sidebar-heading"><div><span className="project-mark"><AppsListDetailRegular/></span><span><b>Fieldnotes</b><small>Documentation</small></span></div><button className="plain-icon"><MoreHorizontalRegular/></button></div>
 <button className="new-page" onClick={()=>notify('A new page is ready to edit')}><AddRegular/>New page <span>⌘ N</span></button>
 <label className="nav-search"><SearchRegular/><input placeholder="Find a page…" value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></label>
 <nav className="doc-nav">{groups.map(g=>{const items=g.items.filter(x=>!query||x.toLowerCase().includes(query.toLowerCase()));return items.length?<div className="nav-group" key={g.title}><div className="nav-label">{g.title}<button><AddRegular/></button></div>{items.map(item=><button onClick={()=>setSelected(item)} className={'nav-item '+(item===selected?'active':'')} key={item}><DocumentRegular/>{item}{item==='Components'&&<span className="nav-chevron"><ChevronDownRegular/></span>}</button>)}</div>:null})}</nav>
 <div className="sidebar-bottom"><button><GridRegular/>Components<span className="count-pill">12</span></button><button><SettingsRegular/>Settings</button><div className="sidebar-plan"><SparkleRegular/><span><b>Looking good!</b><small>Your site is 92% complete</small><i/></span><ChevronRightRegular/></div></div></aside>
 <main className="main-area"><div className="breadcrumbs"><span>Fieldnotes</span><ChevronRightRegular/><span>Components</span><ChevronRightRegular/><b>{selected}</b><span className="draft-badge"><i/> Published</span></div>
 <div className="toolbar"><div className="toolbar-left"><button className="back-button"><ArrowLeftRegular/></button><span className="toolbar-divider"/><button className="page-menu"><DocumentRegular/>{selected}<ChevronDownRegular/></button></div><div className="toolbar-actions"><label className="toolbar-button import-button"><AddRegular/>Open .dm.md<input type="file" accept=".md,.dm.md,text/markdown,text/plain" onChange={e=>{const file=e.target.files?.[0];if(file){file.text().then(setSource);setSelected(file.name.replace(/\.dm\.md$|\.md$/i,'')||'Untitled');setEditing(true);notify('Document opened in the editor');}}}/></label><button className="toolbar-button" onClick={()=>notify('Link copied to clipboard')}><ShareRegular/>Share</button><button className="toolbar-button" onClick={()=>setOutline(!outline)}><PanelRightRegular/>Outline</button><span className="toolbar-divider"/><button className={'mode-button '+(!editing?'selected':'')} onClick={()=>setEditing(false)}><EyeRegular/>Preview</button><button className={'mode-button '+(editing?'selected':'')} onClick={()=>setEditing(true)}><CodeRegular/>Edit</button><button className="publish-button" onClick={exportSite}><ArrowDownloadRegular/>Export site<ChevronDownRegular/></button></div></div>
 <div className={'content-layout '+(!outline?'no-outline':'')}><article className="doc-page">
 {editing?<div className="editor-wrap"><div className="editor-header"><span><CodeRegular/> components.dm.md</span><span>Markdown + DocsMelogne blocks</span></div><textarea spellCheck={false} value={source} onChange={e=>setSource(e.target.value)}/><div className="editor-footer">Markdown · Autosaved <span>⌘ S to save</span></div></div>:<><div className="page-eyebrow"><span className="eyebrow-mark"><AppsListDetailRegular/></span>COMPONENT LIBRARY <i>·</i> 12 BUILDING BLOCKS</div><div className="rendered-doc" dangerouslySetInnerHTML={{__html:html}}/><div className="page-footer"><span>Was this page helpful?</span><button onClick={()=>notify('Thanks for your feedback!')}>Not really</button><button onClick={()=>notify('Thanks for your feedback!')}>Yes, thanks ✦</button></div></>}
 </article>{outline&&<aside className="outline"><div className="outline-title">ON THIS PAGE</div><nav>{toc.map((x,i)=><a className={i===0?'current':''} href={'#'+x.toLowerCase().replace(/[^a-z0-9]+/g,'-')} key={x}>{x}</a>)}</nav><div className="outline-card"><span><SparkleRegular/></span><b>Make it yours</b><p>Every component is designed to fit your brand and your way of working.</p><button onClick={()=>notify('Theme settings opened')}>Explore themes <ArrowRightRegular/></button></div><div className="outline-meta">Last edited just now<br/><span>● &nbsp;by you</span></div></aside>}</div></main></div>
 <div className={'toast '+(toast?'visible':'')}><CheckmarkRegular/>{toast}</div></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);

