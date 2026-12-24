"""Luma • local cinema listings, Pakistan. Python 3.10+, requests, lxml."""
import os,sys,threading,time,re,hashlib,json,webbrowser,traceback,gzip
from datetime import datetime,timedelta,timezone
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urljoin,urlsplit,urlencode,parse_qs
from concurrent.futures import ThreadPoolExecutor,as_completed
import requests
from lxml import html

PORT=48736
ORIGIN=f'http://127.0.0.1:{PORT}'
ROOT=Path(__file__).resolve().parent
PX='https://web.cinepax.com'
NU='https://www.nueplex.com/'
PK=timezone(timedelta(hours=5))
pool=ThreadPoolExecutor(7)
cache={}; inventory={}; branches={}; seen={}; locks={}; active=time.time()
guard=threading.Lock()
sales=threading.BoundedSemaphore(3)
def now():return datetime.now(PK).replace(tzinfo=None)
def clean(s):return ' '.join(s.split())
def uid(s):return hashlib.sha256(s.encode()).hexdigest()[:18]
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
def title(s):
 s=clean(re.sub(r'^(18\+\s*|\(18\+\)\s*)','',s,flags=re.I))
 s=clean(re.sub(r'\([^)]*(?:advance|english|subtit|urdu|dubbed|punjabi|2d|3d|eng\b|re-release|hindi|japanes|turkish)[^)]*\)','',s,flags=re.I))
 s=re.sub(r'\s*[-:]?\s*(?:urdu dubbed|advance booking|\b[23]d)$','',s,flags=re.I).strip(' -')
 if norm(s).startswith('darenijaat'):s='Dar-e-Nijaat'
 return s.title() if s.isupper() else s
def lang(s):
 for k in ['Urdu','Punjabi','Hindi','Japanese','Turkish','Thai','English']:
  if k.lower() in s.lower():return k
 return 'English' if re.search(r'\bEng\b',s,re.I) else 'Original'
def cached(k,ttl,fn):
 with guard:lock=locks.setdefault(k,threading.Lock())
 with lock:
  t,v=cache.get(k,(0,None))
  if time.time()-t<ttl:return v
  v=fn();cache[k]=(time.time(),v)
  return v
def req(u,form=None):
 for attempt in range(2):
  try:
   r=requests.get(u,timeout=(5,12)) if form is None else requests.post(u,data=form,timeout=(5,12))
   r.raise_for_status();return r
  except (requests.Timeout,requests.ConnectionError):
   if attempt or form is not None:raise
   time.sleep(.3)
def doc(u,form=None):return html.fromstring(req(u,form).content,parser=html.HTMLParser(encoding='utf8'))
def px(path,**args):return req(PX+'/api/'+path+'?'+urlencode(args)).json()
early={};recent={}
def record(key,rows):
 with guard:
  target=early.setdefault(key,{})
  for r in rows:
   target[r['id']]=r;seen[r['id']]=r
def parallel(tasks,on_result=None):
 jobs={pool.submit(fn,*args):(name,fn.__name__,str(args)) for name,fn,args in tasks};ok=[];errors=[]
 for job in as_completed(jobs):
  key=jobs[job]
  try:
   items=job.result()
   with guard:
    recent[key]=(time.time(),items)
  except Exception:
   errors.append(key[0])
   with guard:stamp,items=recent.get(key,(0,[]))
   if time.time()-stamp>600:continue
   label='Last checked '+datetime.fromtimestamp(stamp,PK).strftime('%H:%M')
   def mark(r):return dict(r,note=' · '.join(filter(None,[r.get('note'),label])))
   items=[mark(i) if 'start' in i else dict(i,rows=[mark(r) for r in i.get('rows',[])]) for i in items]
  if on_result:on_result(items)
  ok.extend(items)
 return ok,sorted(set(errors))
