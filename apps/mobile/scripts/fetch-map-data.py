"""Downloads the Overture Maps rows that build-map.py needs, as pickles.

Usage: pip install pyarrow shapely
       python3 fetch-map-data.py <out dir>
"""
import pickle, sys
from concurrent.futures import ThreadPoolExecutor
import pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq

RELEASE = '2026-12-16.0'
X0, X1, Y0, Y1 = 72.5, 74.3, 17.8, 19.9
LAYERS = {
    'seg': ('transportation', 'segment', ['class', 'subtype', 'connectors']),
    'water': ('base', 'water', ['class', 'subtype']),
    'land': ('base', 'land', ['class', 'subtype']),
}
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')

def read(path, cols):
    f = pq.ParquetFile(s3.open_input_file(path))
    md = f.metadata
    idx = {md.schema.column(i).path: i for i in range(md.num_columns)}
    keep = []
    for r in range(md.num_row_groups):
        st = lambda n: md.row_group(r).column(idx['bbox.' + n]).statistics
        if st('xmin').min <= X1 and st('xmax').max >= X0 and st('ymin').min <= Y1 and st('ymax').max >= Y0:
            keep.append(r)
    if not keep: return []
    t = f.read_row_groups(keep, columns=cols + ['bbox', 'geometry'])
    b = t['bbox'].combine_chunks()
    m = pc.and_(pc.and_(pc.less(b.field('xmin'), X1), pc.greater(b.field('xmax'), X0)),
                pc.and_(pc.less(b.field('ymin'), Y1), pc.greater(b.field('ymax'), Y0)))
    return t.filter(m).drop(['bbox']).to_pylist()

for name, (theme, kind, cols) in LAYERS.items():
    base = f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={kind}/'
    files = [f.path for f in s3.get_file_info(fs.FileSelector(base)) if f.is_file]
    with ThreadPoolExecutor(12) as ex:
        rows = [r for part in ex.map(lambda p: read(p, cols), files) for r in part]
    pickle.dump(rows, open(f'{sys.argv[1]}/{name}.pkl', 'wb'))
    print(name, len(rows))
