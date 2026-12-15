"""Peças comuns das estantes: objetos CC0 do Poly Haven, livros, materiais, luz e render."""
import bpy, math, os, random
from pathlib import Path
from mathutils import Vector, Matrix
ROOT = Path(os.environ['CENARIOS_3D'])  # pasta que tem polyhaven/, criada pelo baixar.py
_cache = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _cache.clear()
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    return sc

def model(name):
    """Importa uma vez e devolve (coleção, mínimo, máximo)."""
    if name in _cache: return _cache[name]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'polyhaven'/'models'/name/f'{name}.gltf'))
    new = [o for o in bpy.data.objects if o not in before]
    col = bpy.data.collections.new(name)
    for o in new:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    tmp = bpy.context.scene.collection; tmp.children.link(col)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    tmp.children.unlink(col)
    lo = Vector(min(p[i] for p in pts) for i in range(3)); hi = Vector(max(p[i] for p in pts) for i in range(3))
    _cache[name] = (col, lo, hi)
    return _cache[name]

def place(name, x, y, z, h=None, w=None, rot=0):
    """Apoia o objeto em (x, y, z), com altura h ou largura w em metros; rot em graus."""
    col, lo, hi = model(name)
    s = h/(hi.z-lo.z) if h else w/(hi.x-lo.x) if w else 1
    e = bpy.data.objects.new(name, None); e.instance_type = 'COLLECTION'; e.instance_collection = col
    c = (lo+hi)/2
    e.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(s, 4) @ Matrix.Translation((-c.x, -c.y, -lo.z))
    bpy.context.scene.collection.objects.link(e)
    return e

