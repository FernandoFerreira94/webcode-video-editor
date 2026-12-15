"""Gera as estantes 3D do scenePlace (public/scenes/*.jpg). Roda dentro do Blender 4.5.

Uso:
  python scripts/estantes/baixar.py <pasta>/polyhaven
  CENARIOS_3D=<pasta> blender -b -P scripts/estantes/estantes.py -- public/scenes 1296 320 [cenário ...]
"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
import bpy; from kit import *
WARM=(1,.56,.24); AMBER=(1,.42,.12); NEUTRAL=(1,.86,.72); BLUE=(.06,.28,1); CYAN=(.10,.62,1); PURPLE=(.42,.08,1); PINK=(1,.08,.42)
EARTH=[(.30,.06,.03),(.42,.32,.20),(.05,.08,.06),(.50,.44,.34),(.16,.07,.03),(.03,.035,.04),(.36,.16,.05)]
DARK=[(.02,.025,.035),(.04,.07,.14),(.30,.03,.03),(.45,.42,.38),(.55,.36,.05),(.03,.10,.10),(.10,.10,.11)]
def walnut(): return mat('nogueira',tex='walnut_veneer',scale=1.1,tint=(.62,.50,.42))
def slat(): return mat('ripa',tex='walnut_veneer',scale=1.3,tint=(1.0,.72,.52))
def world(c,s):
    bg=bpy.context.scene.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(*c,1); bg.inputs[1].default_value=s
def strip(x,y,z,w,power,color):
    """Fita de LED: ilumina para baixo e para o fundo, com o perfil visível."""
    area(x,y,z-.004,w,.012,power,color,rot=(-35,0,0))
    box(x,y,z-.004,w,.008,.004,mat('led%s'%(color,),color,emit=5),0)
def slats(x0,x1,y,m,step=.052,w=.030,d=.035):
    x=x0
    while x<x1: box(x,y,-.1,w,d,3.2,m,.002); x+=step
def bulb(x,y,z,power=9):
    """Lâmpada de filamento pendurada no fio."""
    blk=mat('preto',(.01,.01,.01),.4); brass=mat('latao',(.75,.45,.18),.3,1)
    bpy.ops.mesh.primitive_cylinder_add(radius=.0025,depth=2,location=(x,y,z+1.1)); bpy.context.object.data.materials.append(blk)
    bpy.ops.mesh.primitive_cylinder_add(radius=.017,depth=.06,location=(x,y,z+.085)); bpy.context.object.data.materials.append(brass)
    g=bpy.data.materials.get('vidro')
    if not g:
        g=bpy.data.materials.new('vidro'); g.use_nodes=True; n=g.node_tree; out=n.nodes['Material Output']
        a=n.nodes.new('ShaderNodeBsdfTransparent'); a.inputs[0].default_value=(1,.80,.55,1); b=n.nodes.new('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value=.05
        e=n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,.40,.10,1); e.inputs[1].default_value=1.1; ad=n.nodes.new('ShaderNodeAddShader')
        mx=n.nodes.new('ShaderNodeMixShader'); fr=n.nodes.new('ShaderNodeFresnel'); n.links.new(fr.outputs[0],mx.inputs[0]); n.links.new(a.outputs[0],mx.inputs[1]); n.links.new(b.outputs[0],mx.inputs[2])
        n.links.new(mx.outputs[0],ad.inputs[0]); n.links.new(e.outputs[0],ad.inputs[1]); n.links.new(ad.outputs[0],out.inputs[0])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.047,location=(x,y,z)); o=bpy.context.object; o.data.materials.append(g); bpy.ops.object.shade_smooth()
    for v in o.data.vertices:
        if v.co.z>0: k=v.co.z/.047; v.co.z*=1.45; v.co.x*=1-.55*k*k; v.co.y*=1-.55*k*k
    fil=mat('filamento',(1,.55,.18),emit=160)
    for i in range(6):
        a=i*math.pi/3
        bpy.ops.mesh.primitive_cylinder_add(radius=.0012,depth=.07,location=(x+.013*math.cos(a),y+.013*math.sin(a),z+.012),rotation=(.12*math.sin(a),.12*math.cos(a),0)); bpy.context.object.data.materials.append(fil)
    point(x,y,z,power,AMBER,.03)
def frame_pic(x,y,z,w,h,a,b,seed):
    """Quadro com arte abstrata própria (sem imagem de terceiros)."""
    box(x,y,z,w,.02,h,mat('preto',(.01,.01,.01),.4),.002); box(x,y-.0102,z+.02,w-.04,.001,h-.04,mat('arte%s'%(a,),a,.6),0)
    r=random.Random(seed)
    for i in range(4):
        rr=w*.30*(1-i*.22); bpy.ops.mesh.primitive_cylinder_add(radius=rr,depth=.001,location=(x,y-.0112-i*.0006,z+h*.55),rotation=(math.pi/2,0,0),vertices=64)
        bpy.context.object.data.materials.append(mat('arte%s'%((b if i%2==0 else a),),b if i%2==0 else a,.6))

def madeira(key=NEUTRAL, led=WARM, led_p=9, bulb_p=9, fill=60, amb=((.9,.6,.4),.10)):
    w=walnut(); s=slat(); world(*amb)
    box(0,.36,-.2,5,.04,3.6,mat('parede',(.10,.066,.045),.85),0)
    slats(.17,1.5,.31,s)
    X0,X1=-1.5,.13; cx,W=(X0+X1)/2,X1-X0
    for z in (.30,.76,1.22,1.70,2.18): box(cx,.17,z-.036,W,.30,.036,w)
    box(X1+.012,.17,0,.028,.31,2.9,w); box(-.74,.19,0,.028,.26,2.9,w)
    for z in (.76,1.22,1.70,2.18): strip(cx,.27,z-.036,W-.03,led_p,led)
    books(-.72,-.42,.05,1.22,.30,EARTH,3); place('vintage_video_camera',-.30,.13,1.22,h=.21,rot=18)
    place('ceramic_vase_01',-.60,.17,1.70,h=.25); place('carved_wooden_elephant',-.36,.15,1.70,h=.16,rot=-20); books(-.22,.10,.05,1.70,.27,EARTH,8)
    t=pile(-.56,.06,.76,.24,EARTH,5); place('brass_vase_03',-.56,.15,t,h=.16); books(-.40,-.05,.05,.76,.30,EARTH,11)
    books(-.72,-.3,.05,.30,.3,EARTH,12); place('brass_vase_01',-.02,.15,1.22,h=.33)
    place('ceramic_vase_02',-.56,.15,2.18,h=.17); vine(-.56,.10,2.34,11,4,(.45,1.0),.17); books(-.36,-.02,.05,2.18,.27,EARTH,17); area(cx,.1,2.75,W,.05,14,led,(cx,.3,2.2))
    bulb(.50,.10,1.66,bulb_p)
    # planta alta no chão, à direita, na frente do ripado
    place('potted_plant_01',.66,.02,.62,h=.78,rot=40); box(.66,.04,0,.36,.34,.62,w)
    area(.75,.0,2.75,.9,.06,16,led,(.75,.30,.9))
    area(-1.6,-2.2,2.4,1.1,1.1,fill,key,(-.1,.1,1.4))

def ripado(led=WARM, p=1):
    w=walnut(); world((.8,.6,.5),.04)
    box(0,.36,-.2,5,.04,3.6,mat('parede',(.03,.021,.016),.85),0); slats(-1.5,1.5,.31,slat(),.06,.036)
    for x,z,W in ((-.50,1.86,.62),(-.50,1.30,.62),(.52,1.58,.62),(.52,1.02,.62),(-.5,.74,.62)):
        box(x,.17,z-.04,W,.24,.04,w); area(x,.262,z-.045,W-.04,.02,4.5*p,led,(x,.36,z-.6)); box(x,.262,z-.043,W-.04,.008,.004,mat('led%s'%(led,),led,emit=6),0)
    place('marble_bust_01',-.56,.16,1.86,h=.34,rot=20); books(-.40,-.20,.07,1.86,.25,EARTH,2)
    place('potted_plant_02',-.60,.15,1.30,h=.34,rot=30); t=pile(-.34,.08,1.30,.22,EARTH,3,2); place('vintage_video_camera',-.34,.14,t,h=.18,rot=-15)
    books(.24,.50,.07,1.58,.27,EARTH,9); place('brass_vase_01',.64,.15,1.58,h=.36)
    place('mantel_clock_01',.60,.15,1.02,w=.30); place('ceramic_vase_03',.36,.15,1.02,h=.32)
    place('boombox',-.5,.15,.74,w=.46); area(0,.1,2.8,2.4,.06,30*p,led,(0,.3,1)); area(1.5,-2.2,2.3,1,1,34,NEUTRAL,(0,.1,1.4))

def escura(left=BLUE, left2=CYAN, right=NEUTRAL, pl=42, pr=9, back=BLUE, pb=2.2, backr=None, pbr=1.0, troca=False):
    """Nichos pretos com prateleira clara na frente, luz colorida de um lado e neutra do outro."""
    oak=mat('carvalho',tex='oak_veneer_01',scale=1.2,tint=(.85,.72,.60)); blk=mat('nicho',tex='black_oak_veneer',scale=1.2,tint=(.55,.55,.6)); world((.2,.3,.6),.03)
    box(0,.36,-.2,5,.03,3.6,mat('fundo',(.012,.013,.017),.6),0)
    xs=[-1.15,-.69,-.23,.23,.69,1.15]; zs=[.02,.46,.90,1.34,1.78,2.22,2.66]
    for x in xs: box(x,.18,-.1,.03,.33,3.1,blk)
    for z in zs: box(0,.17,z-.034,3,.35,.034,oak)
    for z in zs[2:]:
        for x in (-.46,.46,-.92,.92): area(x,.33,z-.04,.40,.02,pb if x<0 else pbr,back if x<0 else (backr or right),(x,.34,z-.4))
    L,R=-.46,.46
    if not troca:
        frame_pic(L-.06,.24,1.78,.26,.34,(.02,.02,.03),(.55,.05,.04),1); place('horse_statue_01',L+.11,.10,1.78,h=.22,rot=-10)
        place('lion_head',L-.06,.14,1.34,h=.33,rot=18); place('alarm_clock_01',L+.14,.10,1.34,w=.11,rot=-12)
        place('potted_plant_02',R-.02,.15,1.78,h=.36,rot=20); place('marble_bust_01',R-.04,.15,1.34,h=.35,rot=-22)
        place('gaming_console',L,.16,.90,w=.34,rot=8); place('vintage_video_camera',R-.10,.14,.90,h=.24,rot=-15); books(R,R+.2,.04,.90,.31,DARK,4)
        place('mantel_clock_01',L,.14,2.22,w=.34); books(R-.2,R+.1,.04,2.22,.29,DARK,6); place('Television_01',0,.14,1.78,w=.36)
        books(-.2,.18,.04,2.22,.3,DARK,7); place('ceramic_vase_03',-.02,.15,1.34,h=.3); place('boombox',0,.14,.9,w=.38)
        place('chess_set',L,.16,.46,w=.3); books(R-.2,R+.15,.04,.46,.3,DARK,9)
        books(-1.1,-.75,.04,1.34,.3,DARK,12); books(.73,1.05,.04,1.34,.3,DARK,13); books(-1.1,-.75,.04,1.78,.3,DARK,14); books(.73,1.05,.04,1.78,.3,DARK,15); books(.73,1.05,.04,.9,.3,DARK,16)
    else:
        place('Television_01',L,.15,1.78,w=.38,rot=10); place('marble_bust_01',L+.02,.15,1.34,h=.35,rot=22)
        books(R-.2,R-.02,.04,1.78,.30,DARK,21); place('vintage_video_camera',R+.09,.13,1.78,h=.24,rot=-15); place('boombox',R,.15,1.34,w=.39,rot=-6)
        place('potted_plant_02',L,.15,.90,h=.33,rot=60); place('lion_head',R,.15,.90,h=.32,rot=-20)
        place('ceramic_vase_01',L-.08,.15,2.22,h=.3); books(L+.02,L+.2,.04,2.22,.28,DARK,22); place('gaming_console',R,.15,2.22,w=.33,rot=-10)
        frame_pic(0,.24,1.78,.30,.36,(.02,.02,.03),(.3,.05,.5),2); books(-.2,.18,.04,1.34,.3,DARK,23); books(-.2,.18,.04,2.22,.3,DARK,24); books(-.2,.18,.04,.9,.3,DARK,25)
        books(L-.2,L+.1,.04,.46,.3,DARK,26); place('mantel_clock_01',R,.15,.46,w=.34)
        for i,z in enumerate((.9,1.34,1.78)): books(-1.1,-.75,.04,z,.3,DARK,30+i); books(.73,1.05,.04,z,.3,DARK,40+i)
    area(-1.5,-1.3,1.9,.7,1.2,pl,left,(-.4,.2,1.5)); area(-1.0,-1.6,2.6,.4,.4,pl*.22,left2,(-.45,.2,1.6))
    area(1.5,-1.9,2.1,.7,.9,pr,right,(.4,.2,1.4))

SCENES={
 'estante-madeira':(madeira,{},0),
 'estante-madeira-noite':(madeira,dict(key=(.22,.45,1),fill=95,led_p=4.5,bulb_p=12,amb=((.15,.32,.9),.22)),0),
 'ripado-madeira':(ripado,{},0),
 'estante-azul':(escura,dict(pl=75,pr=34),.45),
 'estante-roxa':(escura,dict(left=PURPLE,left2=PINK,right=(.12,.30,1),pl=50,pr=60,back=PINK,pb=1.3,backr=BLUE,pbr=2.4,troca=True),.3),
 'estante-ambar':(escura,dict(left=WARM,left2=NEUTRAL,right=NEUTRAL,pl=34,pr=16,back=WARM,pb=2.4,backr=WARM,pbr=2.4,troca=True),.3),
}
a=sys.argv[sys.argv.index('--')+1:]; out=Path(a[0]).resolve(); W=int(a[1]); n=int(a[2]); out.mkdir(parents=True,exist_ok=True)
for name in a[3:] or SCENES:
    f,kw,ex=SCENES[name]; reset(); f(**kw); camera((0,-2.25,1.30),(0,0,1.47),55); render(out/f'{name}.jpg',W,round(W*16/9),n,ex)
