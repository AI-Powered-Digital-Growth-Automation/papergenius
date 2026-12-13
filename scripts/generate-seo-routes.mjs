import fs from 'node:fs';
import path from 'node:path';
const cfg=JSON.parse(fs.readFileSync('scripts/pg-routes.json','utf8'));
const SITE=cfg.site,dist=path.resolve('dist'),basePath=path.join(dist,'index.html');
const base=fs.readFileSync(basePath,'utf8');
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean=s=>String(s||'').replace(/\{\/\*[\s\S]*?\*\/\}/g,' ').replace(/\{[^{}]*\}/g,' ').replace(/<[y>]+>/g,' ').replace(/\s+/g,' ').trim();
const blogs=['src/data/blogs/blog1.js','src/data/blogs/blog2.js','src/data/blogs/blog3.js'].filter(f=>fs.existsSync(f)).map(f=>{const r=fs.readFileSync(f,'utf8');const slug=(r.match(/slug:\s*['"]([^'"]+)['"]/)||[])[1];const title=(r.match(/title:\s*['"]([^'"]+)['"]/)||[])[1];const paras=[...r.matchAll(/['`]([^'`]{50,})['`]/g)].map(m=>clean(m[1])).filter(t=>t!==slug&&t!==title&&!t.includes('http')).slice(0,30);return{slug,title,paras};}).filter(b=>b.slug&&b.title);
const links=[...Object.entries(cfg.routes).filter(([,m])=>!m.n).map(([r,m])=>'<li><a href="'+SITE+r+'">'+esc(m.t.split('|')[0].trim())+'</a></li>'),...blogs.map(b=>'<li><a href="'+SITE+'/blog/'+b.slug+'">'+esc(b.title)+'</a></li>'),'<li><a href="https://digitalgulzar.com/">Built by Digital Gulzar</a></li>'].join('\n');
const css='<style id="pg-ssr">.pg-ssr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0;}</style>';
const inject=(h,title,desc,url,rob,body)=>{const head='<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"/><meta name="robots" content="'+rob+'"/><link rel="canonical" href="'+url+'"/><meta property="og:url" content="'+url+'"/>'+css;return h.replace(/<title>[\s\S]*?<\/title>/i,'').replace(/<meta\s+name="(description|robots)"[^>]*>/gi,'').replace(/<link^râq©s+rel="canonical"[^>]*>/i,'').replace(/<meta\s+property="og:url"[^>]*>/i,'').replace('</head>',head+'\n</head>').replace('<div id="root"></div>','<div id="root"><div class="pg-ssr">'+body+'<ul>'+links+'</ul></div></div>');};
for(const[r,m]of Object.entries(cfg.routes)){const blocks=[];for(const f of m.f||[]){if(!fs.existsSync(f))continue;const c=fs.readFileSync(f,'utf8');for(const x of c.matchAll(/<\s*(h1|h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\s*\1\s*>/gi)){const t=clean(x[2]);if(t.length>=16&&!t.includes('className')&&!t.startsWith('http'))blocks.push('<p>'+esc(t)+'</p>');}}const body='<h1>'+esc(m.t.split('|')[0].trim())+'</h1><p>'+esc(m.d)+'</p>'+blocks.slice(0,55).join('');const html=inject(base,m.t,m.d,SITE+r,m.n?'noindex, follow':'index, follow, max-image-preview:large',body);if(r==='/')fs.writeFileSync(basePath,html);else{const d=path.join(dist,r.slice(1));fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'index.html'),html);}}
for(const b of blogs){const desc=b.paras[0]?.slice(0,155)||b.title;const body='<h1>'+esc(b.title)+'</h1>'+b.paras.map(p=>'<p>'+esc(p)+'</p>').join('');const html=inject(base,b.title+' | PaperGenius',desc,SITE+'/blog/'+b.slug,'index, follow, max-image-preview:large',body);const d=path.join(dist,'blog',b.slug);fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'index.html'),html);}
const today=new Date().toISOString().split('T')[0];
const urls=[...Object.entries(cfg.routes).filter(([,m])=>!m.n).map(([r])=>'<loc>'+SITE+r+'</loc>'),...blogs.map(b=>'<loc>'+SITE+'/blog/'+b.slug+'</loc>')];
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url>'+u+'<lastmod>'+today+'</lastmod></url>').join('\n')+'\n</urlset>';
fs.writeFileSync(path.join(dist,'sitemap.xml'),xml);fs.writeFileSync('public/sitemap.xml',xml);
const red=['https://www.papergenius.in/*  https://papergenius.in/:splat  301!','/sitemap.xml  /sitemap.xml  200','/robots.txt  /robots.txt  200',...Object.keys(cfg.routes).filter(r=>r!=='/').map(r=>r+'  '+r+'/index.html  200'),...blogs.map(b=>'/blog/'+b.slug+'  /blog/'+b.slug+'/index.html  200'),'/*  /index.html  200'].join('\n');
fs.writeFileSync(path.join(dist,'_redirects'),red);fs.writeFileSync('public/_redirects',red);
console.log('Generated PaperGenius SEO for '+urls.length+' URLs!');