def mat(name, color=(.5,.5,.5), rough=.5, metal=0, tex=None, scale=1, tint=None, emit=0, rot=0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    if tex:
        co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (scale,)*3; mp.inputs['Rotation'].default_value = (0, rot, 0)
        nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
        # objetos idênticos (ripas, tábuas) não podem repetir o mesmo veio
        info = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineXYZ')
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 7
        nt.links.new(info.outputs['Random'], mul.inputs[0])
        for i in range(3): nt.links.new(mul.outputs[0], cb.inputs[i])
        nt.links.new(cb.outputs[0], mp.inputs['Location'])
        def img(f, data):
            n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(str(ROOT/'polyhaven'/'textures'/tex/f), check_existing=True)
            if data: n.image.colorspace_settings.name = 'Non-Color'
            n.projection = 'BOX'; n.projection_blend = .2
            nt.links.new(mp.outputs[0], n.inputs[0]); return n
        d = img('Diffuse.jpg', False); out = d.outputs[0]
        if tint:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            nt.links.new(out, mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); out = mx.outputs[2]
        nt.links.new(out, b.inputs['Base Color'])
        nt.links.new(img('Rough.jpg', True).outputs[0], b.inputs['Roughness'])
    return m

def box(x, y, z, sx, sy, sz, m, bevel=.002, rot=(0,0,0)):
    """Caixa com centro em (x, y) e base em z."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z+sz/2), rotation=rot)
    o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o

def books(x0, x1, front, z, hmax, palette, seed, lean=True, shelf_depth=.26):
    """Fileira de livros de capa dura, sem título, com a lombada na direção da câmera."""
    r = random.Random(seed); x = x0; page = mat('papel', (.75,.68,.55), .9); gold = mat('dourado', (.8,.55,.25), .35, 1)
    while True:
        t = r.uniform(.018, .042); h = hmax*r.uniform(.78, 1); d = r.uniform(.15, .19)
        if x+t > x1: break
        c = r.choice(palette); m = mat('capa%s' % (c,), c, r.choice((.45,.6,.75)))
        y = front+r.uniform(0, .012)
        tilt = math.radians(-9) if lean and x+t+.05 > x1 else 0
        parts = [box(x+t/2, y+.0015, z, t, .003, h, m, .001), box(x+.0015, y+d/2, z, .003, d, h, m, .0008),
                 box(x+t-.0015, y+d/2, z, .003, d, h, m, .0008), box(x+t/2, y+d/2, z+.003, t-.006, d-.008, h-.007, page, 0)]
        if r.random() < .6:
            for f in (.12, .8): parts.append(box(x+t/2, y-.0002, z+h*f, t*.96, .001, .003 if r.random()<.5 else .008, gold, 0))
        if tilt:
            p = Matrix.Translation((x+t, 0, z)) @ Matrix.Rotation(tilt, 4, 'Y') @ Matrix.Translation((-x-t, 0, -z))
            bpy.context.view_layer.update()
            for o in parts: o.matrix_world = p @ o.matrix_world
        x += t+r.uniform(.0005, .002)

def pile(x, front, z, w, palette, seed, n=3):
    r = random.Random(seed); page = mat('papel', (.75,.68,.55), .9)
    for _ in range(n):
        t = r.uniform(.022, .036); c = r.choice(palette); m = mat('capa%s' % (c,), c, .6); ww = w*r.uniform(.85, 1); a = (0,0,math.radians(r.uniform(-5,5)))
        box(x, front+.09, z, ww, .17, .003, m, .0008, a); box(x, front+.09, z+t-.003, ww, .17, .003, m, .0008, a)
        box(x, front+.006, z, ww, .003, t, m, .0008, a); box(x, front+.092, z+.003, ww-.008, .16, t-.006, page, 0, a)
        z += t
    return z

def vine(x, y, z, strands, seed, length=(.5, 1.0), spread=.16):
    """Jiboia pendente: ramos que caem da borda e folhas em coração."""
    r = random.Random(seed)
    stem = mat('ramo', (.10,.16,.04), .6)
    greens = [mat(f'folha{i}', c, .38) for i, c in enumerate(((.035,.12,.02),(.06,.18,.03),(.11,.26,.05)))]
    if 'folha' not in bpy.data.meshes:
        out = [(0,0),(.22,-.12),(.42,.02),(.46,.28),(.34,.6),(.15,.88),(0,1.05),(-.15,.88),(-.34,.6),(-.46,.28),(-.42,.02),(-.22,-.12)]
        mid = [(0,.0,0),(0,.35,0),(0,.7,0)]
        v = [(a, b, .16*abs(a)-.28*b*b) for a, b in out]+[(0,b,-.28*b*b-.02) for _, b, _ in mid]
        f = [(0,1,12),(1,2,13,12),(2,3,13),(3,4,14,13),(4,5,14),(5,6,14),(6,7,14),(7,8,14),(8,9,13,14),(9,10,13),(10,11,12,13),(11,0,12)]
        for g in range(3):
            me = bpy.data.meshes.new('folha' if g == 0 else f'folha_{g}'); me.from_pydata(v, [], f); me.materials.append(greens[g])
            for p in me.polygons: p.use_smooth = True
    meshes = [bpy.data.meshes['folha'], bpy.data.meshes['folha_1'], bpy.data.meshes['folha_2']]
    for _ in range(strands):
        L = r.uniform(*length); n = int(L/.022); px, py, pz = x+r.uniform(-.05,.05), y+r.uniform(-.04,.04), z
        dx = r.uniform(-1,1)*spread; pts = []; ph = r.uniform(0,6)
        for i in range(n):
            t = i/n; s = i*.022
            out_ = min(1, s/.14)
            pts.append(Vector((px+dx*(out_*.6+t*.4)+.012*math.sin(s*14+ph), py-.13*out_+.01*math.sin(s*11+ph), pz+.05*math.sin(min(1,s/.14)*math.pi)-max(0, s-.10))))
        cu = bpy.data.curves.new('ramo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0018; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for p, q in zip(sp.points, pts): p.co = (*q, 1)
        cu.materials.append(stem); bpy.context.scene.collection.objects.link(bpy.data.objects.new('ramo', cu))
        for i, p in enumerate(pts):
            for _ in range(2 if r.random() < .45 else 1):
                o = bpy.data.objects.new('folha', r.choice(meshes)); size = r.uniform(.032, .062)*(1-.35*i/len(pts))
                side = r.uniform(-1.3, 1.3)
                o.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(side+math.pi, 4, 'Z') @ Matrix.Rotation(math.radians(r.uniform(-75,-25)), 4, 'X') @ Matrix.Rotation(r.uniform(-.4,.4), 4, 'Y') @ Matrix.Scale(size, 4)
                bpy.context.scene.collection.objects.link(o)

def area(x, y, z, sx, sy, power, color, target=None, rot=(0,0,0)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = power; l.color = color
    o = bpy.data.objects.new('a', l); o.location = (x, y, z)
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z', 'Y').to_euler() if target else [math.radians(a) for a in rot]
    o.visible_camera = False
    bpy.context.scene.collection.objects.link(o); return o

def point(x, y, z, power, color, radius=.03):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = power; l.color = color; l.shadow_soft_size = radius
    o = bpy.data.objects.new('p', l); o.location = (x, y, z); o.visible_camera = False; bpy.context.scene.collection.objects.link(o); return o

def camera(loc, target, vfov):
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(vfov)
    o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o

def render(path, w, h, samples, exposure=0):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'HIP'; p.get_devices()
    for d in p.devices: d.use = d.type == 'HIP'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_adaptive_sampling = True; sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.sample_clamp_indirect = 6; sc.cycles.max_bounces = 8
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = exposure
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
    sc.render.filepath = str(path); bpy.ops.render.render(write_still=True)
