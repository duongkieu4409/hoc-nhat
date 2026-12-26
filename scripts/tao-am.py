# Tạo file tiếng cho từ và câu trong du-lieu/tu.json, chạy trên GitHub Actions.
# Giọng Edge: n = Nanami (nữ), k = Keita (nam). Từ: đọc thử cả kanji lẫn hiragana, đo cao độ,
# giữ bản có trọng âm gần từ điển hơn. Câu: đọc nguyên câu kanji.
# Dùng: python scripts/tao-am.py <phần> <tổng số phần>
import asyncio,json,os,re,subprocess,sys,tempfile
import edge_tts,numpy as np,parselmouth,pyopenjtalk
sys.path.insert(0,os.path.dirname(__file__))
from khoa import khoa
P,N=int(sys.argv[1]),int(sys.argv[2])
G={'n':'ja-JP-NanamiNeural','k':'ja-JP-KeitaNeural'}
T=json.load(open('du-lieu/tu.json',encoding='utf-8'))
moc=lambda s:re.sub(r'\[([^:\]]+):[^\]]+\]',r'\1',s)
hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
so_moc=lambda k:len(re.sub('[ゃゅょぁぃぅぇぉャュョァィゥェォ]','',k))
dem={}
for x in T: dem[x[0]]=dem.get(x[0],0)+1
sem=asyncio.Semaphore(4); tam=tempfile.mkdtemp(); bao={'dat':0,'lech':[],'loi':[]}

async def doc(chu,g,f):
    async with sem:
        for i in range(5):
            try:
                await edge_tts.Communicate(chu,G[g]).save(f)
                if os.path.getsize(f)>1500: return True
            except Exception as e: loi=str(e)
            await asyncio.sleep(2**i)
    bao['loi'].append([chu,g]); return False

def do_cao(f,m,g):
    """Cao độ ở 2 điểm mỗi nhịp (nửa cung), bỏ nửa nhịp cuối vì giọng luôn hạ khi dứt câu."""
    w=f+'.wav'; subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f,'-ac','1','-ar','16000',w],check=True)
    s=parselmouth.Sound(w); os.remove(w); I=s.to_intensity(); v=I.values[0]; t=I.xs()[v>v.max()-22]
    if len(t)<2: return None
    a,b=t[0],t[-1]; k=g=='k'; p=s.to_pitch_ac(time_step=.005,pitch_floor=60 if k else 120,pitch_ceiling=300 if k else 450,voicing_threshold=.5); y=[]
    for j in range(2*m-1):
        q=[p.get_value_at_time(a+(b-a)*(j+c)/m/2) for c in(.2,.5,.8)]; q=[z for z in q if z==z]
        y.append(12*np.log2(np.median(q)) if q else np.nan)
    return np.array(y)

def lech(y,m,c):
    """Sai số khi coi từ có trọng âm c: 0 phẳng, c thì rơi sau nhịp c."""
    x=np.arange(len(y)); ok=~np.isnan(y)
    if ok.sum()<3: return None
    # người Nhật hạ giọng muộn chừng nửa nhịp sau trọng âm
    h=np.ones(len(y))
    if c:
        h[x>2*c]=0
        if 2*c+1<len(y): h[2*c+1]=.4
    if c==1: h[0]=.6
    else: h[:2]=0; h[2:3]*=.7
    z=(y+x*.5)[ok]; h=h[ok]; hd=h-h.mean(); zd=z-z.mean()
    k=max(0 if h.std()<1e-6 else 3,float((hd*zd).sum()/max((hd**2).sum(),1e-6)))
    return float(np.sqrt(((zd-k*hd)**2).mean()))

def diem(f,m,acc,g):
    """0 là trọng âm trong từ điển khớp nhất, càng âm càng lệch."""
    y=do_cao(f,m,g)
    if y is None: return None
    acc=0 if acc>=m else acc
    r={c:lech(y,m,c) for c in range(m)}
    if r[0] is None: return None
    return min(r.values())-r[acc]

async def tu(x,g):
    w,r,acc=x[0].replace('～',''),x[1].replace('～',''),x[4]
    out=f"am/{g}/{khoa(x[0]+'|'+x[1])}.mp3"
    if os.path.exists(out): return
    # chỉ dùng bản kanji khi từ điển đọc đúng cách đọc cần học
    dung=dem[x[0]]==1 and hira(''.join(n['read'] for n in pyopenjtalk.run_frontend(w))).replace('’','')==hira(r)
    ban=[(k,c) for k,c in(('kanji',w),('kana',r)) if k=='kana' or dung]
    if w==r: ban=[('kana',r)]
    ds=[]
    for k,c in ban:
        f=f'{tam}/{g}{khoa(x[0]+r)}{k}.mp3'
        if not await doc(c,g,f): continue
        try: d=diem(f,so_moc(r),acc,g) if acc is not None and so_moc(r)>1 else None
        except Exception: d=None
        ds.append((d if d is not None else -9 if acc is not None and so_moc(r)>1 else 0,k=='kanji',f))
    if not ds: return
    b=max(ds); os.makedirs(os.path.dirname(out),exist_ok=True); os.replace(b[2],out)
    if acc is None or so_moc(r)<2: return
    if b[0]>=-.5: bao['dat']+=1
    else: bao['lech'].append([x[0],x[1],acc,g,round(b[0],2)])

async def cau(j,g):
    out=f'am/{g}/{khoa(moc(j))}.mp3'
    if os.path.exists(out): return
    os.makedirs(os.path.dirname(out),exist_ok=True)
    if await doc(moc(j),g,out+'.t'): os.replace(out+'.t',out)

async def chay():
    viec=[tu(x,g) for i,x in enumerate(T) if i%N==P for g in G]+[cau(x[6],g) for i,x in enumerate(T) if i%N==P and x[6] for g in G]
    for i in range(0,len(viec),40): await asyncio.gather(*viec[i:i+40])
asyncio.run(chay())
os.makedirs('bao',exist_ok=True); json.dump(bao,open(f'bao/{P}.json','w'),ensure_ascii=False)
print('đạt',bao['dat'],'lệch',len(bao['lech']),'lỗi',len(bao['loi']),bao['lech'][:20])