VISTA=[
 ('CineStar Xinhua Mall','Lahore','cinestar.pk','0001'),('CineStar Township','Lahore','cinestar.pk','0005'),
 ('DHA Raya Club','Lahore','cinestar.pk','0002'),('CineStar Xin Mall','Sargodha','cinestar.pk','0000000006'),
 ('CUE Gulberg','Lahore','cuecinemas.com','1001'),('Universal Emporium Mall','Lahore','www.universalcinemas.com','8888'),
 ('Universal Grand Mall','Multan','universalcinemas.com','9999')]
def initFilm(name,src,poster='',**kw):
 name=title(name)
 return dict(key=norm(name),title=name,src=src,poster=poster,**kw)
def row(key,start,city,venue,screen,fmt,language,link,source,**kw):
 return dict(id=uid(key+link+venue+screen+start),start=start,city=city,venue=venue,screen=screen,fmt=fmt,lang=language,link=link,source=source,left=None,**kw)
def public(url,domain):
 u=urlsplit(url)
 return u.scheme=='https' and (u.hostname==domain or (u.hostname or '').endswith('.'+domain))
def vista(venue,city,host,code):
 url='https://'+host+'/Browsing/Cinemas/Details/'+code
 try:page=doc(url)
 except requests.RequestException:
  if 'universalcinemas' not in host:raise
  page=doc(url.replace('://www.', '://') if host.startswith('www.') else url.replace('://','://www.'))
 result=[]
 for item in page.xpath('//div[@class="film-showtimes"]'):
  anchor=item.xpath('.//a[contains(@href,"ovies/Details")]')
  if not anchor:continue
  name=clean(anchor[0].text_content())
  img=item.getparent().xpath('.//img/@src')
  poster=urljoin(url,img[0].replace('width=121','width=400').replace('height=180','height=600')) if img else ''
  film=initFilm(name,venue,poster,rows=[])
  for a in item.xpath('.//a[time/@datetime]'):
   dt=a.xpath('./time/@datetime')[0][:19]
   if dt<now().isoformat()[:19]:continue
   tags=a.xpath('.//img/@alt')+a.getparent().xpath('./div/img/@alt')
   tags=[clean(i) for i in tags if 'night' not in i.lower()]
   link=urljoin(url,a.get('href',''))
   if not public(link,host.removeprefix('www.')) or 'visselecttickets' not in link.lower():continue
   language=lang(name+' '+' '.join(tags))
   fmt=next((i for i in tags if i.startswith('3D')),'2D')
   screen=next((i.title() for i in tags if not re.search('urdu|2d|3d|english',i,re.I)),'')
   film['rows'].append(row(film['key'],dt,city,venue,screen,fmt,language,link,'cue' if code=='1001' else 'vista'))
  if film['rows']:result.append(film)
 if not page.xpath('//div[@class="film-showtimes"]'):raise ValueError()
 return result
def venue_info(b):
 code=b['id'];name=b['name'].title().replace('Hotelone','HotelOne')
 city={'12':'Lahore','14':'Lahore','2':'Karachi','3':'Rawalpindi','4':'Faisalabad','6':'Gujranwala','9':'Gujrat','10':'Hyderabad','11':'Islamabad','13':'Sialkot'}.get(str(int(code)),b['location'].rsplit(',',1)[-1].strip().title())
 return city,name
def movies(code,path):
 city,venue=venue_info(branches[code]);res=[]
 for x in px(path,cinemaId=code):
  name=x.get('title','');f=x.get('filmCode') or x.get('id')
  if not f or not name:continue
  res.append(initFilm(name,venue,x.get('poster') or '',px=[code,f,name],duration=x.get('duration'),genre=x.get('genre'),rating=x.get('rating'),desc=x.get('description'),release=x.get('releaseDate'),advance=path!='movies'))
 return res
def nue():
 page=doc(NU);result=[]
 links={norm(a.split('/')[-1].split('.')[0]):urljoin(NU,a) for a in page.xpath('//a[starts-with(@href,"movie/")]/@href')}
 for opt in page.xpath('//select[@id="dateShowMovie"]/option'):
  code=opt.get('value','')
  if not code.isdigit():continue
  name=clean(opt.text_content());key=norm(title(name))
  result.append(initFilm(name,'Nueplex',nu=(code,name,links.get(key,NU))))
 return result
