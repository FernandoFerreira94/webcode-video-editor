"""Baixa do Poly Haven (CC0) os objetos e texturas das estantes 3D. Uso: python baixar.py <pasta>/polyhaven"""
import json,sys,urllib.request,hashlib
from pathlib import Path
out=Path(sys.argv[1])
MODELS="book_encyclopedia_set_01 potted_plant_01 potted_plant_02 potted_plant_04 Camera_01 vintage_video_camera gamepad gaming_console Television_01 marble_bust_01 horse_statue_01 lion_head concrete_cat_statue ceramic_vase_01 ceramic_vase_02 ceramic_vase_03 brass_vase_01 brass_vase_03 mantel_clock_01 alarm_clock_01 boombox desk_lamp_arm_01 chess_set cassette_player standing_picture_frame_01 carved_wooden_elephant wooden_bowl_01".split()
TEX="walnut_veneer oak_veneer_01 black_oak_veneer".split()
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(r,timeout=120).read()
tot=0
def save(p,f):
    global tot
    p=p.resolve()
    assert out.resolve() in p.parents,p
    if p.exists() and p.stat().st_size==f['size']: return
    d=get(f['url']); assert hashlib.md5(d).hexdigest()==f['md5'],p
    p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(d); tot+=len(d)
for k in MODELS:
    j=json.loads(get(f'https://api.polyhaven.com/files/{k}'))
    g=j['gltf']['1k']['gltf']
    save(out/'models'/k/(k+'.gltf'),g)
    for rel,f in g['include'].items(): save(out/'models'/k/rel,f)
    print(k,tot//2**20,'MB',flush=True)
for k in TEX:
    j=json.loads(get(f'https://api.polyhaven.com/files/{k}'))
    for m in ('Diffuse','Rough','nor_gl'):
        if m in j: save(out/'textures'/k/(m+'.jpg'),j[m]['2k']['jpg'])
    print(k,tot//2**20,'MB',flush=True)
