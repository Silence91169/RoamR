import sys,time,json,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.fs as fs,shapely,shapely.geometry as sg
th,t=sys.argv[1:3];T=time.time()
f=fs.S3FileSystem(anonymous=True,region='us-west-2')
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={t}/',filesystem=f,format='parquet')
b=lambda k:pc.field('bbox',k)
flt=(b('xmin')<77.35)&(b('xmax')>76.95)&(b('ymin')<32.50)&(b('ymax')>32.18)
cols=[c for c in ['names','class','subtype','elevation','geometry'] if c in d.schema.names]
tb=d.to_table(columns=cols,filter=flt,batch_readahead=4,fragment_readahead=32)
o=[]
for r in tb.to_pylist():
    g=shapely.from_wkb(r.pop('geometry'));n=r.pop('names') or {};r['n']=n.get('primary');r['hi']=dict(n.get('common') or []).get('hi');o.append({'p':r,'g':sg.mapping(g)})
json.dump(o,open(t+'.json','w'));print(t,len(o),len(d.files),round(time.time()-T),flush=True)