def daynu(key,day,variants):
 d=cached(('nu',day),180,lambda:doc(NU+'movieshowtime.html',dict(showDateTime=day.strftime('%Y-%b-%d'),showMovie='',showCinema='')));out=[]
 for el in d.xpath('//li[.//h4]'):
  name=clean(el.xpath('.//h4')[0].text_content())
  if norm(title(name))!=key:continue
  label=clean(el.xpath('preceding::h5[1]')[0].text_content())
  branch,_,screen=label.partition(' - ');txt=clean(el.text_content())
  tm=clean(el.xpath('.//span[@class="time"]')[0].text_content())
  stamp=datetime.combine(day+timedelta(days=int('*' in tm)),datetime.strptime(tm.replace('*','').strip(),'%I:%M %p').time())
  out.append(row(key,stamp.isoformat(),'Karachi','Nueplex '+branch,screen,'3D' if '3D' in txt else '2D',lang(name),variants[0][-1],'nueplex',note='Subject to censor' if 'subject to censor' in txt.lower() else ''))
 return out
def px_catalog():
 tasks=[];issues=[]
 try:
  for b in px('cinemas'):
   branches[b['id']]=b
 except Exception:issues.append('Cinepax')
 for b in list(branches.values()):
  for path in ['movies','advance-booking']:tasks.append((b['name'].title(),movies,(b['id'],path)))
 items,failed=parallel(tasks)
 return items,issues+failed
def catalog():
 with guard:
  early.clear()
  for key,(ts,_) in list(recent.items()):
   if time.time()-ts>600:recent.pop(key,None)
 tasks=[(v[0],vista,v) for v in VISTA]+[('Nueplex',nue,())]
 def preview(items):
  for film in items:
   if film.get('rows'):record(film['key'],film['rows'])
 with ThreadPoolExecutor(1) as worker:
  pending=worker.submit(px_catalog)
  parts,failed=parallel(tasks,preview)
  extra,issues=pending.result()
  parts.extend(extra)
 if not parts:raise ValueError('No cinemas responded')
 films={}
 for x in sorted(parts,key=lambda x:(not bool(x.get('px')),x['src'])):
  k=x['key']
  if not k:continue
  f=films.setdefault(k,dict(key=k,title=x['title'],px=[],nu=[],rows=[],poster='',venues=set(),advance=False))
  f['venues'].add(x['src'])
  for prop in ['poster','desc','genre','duration','rating','release']:
   if not f.get(prop) and x.get(prop):f[prop]=x[prop]
  for prop in ['px','nu']:
   if x.get(prop) and x[prop] not in f[prop]:f[prop].append(x[prop])
  f['rows'].extend(x.get('rows',[]));f['advance']|=x.get('advance',False)
 cards=[]
 for k,f in films.items():
  card={p:v for p,v in f.items() if p not in ['px','rows','venues','nu']}
  card.update(venues=len(f['venues']),maps=bool(f['px']))
  cards.append(card)
 inventory.update(films)
 return dict(items=sorted(cards,key=lambda f:(-f['venues'],f['title'])),issues=sorted(set(issues+failed)),at=int(time.time()))
def pxshows(k,code,f,name):
 city,venue=venue_info(branches[code])
 a=px('showtimes',cinemaId=code,filmCode=f);rows=[]
 for d in a['days']:
  for kind in ['screens','lateNightScreens']:
   for sc,v in (d.get(kind) or {}).items():
    for s in v.get('sessions',[]):
     sid=s['sessionId'];dt=s['showtime'][:19]
     link=PX+'/pages/booking.html?'+urlencode(dict(cinemaId=code,filmCode=f,movie=name,cinema=venue,time=s['displayTime'],screen=sc,sessionId=sid))
     language=lang(name);fmt='3D' if '3D' in (name+' '+str(s.get('attributes'))+' '+str(v.get('type'))).upper() else '2D'
     r=row(k,dt,city,venue,sc,fmt,language,link,'cinepax',code=code,sid=sid,biz=s.get('businessDate'))
     r['left']=s.get('seatsAvailable');rows.append(r)
 return rows
