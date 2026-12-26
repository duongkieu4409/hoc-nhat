# Tạo du-lieu/tu.json (từ N2, N1 kèm câu, trọng âm), du-lieu/trong-am.txt (tra cách đọc), du-lieu/han.json (âm Hán Việt từng chữ)
# Dùng: python3 scripts/du-lieu.py <tudien.js> <accents.txt>
import json,re,sys
from collections import Counter,defaultdict
s=open(sys.argv[1],encoding='utf-8').read(); T=json.loads(s[s.index('['):s.rindex(']')+1])
acc={}; rows=[]
for l in open(sys.argv[2],encoding='utf-8'):
    p=l.rstrip('\n').split('\t')
    if len(p)<3: continue
    w,r,a=p[0],p[1] or p[0],re.search(r'\d+',p[2])
    if not a: continue
    if (w,r) in acc: continue
    acc[w,r]=int(a.group()); rows.append((w,'' if r==w else r,int(a.group())))
them=0
for x in T:
    if x[4] is None:
        r=x[1].replace('～',''); w=x[0].replace('～','')
        if '～' not in x[0] and (w,r) in acc: x[4]=acc[w,r]; them+=1
H=re.compile('[一-龯]'); dem=defaultdict(Counter)
for x in T:
    k=H.findall(re.sub('々','',x[0])); v=x[2].split()
    if '々' not in x[0] and len(k)==len(v):
        for a,b in zip(k,v): dem[a][b]+=1
json.dump({k:c.most_common(1)[0][0] for k,c in dem.items()},open('du-lieu/han.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(T,open('du-lieu/tu.json','w'),ensure_ascii=False,separators=(',',':'))
with open('du-lieu/trong-am.txt','w') as f: f.write('\n'.join(f'{w}\t{r}\t{a}' for w,r,a in rows if len(w)<=12))
print(len(T),'từ; thêm trọng âm',them,'; còn thiếu',sum(x[4] is None for x in T),'; Hán Việt',len(dem),'chữ; tra đọc',len(rows))
