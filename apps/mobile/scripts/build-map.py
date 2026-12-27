"""Builds src/data/map.json: the vector base map and road routes used by the demo.

Input is the three pickles written by fetch-map-data.py, clipped to the
Mumbai-Pune region. Output units are 10 metres, with
x growing east and y growing south from the north-west corner of the region.

Usage: python3 build-map.py <dir with seg.pkl water.pkl land.pkl> <out.json>
"""
import heapq, json, math, pickle, sys
from collections import defaultdict
from shapely import wkb
from shapely.geometry import box, LineString
from shapely.ops import linemerge, transform, unary_union

SRC, OUT = sys.argv[1], sys.argv[2]
X0, X1, Y0, Y1 = 72.55, 74.25, 17.85, 19.85
KX = 111320 * math.cos(math.radians(18.85)) / 10
KY = 110700 / 10

def px(lon, lat): return ((lon - X0) * KX, (Y1 - lat) * KY)
def proj(g): return transform(lambda x, y, z=None: ((x - X0) * KX, (Y1 - y) * KY), g)

W, H = px(X1, Y0)
WORLD = box(0, 0, W, H)
load = lambda n: pickle.load(open(f'{SRC}/{n}.pkl', 'rb'))

def ring(cs, close):
    pts = [(round(x), round(y)) for x, y in cs]
    out = [pts[0]]
    for p in pts[1:]:
        if p != out[-1]: out.append(p)
    if len(out) < (4 if close else 2): return ''
    s = f'M{out[0][0]} {out[0][1]}l'
    s += ' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a, b in zip(out, out[1:]))
    return (s + ('z' if close else '')).replace(' -', '-')

def geoms(g): return list(g.geoms) if hasattr(g, 'geoms') else [g]
def area_path(g, tol, amin):
    g = g.simplify(tol)
    return ''.join(ring(r.coords, True) for p in geoms(g) if p.geom_type == 'Polygon' and p.area >= amin
                   for r in [p.exterior, *[i for i in p.interiors if i.envelope.area >= amin]])
def line_path(gs, tol, lmin):
    m = linemerge(unary_union(gs))
    return ''.join(ring(l.simplify(tol).coords, False) for l in geoms(m) if l.length >= lmin)

seg = [r for r in load('seg') if r['subtype'] == 'road' and r['class'] in
       ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')]
for r in seg: r['g'] = proj(wkb.loads(r['geometry']))

water = [proj(wkb.loads(r['geometry'])) for r in load('water') if r['subtype'] not in ('human_made', 'spring')]
wp = unary_union([g.buffer(0) for g in water if 'Polygon' in g.geom_type]).intersection(WORLD)
fp = unary_union([proj(wkb.loads(r['geometry'])).buffer(0) for r in load('land')
                  if r['subtype'] == 'forest' and wkb.loads(r['geometry']).geom_type == 'Polygon'])
fp = fp.buffer(6).buffer(-6).intersection(WORLD)

a, b = px(73.14, 19.02), px(73.56, 18.64)
LOCAL = box(a[0], a[1], b[0], b[1])
cls = lambda *c: [r['g'].intersection(WORLD) for r in seg if r['class'] in c and r['g'].intersects(WORLD)]
layers = {
    'water': area_path(wp, 10, 2500),
    'forest': area_path(fp, 24, 20000),
    'highway': line_path(cls('motorway', 'trunk'), 5, 60),
    'primary': line_path(cls('primary'), 7, 80),
    'liteWater': area_path(wp, 40, 30000),
    'liteHighway': line_path(cls('motorway', 'trunk'), 30, 250),
    'minor': line_path([g.intersection(LOCAL) for g in cls('secondary', 'tertiary') if g.intersects(LOCAL)], 4, 40),
}

# --- routing over the road graph
KMH = {'motorway': 72, 'trunk': 50, 'primary': 40, 'secondary': 34, 'tertiary': 28}
adj, pos = defaultdict(list), {}
for r in seg:
    g, L = r['g'], r['g'].length
    cs = sorted(r['connectors'], key=lambda c: c['at'])
    for c in cs:
        if c['connector_id'] not in pos:
            p = g.interpolate(c['at'], normalized=True); pos[c['connector_id']] = (p.x, p.y)
    for c, d in zip(cs, cs[1:]):
        w = L * (d['at'] - c['at']) / 100 / KMH[r['class']]
        adj[c['connector_id']].append((d['connector_id'], w, r, c['at'], d['at']))
        adj[d['connector_id']].append((c['connector_id'], w, r, d['at'], c['at']))

from shapely.ops import substring
def nearest(lon, lat):
    x, y = px(lon, lat)
    return min(pos, key=lambda k: (pos[k][0]-x)**2 + (pos[k][1]-y)**2 if len(adj[k]) > 1 else 1e18)
def route(s, t):
    dist, prev, pq = {s: 0}, {}, [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t: break
        if d > dist[u]: continue
        for v, w, r, i, j in adj[u]:
            if d + w < dist.get(v, 1e18):
                dist[v] = d + w; prev[v] = (u, r, i, j); heapq.heappush(pq, (d + w, v))
    parts, u = [], t
    while u != s:
        u, r, i, j = prev[u]
        parts.append(list(substring(r['g'], i, j, normalized=True).coords))
    line = LineString([p for q in reversed(parts) for p in q])
    return line, dist[t]

PLACES = {'Mumbai': (72.8478, 19.0178), 'Lonavala': (73.4075, 18.7500), 'Pune': (73.8545, 18.5214),
          'Karjat': (73.3228, 18.9128), 'Alibag': (72.8765, 18.6498), 'Matheran': (73.2790, 18.9830),
          'Khandala': (73.3770, 18.7590), 'Khopoli': (73.3438, 18.7877), 'Panvel': (73.1222, 18.9895),
          'Pen': (73.0950, 18.7362)}
node = {k: nearest(*v) for k, v in PLACES.items()}
routes = {}
for s, t in [('Mumbai', d) for d in ('Lonavala', 'Pune', 'Karjat', 'Alibag', 'Matheran', 'Khandala', 'Pen')] + \
            [('Lonavala', 'Karjat'), ('Lonavala', 'Pune'), ('Khopoli', 'Lonavala')]:
    line, h = route(node[s], node[t])
    pts = [c for p in line.simplify(2).coords for c in (round(p[0]), round(p[1]))]
    routes[f'{s}-{t}'] = {'km': round(line.length / 100), 'min': round(h * 60), 'pts': pts}
    print(s, t, routes[f'{s}-{t}']['km'], 'km', routes[f'{s}-{t}']['min'], 'min', len(pts)//2, 'pts')

for k, v in layers.items(): print(k, len(v) // 1024, 'KB')
json.dump({'w': round(W), 'h': round(H), 'origin': [X0, Y1], 'scale': [KX, KY], 'layers': layers,
           'routes': routes}, open(OUT, 'w'), separators=(',', ':'))