def shows(k):
 f=inventory[k];tasks=[(venue_info(branches[p[0]])[1],pxshows,(k,*p)) for p in f['px']]
 if f['nu']:
  for n in range(-1,10):
   day=now().date()+timedelta(days=n)
   tasks.append(('Nueplex '+str(day),daynu,(k,day,f['nu'])))
 with guard:early[k]={r['id']:r for r in f['rows']}
 extra,issues=parallel(tasks,lambda batch:record(k,batch))
 rows={r['id']:r for r in f['rows']+extra if r['start']>now().isoformat()[:19]}
 seen.update(rows)
 return dict(items=sorted(rows.values(),key=lambda r:r['start']),issues=issues,at=int(time.time()))


def detail(r,layout=False):
 src=r['source'];result={'prices':{},'at':int(time.time())}
 if src in ('nueplex','cue'):return result
 with sales:
  if src=='vista':
   page=doc(r['link'])
   for li in page.xpath('//li[.//span[contains(@class,"ticket-name")]]'):
    p=li.xpath('.//span[@data-original]/@data-original')
    if p:result['prices'][clean(li.xpath('.//span[contains(@class,"ticket-name")]')[0].text_content())]=int(p[0])/100
   return result
  code=r['code'];sid=r['sid'];u=PX+'/api/booking/'
  params={'cinemaId':code,'sessionId':sid}
  with requests.Session() as s:
   # Cinepax's booking backend intermittently answers 500; retry briefly.
   for attempt in range(3):
    resp=s.post(u+'session',json={'cinemaId':code},timeout=10)
    if resp.status_code<500 or attempt==2:break
    time.sleep(.6*(attempt+1))
   resp.raise_for_status()
   s.headers['X-Booking-Token']=resp.json()['token']
   try:
    res=s.get(u+'tickets',params=params,timeout=10);res.raise_for_status();tickets=res.json()
    result['prices']={i['description']:i['price'] for i in tickets}
    if not layout:return result
    # The seat plan only comes back once a ticket category is held, so try
    # each category in turn. Record why Cinepax refused, for the preview.
    for opt in tickets[:4]:
     for attempt in range(2):
      a=s.post(u+'tickets',json=dict(**params,tickets=[dict(code=opt['code'],qty=1,priceInCents=opt['priceInCents'])]),timeout=18)
      if a.status_code<500:break
      time.sleep(.5)
     if a.status_code in [401,403,429]:result['refused']='busy';break
     if not a.ok:result['refused']='error';continue
     body=a.json();d=body.get('seatLayout') or {}
     if not d.get('rows'):
      result['refused']=(body.get('raw') or {}).get('ErrorDescription') or 'empty'
      continue
     result.pop('refused',None)
     branch=branches[code];rev=branch.get('seatMapFlipRows',False);flip=branch.get('seatMapFlipSeats',False)
     for rule in branch.get('seatMapScreenFlips') or []:
      if norm(rule.get('screen',''))==norm(r['screen']):rev=rule['flipRows'];flip=rule['flipSeats'];break
     codes={i['areaCategoryCode']:i['description'] for i in tickets}
     names=list(result['prices']);rows={}
     for row in sorted(d['rows'],key=lambda q:q.get('globalRowIndex') or 0,reverse=rev):
      for seat in row['seats']:
       zone=codes.get(seat['areaCategoryCode'])
       num=str(seat['seatNumber'])
       idx=names.index(zone) if zone in names else 0 if len(names)==1 else -1
       rows.setdefault(row['name'],{})[num]=[num,int(seat['status']=='available'),idx,seat['columnIndex']]
     result['rows']=[[n,sorted(vals.values(),key=lambda a:int(a[0]) if a[0].isdigit() else a[3],reverse=not flip)] for n,vals in rows.items()]
     break
    return result
   finally:
    try:s.delete(u+'session',timeout=5)
    except requests.RequestException:pass

def known(key,film):
 # A restarted helper or a fresh serverless instance has no memory of earlier
 # listings. Rebuild the film's showings so price and map requests still work.
 if key in seen or not film:return key in seen
 cached('catalog',180,catalog)
 if film in inventory:
  stamp=cache.get('catalog',(0,))[0]
  cached(('shows',film,stamp),75,lambda:shows(film))
 return key in seen
class App(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def allowed(self):return self.headers.get('Host')==ORIGIN[7:]
 def route(self):
  url=urlsplit(self.path)
  return url.path,parse_qs(url.query)
 def send(self,obj,status=200):
  data=obj if isinstance(obj,bytes) else json.dumps(obj).encode()
  self.send_response(status);self.send_header('Content-Type','text/html; charset=utf-8' if isinstance(obj,bytes) else 'application/json')
  self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY')
  if 'gzip' in self.headers.get('Accept-Encoding','') and len(data)>6000:
   data=gzip.compress(data,3);self.send_header('Content-Encoding','gzip')
  self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  global active
  if not self.allowed():return self.send({},403)
  path,qs=self.route()
  if path in ['/','/Luma.html']:
   active=time.time();return self.send((ROOT/'Luma.html').read_bytes())
  if path=='/ping':
   if self.headers.get('Origin')=='null':self.send_response(200);self.send_header('Access-Control-Allow-Origin','null');self.end_headers();self.wfile.write(b'Luma');return
   return self.send({'app':'Luma'})
  if self.headers.get('X-Luma')!='1':return self.send({},403)
  active=time.time()
  key=qs.get('id',[''])[0];manual='fresh' in qs
  try:
   if path=='/catalog':
    payload=cached('catalog',15 if manual else 180,catalog)
   elif path=='/partial':
    cutoff=now().isoformat()[:19]
    city=qs.get('city',[''])[0]
    with guard:
     rows=[r for r in early.get(key,{}).values() if r['start']>cutoff and (not city or r['city']==city)]
    payload=dict(items=rows if len(rows)!=int(qs.get('count',['0'])[0]) else [])
   elif path=='/shows' and (key in inventory or key and cached('catalog',180,catalog) and key in inventory):
    stamp=cache.get('catalog',(0,))[0]
    payload=cached(('shows',key,stamp),10 if manual else 75,lambda:shows(key))
   elif path in ['/price','/map'] and known(key,qs.get('film',[''])[0]):
    payload=cached((path,key),5 if manual else 40 if path=='/map' else 360,lambda:detail(seen[key],path=='/map'))
    # A refused seat plan is not worth keeping: the next look should ask again.
    if path=='/map' and not payload.get('rows'):cache.pop((path,key),None)
   elif path=='/keep':payload=True
   else:return self.send({'error':'Refresh listings to continue.'},404)
   self.send(payload)
  except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
  except Exception:self.send({'error':'The cinema did not respond. Please retry.'},503)

def main():
 try:server=ThreadingHTTPServer(('127.0.0.1',PORT),App)
 except OSError:
  if req(ORIGIN+'/ping').json().get('app')=='Luma':webbrowser.open(ORIGIN);return
  raise
 server.timeout=2
 def warm():
  try:cached('catalog',180,catalog)
  except Exception:pass
 threading.Thread(target=warm,daemon=True).start()
 if '--quiet' not in sys.argv:webbrowser.open(ORIGIN)
 with server:
  while time.time()-active<900:
   server.handle_request()
   if len(cache)>1600:
    with guard:
     for k,(ts,_) in list(cache.items()):
      if time.time()-ts>600:cache.pop(k,None);locks.pop(k,None)
if __name__=='__main__':main()
