# Run with Malek - all playable characters, stylized, built procedurally in Blender.
# Usage: blender -b --factory-startup -P chars.py -- <out_dir> <mode> [chars|skins|id]
# sheet = lineup, turn = three poses of one id, proof = fast preview, export = Draco GLBs.
# talk malek = four transparent WebP frames for the checkpoint speech control.
# render/quick retain the original neutral studio setup. No mode writes to index.html.
# Blender Z-up, characters face -Y. Joint heights match the game rig (gc):
#   pelvis .66, torso .72, head 1.22, shoulders (+-.27, 1.12), elbows .87, hips (+-.11, .62), knees .34
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree


argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else os.getcwd())
MODE = argv[1] if len(argv) > 1 else ''
ONLY = argv[2] if len(argv) > 2 else None
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
K = 1 / 0.5749            # metaball radius -> surface radius at stiffness 2 (calibrated)
STIFF = {1.: 1 / .3956, 1.5: 1 / .5130, 2.: K, 3.: 1 / .6443}
P = math.pi

# ---------------- characters (Character Sheet 02) ----------------
CHARS = [
    dict(id='malek', name='Malek', skin=0xf7ab72, hair=0x411d14, hairStyle='curly', top=0x104ce5, topDark=0x172f78,
         accent=0xf4f4f4, shirt=0xf7f7f7, hood=0xd5dae4, jacket='varsity', legs='shorts', pants=0x253051,
         shoeAccent=0x1f5fd0, bag=0x164cd6, letter=0xf6c21b, headphones=True, build=1.),
    dict(id='neso', name='Neso', skin=0xf7ab72, head='hijab', headColor=0xfc578d, sunglasses=True, top=0xff4989, topDark=0xd9608f,
         accent=0xffb3cf, jacket='hoodie', legs='jeans', pants=0x5b80b8, shoeAccent=0xf06ea0, bag=0xe0508a, lashes=True, build=.95),
    dict(id='yousef', name='Yousef', skin=0xf4a46a, hair=0x2b1a10, hairStyle='short', head='capBack', headColor=0xffac00,
         top=0xffc21a, topDark=0xe0a40c, accent=0xffd64d, jacket='hoodie', legs='cargo', pants=0x2f3540, shoeAccent=0xffaf12,
         bag=0x1f3c8a, build=1.22, chubby=True),
    dict(id='laila', name='Laila', skin=0xf7ab72, hair=0x5a3418, hairStyle='long', head='cap', headColor=0x7813de,
         top=0x9630ee, topDark=0x7d4fcc, accent=0xbfa2f2, shirt=0xffffff, jacket='open', legs='cargo', pants=0x4b3f6b,
         shoeAccent=0x8b4fe0, bag=0x8a4fd8, lashes=True, build=.95),
    dict(id='aser', name='Aser', skin=0xf7ab72, hair=0x3b2314, hairStyle='curly', glasses=True, top=0x4fbc1b, topDark=0x2f8a36,
         accent=0x62cc66, jacket='hoodie', legs='pants', pants=0x2e3440, shoeAccent=0x3fa945, bag=0x2f7d36, tablet=True, build=.97),
    dict(id='salma', name='Salma', skin=0xf7ab72, head='hijab', headColor=0xf6f6f6, top=0x006eff, topDark=0x2358b0,
         accent=0x6c9ff0, shirt=0xffffff, jacket='open', legs='jeans', pants=0x405599, shoeAccent=0xc8ccd6, bag=0x1f3c8a,
         books=True, lashes=True, build=.95),
]

MAL = dict(skin=0xf7ab72, hair=0x482019, hairStyle='curly', build=1.)
SKINS = [
    dict(MAL, id='explorer', name='Explorer Malek', hairStyle='curlyUnder', head='safari', headColor=0xd8be84, headAccent=0x6b4423,
         top=0x9c7d45, topDark=0x7a5f30, accent=0xb08f52, shirt=0xe9dcb8, sleeve=0xe9dcb8, shortSleeves=True, jacket='vest',
         legs='shorts', pants=0x8a6d3b, feet='boot', shoes=0x6b4423, shoeAccent=0x4a2e17, bag=0x7a5630),
    dict(MAL, id='pharaoh', name='Pharaoh Malek', hairStyle=None, head='nemes', headColor=0xe8b923, headAccent=0x1f4fb5,
         top=0xf5f0e0, topDark=0xe0d7bd, accent=0xe8b923, shortSleeves=True, jacket='tee', collar=True, legs='kilt', pants=0xf5f0e0,
         feet='sandal', shoes=0xc9992e, shoeAccent=0xe8b923, bag=None),
    dict(MAL, id='football', name='Football Malek', top=0xd92b2b, topDark=0xb01f1f, accent=0xffffff, shortSleeves=True, jacket='jersey',
         legs='shorts', pants=0xffffff, socks=0xd92b2b, feet='cleat', shoes=0x1d1d1d, shoeAccent=0xffffff, bag=None, number='10'),
    dict(MAL, id='space', name='Space Malek', head='helmet', top=0xf2f4f8, topDark=0xd4d8e2, accent=0x2f6fe0, jacket='suit',
         legs='pants', pants=0xeef0f6, feet='boot', shoes=0xc8ccd6, shoeAccent=0x2f6fe0, bag=0xd0d4dc, gloves=0xf2f4f8, patch=0xe03a3a, build=1.05),
    dict(MAL, id='winter', name='Winter Malek', hairStyle='curlyUnder', head='beanie', headColor=0x2e6be0, headAccent=0xffffff, goggles=True,
         top=0x2e6be0, topDark=0x1947ac, accent=0x86b3ff, jacket='puffer', legs='pants', pants=0x283246, feet='boot', shoes=0xf2f2f2,
         shoeAccent=0x2e6be0, bag=0xf2b71b, gloves=0x1f3c8a, build=1.1),
    dict(MAL, id='festivalSkin', name='Festival Malek', top=0x8a3fc0, topDark=0x6d2f9a, accent=0xf2c21b, shirt=0xf2c21b, jacket='festival',
         legs='shorts', pants=0x3a2a55, shoeAccent=0xd92b2b, bag=0xd92b2b, lantern=True),
]
ALL = CHARS + SKINS
def pick(only):
    if only == 'skins': return SKINS
    if not only or only == 'chars': return CHARS
    return [c for c in ALL if c['id'] == only]

def lin(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

MATS = {}
KINDS = dict(skin=dict(rough=.45, sss=.09), fabric=dict(rough=.55, sheen=.09), hair=dict(rough=.447, sheen=.015, coat=.037),
             plastic=dict(rough=.33, coat=.23), rubber=dict(rough=.6), glossy=dict(rough=.1, coat=1.), glow=dict(rough=.1, emit=3.),
             matte=dict(rough=.7))
def M(kind, hexc, **over):
    key = f'{kind}_{hexc:06x}' + ''.join(f'_{k}{v}' for k, v in over.items())
    if key in MATS: return MATS[key]
    p = {**KINDS[kind], **over}
    m = bpy.data.materials.new(key); m.use_nodes = True
    I = m.node_tree.nodes['Principled BSDF'].inputs
    I['Base Color'].default_value = (*lin(hexc), 1); I['Roughness'].default_value = p.get('rough', .6)
    if p.get('sss'): I['Subsurface Weight'].default_value = p['sss']; I['Subsurface Radius'].default_value = (1., .4, .25); I['Subsurface Scale'].default_value = .02
    if p.get('sheen'): I['Sheen Weight'].default_value = p['sheen']; I['Sheen Roughness'].default_value = .5
    if p.get('coat'): I['Coat Weight'].default_value = p['coat']; I['Coat Roughness'].default_value = .15
    if p.get('emit'): I['Emission Color'].default_value = (*lin(hexc), 1); I['Emission Strength'].default_value = p['emit']
    if p.get('alpha'): I['Alpha'].default_value = p['alpha']
    MATS[key] = m; return m

def darker(h, k):
    return (min(255, int(((h >> 16) & 255) * k)) << 16) | (min(255, int(((h >> 8) & 255) * k)) << 8) | min(255, int((h & 255) * k))

# ---------------- geometry helpers ----------------
PARTS = []
def link(ob, bone):
    SC.collection.objects.link(ob); ob['bone'] = bone; PARTS.append(ob); return ob
def smooth(me):
    for p in me.polygons: p.use_smooth = True
def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    name, bone, mats, mw = ob.name, ob.get('bone'), [s.material for s in ob.material_slots], ob.matrix_world.copy()
    if ob in PARTS: PARTS.remove(ob)
    bpy.data.objects.remove(ob)
    me.materials.clear()
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); o.matrix_world = mw; smooth(me)
    return link(o, bone)
def meta(name, bone, material, elems, res=.007):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = .6
    ob = bpy.data.objects.new(name, mb)
    for e in elems:
        el = mb.elements.new(); el.type = e.get('t', 'BALL'); el.co = e['co']
        s = e.get('s', 2.); el.stiffness = s; el.radius = e['r'] * STIFF.get(s, K)
        if 'size' in e: el.size_x, el.size_y, el.size_z = e['size']
        if 'rot' in e: el.rotation = Euler(e['rot']).to_quaternion()
        if e.get('neg'): el.use_negative = True
    ob.data.materials.append(material); link(ob, bone)
    return bake(ob)
def prim(kind, name, bone, material, loc, scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    if kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=kw.get('R', 1), minor_radius=kw.get('r', .2), major_segments=24, minor_segments=8)
        t = bpy.context.active_object; t.name = name; t.location, t.scale, t.rotation_euler = loc, scale, rot
        for c in list(t.users_collection): c.objects.unlink(t)
        t.data.materials.append(material); smooth(t.data); return link(t, bone)
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    if kind == 'sphere': bmesh.ops.create_uvsphere(bm, u_segments=kw.get('u', 20), v_segments=kw.get('v', 12), radius=1)
    elif kind == 'cyl': bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get('seg', 32), radius1=1, radius2=kw.get('top', 1), depth=1)
    elif kind == 'cube': bmesh.ops.create_cube(bm, size=1)
    bm.to_mesh(me); bm.free(); smooth(me); me.materials.append(material)
    ob = bpy.data.objects.new(name, me); ob.location, ob.scale, ob.rotation_euler = loc, scale, rot
    link(ob, bone)
    if kw.get('bevel'):
        b = ob.modifiers.new('bev', 'BEVEL'); b.width = kw['bevel']; b.segments = 3; b.limit_method = 'NONE'
        b.harden_normals = True
        ob = bake(ob)
    return ob
def tube(name, bone, material, pts, r, radii=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 1; cu.resolution_u = 4
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
        bp.co = p; bp.radius = radii[i] if radii else 1.; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new(name, cu); cu.materials.append(material); link(ob, bone)
    return bake(ob)
def cap(name, bone, material, loc, radius, angle, axis, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=36, radius=radius)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z / radius < math.cos(angle) - 1e-4], context='VERTS')
    q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=q.to_matrix())
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); smooth(me); me.materials.append(material)
    ob = bpy.data.objects.new(name, me); ob.location = loc; ob.scale = scale
    return link(ob, bone)
def boolean(target, cutter):
    m = target.modifiers.new('bool', 'BOOLEAN'); m.object = cutter; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    nb = bake(target)
    if cutter in PARTS: PARTS.remove(cutter)
    bpy.data.objects.remove(cutter)
    return nb

# =====================================================================
GB = dict(malek=1., neso=.95, yousef=1.28, laila=.95, aser=.97, salma=.95, explorer=1., pharaoh=1., football=1., space=1.05, winter=1.1, festivalSkin=1.)   # game rig build factor (Eg[...].build)

# Surface patches are sampled at game resolution. The facial colours travel with
# the mesh (COLOR_0) so the cheek tint needs neither UVs nor a texture download.
def patch(name, bone, mat, cols, rows, point, wrap=False, tint=None):
    width = cols if wrap else cols + 1
    verts, faces, colors = [], [], []
    for j in range(rows + 1):
        v = j / rows
        for i in range(width):
            u = i / cols
            p = point(u, v)
            verts.append(p)
            if tint: colors.append((*tint(p), 1.))
            if j and i < cols:
                a = (j-1)*width + i
                b = (j-1)*width + (i+1) % width
                faces.append((a, b, b+width, a+width))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces); me.update(); smooth(me)
    if tint:
        attr = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for value, color in zip(attr.data, colors): value.color = color
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me), bone)

def stamp(text, bone, mat, at, size, angle=0):
    cu = bpy.data.curves.new(text, 'FONT')
    cu.body = text; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = .002; cu.offset = .003
    ob = bpy.data.objects.new('badge', cu)
    ob.location = at; ob.rotation_euler = (P/2, 0, angle)
    cu.materials.append(mat); link(ob, bone)
    return bake(ob)

def face(ch, brow, ink):
    skin = lin(ch['skin'])
    wide, lashes = ch.get('chubby'), ch.get('lashes')
    width = .334 if wide else .298 if lashes else .307
    zmid, height = 1.554, .312
    def bell(x, z, w, h):
        return math.exp(-((x/w)**2 + (z/h)**2))
    def radii(z):
        f = (z-zmid)/height
        r = math.sqrt(max(.000001, 1-f*f))
        return width*r*(1 + .048*math.exp(-((f+.44)/.25)**2)), .291*r
    def sculpt(x, z):
        cheeks = (.037 if wide else .021)*bell(abs(x)-.152,z-1.433,.087,.065)
        nose = .046*bell(x,z-1.456,.040,.029) + .012*bell(x,z-1.488,.027,.063)
        return nose + cheeks + .048*bell(x,z-1.343,.15,.108)
    def surf(x,z):
        rx,ry = radii(z)
        return .006-ry*math.sqrt(max(0, 1-(x/rx)**2))-sculpt(x,z)
    def head(u,v):
        t = 2*P*(u-.5)
        z = zmid+height*math.sin((v-.5)*P)
        rx,ry = radii(z)
        x = rx*math.sin(t)
        return (x,.006-ry*math.cos(t)-(sculpt(x,z) if math.cos(t)>0 else 0),z)
    def blush(p):
        x,y,z = p
        if y >= 0: return skin
        a = .56*bell(abs(x)-.159,z-1.438,.069,.045) + .58*bell(x,z-1.457,.039,.024)
        a += .28*bell(abs(x)-.115,z-1.56,.083,.055)
        return tuple(s*(1-a) + t*a for s,t in zip(skin,lin(0xf75b43)))
    skinmat = M('skin',0xffffff)
    if not skinmat.node_tree.nodes.get('Blush'):
        vc = skinmat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.name = 'Blush'; vc.layer_name = 'Color'
        skinmat.node_tree.links.new(vc.outputs[0], skinmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    patch('portrait','head',skinmat,80,44,head,True,blush)
    if ch.get('head') != 'hijab':
        for s in (-1,1):
            prim('sphere','ear','head',M('skin',ch['skin']),(s*.975*width,-.022,1.469),(.058,.05,.077))
            prim('sphere','earIn','head',M('skin',0xe47850),(s*1.019*width,-.057,1.471),(.034,.021,.048))
            prim('sphere','lobe','head',M('skin',ch['skin']),(s*width,-.07,1.45),(.021,.015,.025))
    def line(name,mat,xz,r,thick,depth=.006):
        tube(name,'head',mat,[(x,surf(x,z)-depth,z) for x,z in xz],r,thick)
    for s in (-1,1):
        # Oval eye whites follow the cheek rather than crossing the face.
        cx,cz = s*.118, 1.533 if wide else 1.537
        rx,rz = .08, .05 if wide else .065
        def eye_y(x,z):
            q = ((x-cx)/rx)**2 + ((z-cz)/rz)**2
            return surf(x,z)-.005-.021*max(0,1-q)
        def oval(name,mat,x0,z0,dx,dz,off):
            def disk(u,v):
                t = -2*P*u
                x,z = x0+dx*v*math.cos(t),z0+dz*v*math.sin(t)
                return (x,eye_y(x,z)-off,z)
            patch(name,'head',mat,32,5,disk,True)
        oval('white',M('matte',0xfff9ec),cx,cz,rx,rz,0)
        ix,iz = cx-s*.006,cz+.003
        iris = .045 if wide else .059
        oval('limbus',M('matte',0x2a1010),ix,iz,iris*.92,iris,.0025)
        oval('iris',M('plastic',0x934415,coat=.08),ix,iz-.003,iris*.79,iris*.87,.004)
        oval('pupil',M('glossy',0x150a10,coat=.1,rough=.26),ix,iz+.006,iris*.69,iris*.75,.006)
        for dx,dz,r in ((-.018,.024,.012),(.020,-.018,.005)):
            prim('sphere','spark','head',M('glow',0xfffafa,emit=.8),(ix+dx,eye_y(ix+dx,iz+dz)-.009,iz+dz),(r,.005,r),u=12,v=8)
        arc = [(cx+s*rx*math.cos(t),cz+rz*math.sin(t)) for t in (3.17,2.5,1.86,1.23,.58,-.04)]
        line('liner',ink,arc,.009 if lashes else .007,[.18,.62,1,1,.91,.18])
        if lashes:
            line('lash',ink,[arc[-3],arc[-2],(s*.218,cz+.051)],.008,[.5,1,.08])
        dz = -.019 if wide else -.009 if lashes else .008 if s==1 else 0
        line('brow',brow,[(s*x,z+dz) for x,z in ((.048,1.644),(.081,1.667),(.136,1.668),(.191,1.642))],
             .013 if lashes else .018, [.58,1,.84,.09],.008)
        line('nostril',M('skin',0xb35332),[(s*.011,1.434),(s*.025,1.435),(s*.033,1.44)],.0026,[.1,1,.12],.002)
    # One curved smiling mouth with a continuous row of teeth and a tongue.
    w = .129 if wide else .094 if ch['id']=='salma' else .115
    gape = .043 if ch['id']=='salma' else .073 if wide else .064
    if MODE == 'talk':
        w, gape = mouth_pose
    def lip(t):
        return 1.398 + .017*t*t + (.006*t if ch['id'] in ('malek','laila') else 0)
    def ribbon(name,color,f,g,offset,lim=1):
        def mesh(u,v):
            t = lim*(2*u-1); x = t*w
            z = lip(t) - (1-t*t)*(g(t)*(1-v)+f(t)*v)
            return (x,surf(x,z)-offset,z)
        patch(name,'head',M('matte',color),24,4,mesh)
    ribbon('smile',0x4a1120,lambda t:0,lambda t:gape,.004)
    if gape > .02:
        ribbon('teeth',0xfffbec,lambda t:.002,lambda t:.002+gape*.34,.006,.9)
        ribbon('tongue',0xff5c61,lambda t:gape*(.72+.73*t*t),lambda t:gape*.98,.006,.58)
    for s in (-1,1):
        line('dimple',M('skin',0xac452f),[(s*(w-.012),lip(s)-.002),(s*w,lip(s)),(s*(w+.008),lip(s)-.006)],.004,[.1,.9,.12],.004)
    return surf

def build(ch):
    b = ch['build']; bw = min(b, 1.15); gb = GB[ch['id']]
    rng = random.Random(ch['id'])
    SK = M('skin', ch['skin'])
    TOP = M('fabric', ch['top']); TOPD = M('fabric', ch['topDark']); ACC = M('fabric', ch['accent'])
    PANTS = M('fabric', ch['pants']); PANTSD = M('fabric', darker(ch['pants'], .78))
    WHITE = M('fabric', 0xf7f7f7); DARK = M('matte', 0x1e1008)
    HAIR = M('hair', ch.get('hair', 0x2b1a10)); BROW = M('matte', darker(ch.get('hair', 0x3a2010), .75))
    hijab = ch.get('head') == 'hijab'

    # ======================= HEAD =======================
    HC = Vector((0, 0, 1.54))
    surf = face(ch, BROW, DARK)
    if ch.get('glasses'):
        FR = M('plastic', 0x1d1d1d)
        for s in (-1, 1):
            c = Vector((s * .112, -.345, 1.54))
            prim('torus', 'lens', 'head', FR, c, (1, 1, 1), (P / 2, 0, 0), R=.098, r=.011)
            tube('temple', 'head', FR, [c + Vector((s * .085, 0, .01)), Vector((s * .27, -.15, 1.56)), Vector((s * .3, .02, 1.5))], .008)
        tube('bridge', 'head', FR, [Vector((-.03, -.344, 1.555)), Vector((0, -.353, 1.565)), Vector((.03, -.344, 1.555))], .009)

    # ======================= HAIR / HEADWEAR =======================
    hs, hw = ch.get('hairStyle'), ch.get('head')
    if hs:
        # A continuous hairline follows the temples. Layer sculpted locks over it.
        def scalp(u,v):
            t = 2*P*u
            end = 1.665 - .653*math.cos(t) - .12*math.cos(2*t)
            a = end*(1-v)
            return (.322*math.sin(a)*math.sin(t),.024-.312*math.sin(a)*math.cos(t),1.546+(.33 if hw else .35)*math.cos(a))
        patch('scalp','head',HAIR,36,12,scalp,True)
    if hs in ('curly','curlyUnder','short','long'):
        base = ch['hair']
        shades = [M('hair', darker(base,k)) for k in (.78,1,1.17)]
        def lock(pts,r,shade=1,shape=(.55,1,.75,.04)):
            tube('lock','head',shades[shade],pts,r,shape)
        if hs=='curly':
            for i in range(7):
                a = (i-3)*.406
                dx,dy = math.sin(a),math.cos(a)
                lock([(dx*r,.022+dy*r,z) for r,z in ((.22,1.56),(.292,1.487),(.298,1.405),(.245,1.347))],.074,i%2)
            prim('sphere','crownFill','head',HAIR,(0,.02,1.809),(.267,.233,.156))
            # Broken spacing at the crown and a side part leave both brows visible.
            for j,(z,r,n) in enumerate(((1.54,.279,7),(1.68,.28,9),(1.81,.212,9))):
                for i in range(n):
                    a = (i/(n-1)-.5)*(3.05+j*.44)
                    def p(radius,d,h):
                        return (radius*math.sin(a+d),.025+radius*math.cos(a+d),h)
                    k = (-1 if (i+j)%2 else 1)
                    lock([p(r-.07,-.24*k,z+.075),p(r+.027,0,z+.018),p(r+.061,.16*k,z-.036),
                          p(r+.085,.34*k,z-.034+rng.uniform(-.042,.025))],.092-j*.004,(j+i)%3)
            for s in (-1,1):
                lock([(s*.21,-.08,1.81),(s*.282,-.105,1.74),(s*.319,-.075,1.63),(s*.295,-.067,1.521)],.068,0)
                lock([(s*.16,-.1,1.83),(s*.283,-.101,1.817),(s*.34,-.06,1.759),(s*.416,-.01,1.805)],.078,1)
                lock([(s*.21,-.1,1.86),(s*.23,-.204,1.787),(s*.26,-.175,1.709),(s*.315,-.111,1.67)],.058,2)
            # Forelock, quiff and high points. Each ends in a turned tip.
            lock([(.13,-.05,1.84),(.004,-.126,1.921),(-.13,-.127,1.937),(-.225,-.082,2.017)],.10)
            lock([(.117,-.162,1.798),(.126,-.19,1.90),(.065,-.137,1.995),(.018,-.078,2.058)],.09,2)
            lock([(.156,-.07,1.81),(.201,-.03,1.893),(.206,.021,1.978),(.169,.03,2.033)],.075)
            lock([(.115,-.155,1.815),(-.004,-.236,1.851),(-.171,-.196,1.824),(-.316,-.103,1.925)],.102,2)
            lock([(.074,-.212,1.819),(-.044,-.266,1.797),(-.167,-.245,1.738),(-.307,-.185,1.757)],.081)
            lock([(.09,-.181,1.773),(.044,-.26,1.8),(-.012,-.295,1.741),(.026,-.309,1.666)],.064,2)
            lock([(.122,-.18,1.807),(.203,-.204,1.833),(.28,-.172,1.802),(.336,-.132,1.743)],.061)
        elif hs=='long':
            for k in range(14):
                a=-1.94 + k*3.88/13
                dx,dy=math.sin(a),math.cos(a)
                pts=[]
                for j,(r,z) in enumerate(((.254,1.681),(.342,1.531),(.38,1.39),(.347,1.257),(.398,1.104),(.36,.953),(.418,.924))):
                    drift = .042*math.sin(k*.87+j*2.7)
                    pts.append((dx*r+dy*drift,.036+dy*r-dx*drift,z+.04*math.sin(k)))
                lock(pts,.087,k%3,(.7,1,.98,.98,.9,.7,.03))
        if hs not in ('curly','long') and hw!='beanie':
            for s in (-1,1):
                lock([(s*.19,-.083,1.757),(s*.259,-.146,1.693),(s*.296,-.122,1.61),(s*.282,-.1,1.508)],.052)
            if hs=='short':
                lock([(-.13,-.212,1.723),(-.07,-.213,1.731),(.013,-.225,1.761),(.089,-.214,1.781)],.058)
            else:
                lock([(.129,-.208,1.714),(.02,-.245,1.69),(-.11,-.256,1.683),(-.218,-.205,1.726)],.045)

    if hw in ('cap','capBack'):
        CAPM = M('fabric',ch['headColor'])
        E = M('fabric',darker(ch['headColor'],.82))
        def panel(a,t,offset=0):
            r = (.366+offset)*math.sin(t)
            y = .018-r*math.cos(a)
            return (r*math.sin(a),y,1.656+.318*math.cos(t)-.24*y)
        patch('cap','head',CAPM,40,12,lambda u,v:panel(u*P*2,(1-v)*P/2),True)
        for k in range(6):
            tube('seam','head',E,[panel(k*P/3,.1+i*.24,.002) for i in range(7)],.003)
        prim('sphere','capButton','head',CAPM,(0,.015,1.976),(.031,.031,.016))
        prim('torus','rim','head',CAPM,(0,.018,1.653),(1,1.03,1),(-.234,0,0),R=.361,r=.012)
        if hw=='cap':
            prim('sphere','brim','head',CAPM,(0,-.327,1.742),(.287,.205,.024),(.013,0,0))
            prim('sphere','underside','head',E,(0,-.327,1.735),(.284,.202,.021))
            prim('sphere','emblem','head',M('plastic',0xffc030),(0,-.325,1.849),(.054,.019,.052))
        else:
            prim('sphere','brim','head',CAPM,(0,.35,1.537),(.269,.199,.024),(-.31,0,0))
            prim('sphere','opening','head',HAIR,(0,-.329,1.774),(.12,.019,.072))
            tube('snap','head',CAPM,[(-.123,-.337,1.74),(0,-.36,1.74),(.123,-.337,1.74)],.017)
            for i in range(5):
                prim('sphere','snapHole','head',E,((i-2)*.028,-.376+.002*abs(i-2),1.741),(.006,)*3,u=8,v=6)

    if hw == 'safari':
        HT = M('fabric', ch['headColor']); BD = M('fabric', ch['headAccent'])
        cap('hatDome', 'head', HT, HC + Vector((0, .02, .1)), .345, math.radians(94), (0, .15, 1), (1, 1, .86))
        prim('sphere','hatBrim','head',HT,(0,.02,1.72),(.52,.52,.022),(-.1,0,0),u=36,v=10)
        prim('torus', 'hatBand', 'head', BD, (0, .02, 1.76), (1, 1, 1), (-.1, 0, 0), R=.33, r=.03)
    if hw == 'beanie':
        BN = M('fabric', ch['headColor']); RW = M('fabric', ch['headAccent'])
        cap('beanie', 'head', BN, HC + Vector((0, .03, .07)), .355, math.radians(95), (0, .25, 1), (1, 1, 1.04))
        prim('torus', 'beanieRim', 'head', RW, (0, .05, 1.6), (1, 1, 1), (-.25, 0, 0), R=.345, r=.05)
        prim('sphere', 'pom', 'head', RW, (0, .12, 1.98), (.085,) * 3)
        if ch.get('goggles'):
            prim('torus', 'gogStrap', 'head', M('matte', 0x1d2433), (0, .05, 1.7), (1, 1, 1), (-.25, 0, 0), R=.36, r=.017)
            for s in (-1, 1):
                rot = (P / 2 - .4, 0, 0)
                prim('torus', 'gogFrame', 'head', M('plastic', 0x1d2433), (s * .09, -.31, 1.77), (1, 1, 1), rot, R=.065, r=.018)
                prim('cyl', 'gogLens', 'head', M('glossy', 0x7fd0ff), (s * .09, -.31, 1.77), (.064, .064, .012), rot)
    if hw=='helmet':
        # Open face with a solid shell and padded ring. No blended glass over
        # the face, which would obscure the eyes against bright skies.
        shell = M('plastic',0xf2f5ff)
        cap('casque','head',shell,(0,.015,1.611),.47,1.73,(0,1,0),(1,1,1.035))
        for r,t,m,y in ((.443,.046,shell,-.058),(.416,.023,TOPD,-.094),(.39,.017,ACC,-.098)):
            prim('torus','seal','head',m,(0,y,1.612),(1,1.036,1),(P/2,0,0),R=r,r=t)
        for s in (-1,1):
            prim('cyl','radio','head',ACC,(s*.465,0,1.592),(.106,.106,.074),(0,P/2,0))
            prim('cyl','disc','head',shell,(s*.5,0,1.592),(.081,.081,.025),(0,P/2,0))
    if hw=='nemes':
        G = M('plastic',0xffb315,rough=.34)
        BL = M('plastic',0x0052bd,rough=.4)
        def crown(u,v):
            radius=.38*math.cos(v*P/2)
            y = radius*math.sin(2*P*u)
            return (radius*1.03*math.cos(u*2*P),y,1.606+.373*math.sin(v*P/2)-.27*y)
        for i in range(9):
            patch('crown','head',G if i%2==0 else BL,36,3,lambda u,v:crown(u,(i+v)/9),True)
        for s in (-1,1):
            for k in range(11):
                def panel(u,v):
                    t=(k+v)/11
                    x=.288+.066*math.sin(t*P)
                    return (s*x+(.065+.047*t)*math.cos(u*P*2),-.128+.137*math.sin(u*P*2)+t*.18,1.096+t*.619)
                patch('drape','head',G if k%2==0 else BL,20,2,panel,True)
        prim('sphere','brooch','head',G,(0,-.387,1.786),(.058,.04,.082))
        prim('sphere','ruby','head',M('plastic',0xc4162d),(0,-.424,1.789),(.033,.013,.046))

    if hijab:
        HJ = M('fabric', ch['headColor'])
        # Radiating loops around the face keep the cheek and brow clear.
        edge = M('fabric', darker(ch['headColor'],.87))
        def veil(u,v):
            a = u*2*P
            dx,dz = math.sin(a),math.cos(a)
            x = .249*dx; z = 1.515+.239*dz
            front = surf(x,z)
            fold = .012*math.cos(5*a+v*4)*math.sin(v*P)
            rings = [(x,front+.018,z),(x*.989,front-.019,z),
                     (.266*dx,front-.044,1.514+.257*dz),
                     (.31*dx,-.19-.048*(1-dz),1.507+.333*dz),
                     ((.344+fold)*dx,-.098,1.511+.385*dz),
                     ((.357+fold)*dx,.04,1.514+.4*dz),
                     ((.318+fold)*dx,.201,1.517+.354*dz),
                     (.222*dx,.324,1.531+.25*dz),(.001*dx,.382,1.529+.001*dz)]
            t=v*(len(rings)-1); k=min(int(t),len(rings)-2)
            return Vector(rings[k]).lerp(Vector(rings[k+1]),t-k)
        patch('veil','head',HJ,48,16,veil,True)
        for k in range(2):
            pts=[veil(.21+i*.58/14,.31+k*.086+.044*math.sin(i*.33)) for i in range(15)]
            tube('fold','head',HJ,pts,.017,[.08,.5]+[1]*11+[.5,.08])
        for i in range(3):
            prim('torus','drape','torso',HJ if i!=1 else edge,(0,0,1.188-i*.055),
                 (1,.91,.9),(.19,(-1)**i*.19,0),R=.221+i*.006,r=.052)
        tube('scarfTail','torso',HJ,[(.179,-.092,1.169),(.185,-.144,1.083),(.152,-.181,1.015),(.177,-.189,.926)],.054,[.95,1,.8,.12])

        if ch.get('sunglasses'):
            FR = M('plastic', 0xff5f9e); LENS = M('glossy', 0x3a1530)
            for s in (-1, 1):
                rot = (math.radians(28), 0, 0)
                prim('torus', 'shadesFrame', 'head', FR, (s * .085, -.2, 1.86), (1, 1, 1), rot, R=.058, r=.011)
                prim('cyl', 'shadesLens', 'head', LENS, (s * .085, -.2, 1.86), (.056, .056, .006), rot)
            tube('shadesBridge', 'head', FR, [Vector((-.03, -.21, 1.865)), Vector((0, -.215, 1.875)), Vector((.03, -.21, 1.865))], .008)

    # ======================= TORSO =======================
    J = ch['jacket']; tb = [dict(t='ELLIPSOID', co=(0, 0, .95), r=.22, size=(b, .74 * bw, 1.12)),
                           dict(t='ELLIPSOID', co=(0, -.005, .8), r=.205, size=(b * (1.04 if ch.get('chubby') else 1), .78 * bw * (1.08 if ch.get('chubby') else 1), .7)),
                           dict(co=(-.2 * b, 0, 1.1), r=.1), dict(co=(.2 * b, 0, 1.1), r=.1)]
    jacket = meta('jacket', 'torso', TOP, tb)
    fy = -.165 * bw * (1.08 if ch.get('chubby') else 1)          # front surface at belly height
    if J in ('varsity', 'open', 'vest', 'festival'):
        jacket = boolean(jacket, prim('cube', 'slot', 'torso', TOP, (0, -.2 * bw, .93), (.2 if J == 'vest' else .13, .2, .5)))
        meta('tee', 'torso', M('fabric', ch.get('shirt', 0xf7f7f7)), [dict(t='ELLIPSOID', co=(0, .005, .94), r=.205, size=(b, .74 * bw, 1.12)),
                                                                     dict(t='ELLIPSOID', co=(0, 0, .8), r=.19, size=(b, .78 * bw, .7))])
        for s in (-1, 1):
            lx = .1 if J == 'vest' else .066
            tube('lapel', 'torso', ACC if J == 'festival' else TOPD, [(s * lx, fy - .003, .72), (s * lx, fy - .013, .9), (s * (lx + .004), fy + .005, 1.08), (s * .06, -.12, 1.15)], .012)
    prim('torus', 'hem', 'torso', ACC if J in ('varsity', 'festival', 'puffer') else TOPD, (0, 0, .72), (b, .76 * bw, 1), R=.205, r=.028)
    if J == 'vest':
        for s in (-1, 1):
            prim('cube', 'vestPocket', 'torso', TOPD, (s * .14, fy + .008, .97), (.075, .02, .08), (0, 0, s * math.radians(-18)), bevel=.01)
            prim('cube', 'vestFlap', 'torso', TOPD, (s * .14, fy - .002, 1.015), (.08, .02, .025), (0, 0, s * math.radians(-18)), bevel=.006)
            tube('shirtCollar', 'torso', M('fabric', ch['shirt']), [(s * .02, -.15, 1.13), (s * .07, -.17, 1.11), (s * .09, -.15, 1.13)], .012)
    if J == 'festival':
        for z in (.85, .93, 1.01): prim('sphere', 'button', 'torso', M('plastic', ch['accent']), (0, fy - .02, z), (.014,) * 3)
    if ch.get('collar'):            # pharaoh broad collar (usekh)
        for k, col in enumerate((ch['headAccent'], ch['accent'], ch['headAccent'], ch['accent'])):
            prim('torus', 'usekh', 'torso', M('plastic', col, rough=.35), (0, 0, 1.16 - k * .012), (1.12, .92, .4), R=.115 + k * .035, r=.022)
    if J == 'varsity':
        prim('torus', 'hemStripe', 'torso', TOP, (0, 0, .755), (b, .76 * bw, 1), R=.214, r=.009)
        meta('hood', 'torso', M('fabric', ch['hood']), [dict(t='ELLIPSOID', co=(0, .02, 1.16), r=.13, size=(1.2, 1, .5)),
                                                        dict(t='ELLIPSOID', co=(0, .14, 1.14), r=.12, size=(1.2, .7, .8))])
        trim = M('plastic',0xffbb13)
        stamp('M','torso',trim,(.114,-.19,.978),.106,.27)
        for z in (.774,.861,.949,1.037):
            prim('sphere','snap','torso',trim,(-.083,-.189,z),(.012,.008,.012),u=10,v=6)
        for side in (-1,1):
            tube('hoodTie','torso',WHITE,[(side*.047,-.141,1.157),(side*.037,-.182,1.056),(side*.031,-.191,.978)],.006)
        prim('torus','trim','torso',trim,(0,0,.729),(1,.77,1),R=.23,r=.011)
    elif J == 'hoodie':
        if not hijab:
            meta('hood', 'torso', TOPD, [dict(t='ELLIPSOID', co=(0, .03, 1.16), r=.14, size=(1.25 * b, 1, .5)),
                                        dict(t='ELLIPSOID', co=(0, .15, 1.13), r=.13, size=(1.25 * b, .75, .85))])
        for sign in (-1,1):
            tube('pocketWelt','torso',ACC,[(sign*.079*b,fy-.048,.866),(sign*.111*b,fy-.047,.813),(sign*.134*b,fy-.04,.786)],.007)
        prim('cube', 'pocket', 'torso', TOPD, (0, fy - .019, .816), (.268 * b, .033, .115), (math.radians(-8), 0, 0), bevel=.28)
        for s in (-1, 1):
            tube('string', 'torso', WHITE, [(s * .045, -.13 * bw, 1.13), (s * .048, fy - .02, 1.02), (s * .052, fy - .03, .93)], .0065)
            prim('cyl', 'aglet', 'torso', M('plastic', 0xe6e6e6), (s * .052, fy - .03, .91), (.009, .009, .03))
    elif J == 'jersey':
        stamp('10','torso',WHITE,(0,-.193,.902),.162)
        tube('vneck', 'torso', ACC, [(-.075, -.11, 1.16), (-.03, -.16, 1.1), (0, fy - .012, 1.04), (.03, -.16, 1.1), (.075, -.11, 1.16)], .012)
        for s in (-1, 1): tube('sideTrim', 'torso', ACC, [(s * .215 * b, -.03, .74), (s * .225 * b, -.02, .95), (s * .2 * b, 0, 1.1)], .01)
        cu = bpy.data.curves.new('num', 'FONT'); cu.body = ch.get('number', '10'); cu.size = .17; cu.extrude = .005; cu.align_x = 'CENTER'
        t = bpy.data.objects.new('number', cu); t.location = (0, .172 * bw, .9); t.rotation_euler = (P / 2, 0, P)
        cu.materials.append(M('plastic', ch['accent'])); link(t, 'torso'); bake(t)
        prim('cube', 'badge', 'torso', M('plastic', 0xf2c21b), (.11, fy - .002, 1.02), (.05, .01, .06), (0, 0, math.radians(18)), bevel=.012)
    elif J in ('suit', 'puffer'):
        tube('zipper', 'torso', TOPD, [(0, fy - .008, .73), (0, fy - .016, .9), (0, -.15, 1.1)], .008)
        if J == 'suit':
            prim('cube', 'panel', 'torso', M('plastic', 0xa9b0bf), (-.07, fy - .012, .9), (.11, .02, .1), bevel=.01)
            for k, col in enumerate((0xe03a3a, 0x3ad06a, 0x2f6fe0)):
                prim('sphere', 'btn', 'torso', M('glow', col, emit=1.), (-.1 + k * .03, fy - .025, .9), (.012,) * 3)
            prim('cyl', 'patch', 'torso', M('plastic', ch['patch']), (.11, fy - .005, 1.02), (.04, .04, .008), (P / 2 - .25, 0, math.radians(18)))
            for s in (-1, 1): tube('suitStripe', 'torso', ACC, [(s * .22 * b, -.03, .74), (s * .23 * b, -.02, .95), (s * .2 * b, 0, 1.1)], .013)
        else:
            for z, k in ((.82, 1.), (.94, 1.02), (1.06, .9)):
                prim('torus', 'quilt', 'torso', TOPD, (0, 0, z), (b * k, .78 * bw * k, 1), R=.218, r=.016)
            meta('furHood', 'torso', M('fabric', 0xf4f4f4), [dict(t='ELLIPSOID', co=(0, .03, 1.16), r=.15, size=(1.25, 1, .55))])
        meta('collar', 'torso', TOPD if J == 'puffer' else ACC, [dict(t='ELLIPSOID', co=(0, .01, 1.15), r=.12, size=(1.25, 1, .45))])
    else:
        if not hijab and not ch.get('collar'):
            meta('collar', 'torso', TOPD, [dict(t='ELLIPSOID', co=(0, .02, 1.16), r=.12, size=(1.25, 1, .45))])
    if not hijab: prim('cyl', 'neck', 'torso', SK, (0, 0, 1.2), (.06, .06, .14))
    if ch.get('head') == 'helmet':
        prim('torus', 'helmetRing', 'torso', M('plastic', 0xe8ebf2), (0, 0, 1.13), (1.1, 1, 1), R=.2, r=.045)
        prim('torus', 'helmetRing2', 'torso', M('plastic', ch['accent']), (0, 0, 1.165), (1.1, 1, 1), R=.19, r=.015)
    if ch.get('headphones'):
        PH = M('plastic', 0xfbfdff); PHD = M('rubber', 0x161932)
        tube('band','torso',PHD,[(-.146,-.163,1.114),(-.152,.02,1.204),(0,.127,1.215),(.152,.02,1.204),(.146,-.163,1.114)],.029)
        for s in (-1,1):
            rot=(1.32,0,s*.65)
            for d,r,mat in ((0,.088,PHD),(.028,.083,PH),(.049,.062,M('plastic',0xa6bcdb)),(.057,.052,PH)):
                at=(s*(.135+d*.6),-.166-d*.78,1.128+d*.25)
                prim('sphere','earcup','torso',mat,at,(r,r,.031 if d<.04 else .013),rot,u=20,v=12)
            prim('torus','cupRim','torso',TOP,(s*.16,-.199,1.14),(1,1,1),rot,R=.071,r=.007)

    if ch['bag'] is not None:
        by = .17*bw+.065
        BAG = M('fabric',ch['bag'])
        trim = M('plastic',0xffbb13 if J=='varsity' or ch.get('chubby') else ch['accent'])
        shadow = M('fabric',darker(ch['bag'],.67))
        prim('cube','bag','torso',BAG,(0,by,.946),(.356,.193,.416),bevel=.24)
        prim('cube','panel','torso',shadow,(0,by+.074,.942),(.323,.091,.361),bevel=.2)
        prim('cube','packPocket','torso',trim,(0,by+.105,.838),(.297,.075,.149),bevel=.22)
        tube('zip','torso',shadow,[(-.13,by+.141,.874),(0,by+.146,.876),(.13,by+.141,.874)],.006)
        prim('cube','zipPull','torso',trim,(.096,by+.152,.85),(.019,.012,.046),(0,.15,0),bevel=.23)
        if J=='varsity':
            stamp('M','torso',trim,(0,by+.125,1.019),.226,P)
        elif J=='suit':
            for k in range(3):
                prim('sphere','packLight','torso',M('glow',0x5ab0ff),((k-1)*.06,by+.12,1.01),(.018,)*3)
        else:
            stamp(ch['name'][0],'torso',WHITE,(0,by+.124,1.02),.165,P)
        for s in (-1,1):
            tube('piping','torso',trim,[(s*.163,by+.054,.801),(s*.167,by+.06,1.047),(s*.117,by+.058,1.13),(0,by+.056,1.142)],.009)
            tube('strap','torso',trim if J=='varsity' else shadow,[(s*.141*b,by-.07,1.08),(s*.184*b,.06,1.19),
                    (s*.196*b,-.084*bw,1.13),(s*.195*b,fy+.018,1.0),(s*.19*b,fy+.036,.812)],.025)
            prim('cube','buckle','torso',shadow,(s*.19*b,fy+.005,.874),(.056,.032,.049),bevel=.15)

    # ======================= PELVIS =======================
    if ch['legs'] == 'kilt':
        meta('kilt', 'body', PANTS, [dict(t='ELLIPSOID', co=(0, 0, .64), r=.215, size=(b, .8 * bw, .72)), dict(t='ELLIPSOID', co=(0, 0, .5), r=.2, size=(1.1, .85, .45))])
        prim('cube', 'apron', 'body', M('plastic', ch['accent'], rough=.35), (0, -.185, .55), (.1, .02, .2), bevel=.01)
        for z in (.5, .58): tube('apronStripe', 'body', M('plastic', ch['headAccent'], rough=.35), [(-.05, -.198, z), (0, -.2, z), (.05, -.198, z)], .007)
        prim('torus', 'belt', 'body', M('plastic', ch['accent'], rough=.35), (0, 0, .72), (b, .78 * bw, 1), R=.205, r=.025)
    else:
        meta('hips', 'body', PANTS, [dict(t='ELLIPSOID', co=(0, 0, .661), r=.219, size=(b, .743 * bw, .39))])

    # ======================= ARMS =======================
    for s, side in ((-1, 'L'), (1, 'R')):
        x, xf = s * .27 * gb, s * (.27 * gb + .02)
        SLV = M('fabric', ch.get('sleeve', ch['top'])); puff = 1.26 if J == 'puffer' else 1.13
        if ch.get('shortSleeves'):
            meta('sleeve' + side, 'arm' + side, SLV, [dict(co=(x, 0, 1.115), r=.09), dict(t='CAPSULE', co=(x, 0, 1.06), r=.075, size=(.04, 1, 1), rot=(0, P / 2, 0))])
            prim('torus', 'sleeveHem' + side, 'arm' + side, ACC if J == 'jersey' else M('fabric', darker(ch.get('sleeve', ch['top']), .9)), (x, 0, 1.02), (1, 1, 1), R=.073, r=.014)
            meta('upperArm' + side, 'arm' + side, SK, [dict(t='CAPSULE', co=(x, 0, .95), r=.071, size=(.08, 1, 1), rot=(0, P / 2, 0))])
            meta('forearm' + side, 'fore' + side, SK, [dict(t='CAPSULE', co=(xf, 0, .76), r=.062, size=(.103, 1, 1), rot=(0, P / 2, 0))])
        else:
            meta('sleeve' + side, 'arm' + side, SLV, [dict(co=(x, 0, 1.115), r=.088 * puff), dict(t='CAPSULE', co=(x, 0, 1.0), r=.07 * puff, size=(.1, 1, 1), rot=(0, P / 2, 0))])
            meta('forearm' + side, 'fore' + side, SLV, [dict(t='CAPSULE', co=(xf, 0, .77), r=.063 * puff, size=(.08, 1, 1), rot=(0, P / 2, 0))])
            if J == 'puffer':
                prim('torus', 'armQuilt' + side, 'arm' + side, TOPD, (x, 0, 1.02), (1, 1, 1), R=.08, r=.012)
                prim('torus', 'foreQuilt' + side, 'fore' + side, TOPD, (xf, 0, .8), (1, 1, 1), R=.074, r=.012)
        if not ch.get('shortSleeves'):
            prim('sphere','elbow','arm'+side,SLV,(x,0,.876),(.081,.082,.081))
            prim('cyl','knit','fore'+side,SLV,(xf,0,.761),(.078,.078,.183),top=1.073)
        for z in (() if ch.get('shortSleeves') else (.665, .69) if J == 'varsity' else (.675,)):
            prim('torus', 'cuff' + side, 'fore' + side, ACC if J in ('varsity', 'suit', 'festival') else TOPD, (xf, 0, z), (1, 1, 1), R=.062 * puff, r=.016 if J == 'varsity' else .022)
        if J == 'varsity':
            prim('cyl','sleeveInlay','fore'+side,WHITE,(xf,0,.79),(.091,.091,.126),seg=24)
            for z in (.73,.851):
                prim('torus','ribbing','fore'+side,trim,(xf,0,z),R=.089,r=.009)
        hand = M('fabric',ch['gloves']) if ch.get('gloves') else SK
        fore = 'fore'+side
        prim('sphere','wrist',fore,hand,(xf,0,.647),(.049,.05,.061))
        prim('sphere','palm',fore,hand,(xf,-.008,.587),(.066,.057,.076))
        for i in range(4):
            dx=(i-1.5)*.028
            prim('sphere','fingers',fore,hand,(xf+dx,-.034,.558+abs(dx)*.31),(.022,.037,.042),(0,-dx*4,0),u=12,v=8)
        prim('sphere','thumb',fore,hand,(xf-s*.041,-.058,.604),(.03,.032,.051),(.46,-s*.55,0),u=16,v=10)

        if s > 0 and ch.get('lantern'):          # Ramadan fanoos hanging from the hand
            GL = M('plastic', 0xd9a520, rough=.3)
            prim('torus', 'lanternRing', 'fore' + side, GL, (xf, -.02, .525), (1, 1, 1), (P / 2, 0, 0), R=.018, r=.004)
            prim('cyl', 'lanternTop', 'fore' + side, GL, (xf, -.02, .49), (.045, .045, .04), top=.25)
            prim('cube', 'lanternGlass', 'fore' + side, M('glow', 0xffb347, emit=2.5), (xf, -.02, .42), (.07, .07, .1))
            for dx, dy in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                prim('cube', 'lanternBar', 'fore' + side, GL, (xf + dx * .037, -.02 + dy * .037, .42), (.01, .01, .11))
            prim('cyl', 'lanternBase', 'fore' + side, GL, (xf, -.02, .36), (.042, .042, .02))
        if s > 0 and ch.get('tablet'):
            prim('cube', 'tablet', 'fore' + side, M('plastic', 0x30343e), (xf + .04, -.02, .58), (.018, .17, .24), bevel=.008)
            prim('cube', 'screen', 'fore' + side, M('glow', 0x8fe3ff, emit=1.5), (xf + .05, -.02, .58), (.002, .15, .21))
        if s < 0 and ch.get('books'):
            for k, (col, w) in enumerate(((0x2f8f45, .045), (0x3a5fc0, .04))):
                xb = xf - .045 - k * .043
                prim('cube', 'book', 'fore' + side, M('fabric', col), (xb, -.02, .58), (w, .19, .26), bevel=.006)
                prim('cube', 'pages', 'fore' + side, M('matte', 0xf6f1e4), (xb, -.03, .58), (w * .8, .18, .245))

    # ======================= LEGS =======================
    for s, side in ((-1, 'L'), (1, 'R')):
        x = s * .11 * gb; lg = ch['legs']
        if lg == 'kilt':
            meta('thigh' + side, 'leg' + side, SK, [dict(t='CAPSULE', co=(x, 0, .48), r=.065, size=(.09, 1, 1), rot=(0, P / 2, 0))])
            meta('shin' + side, 'shin' + side, SK, [dict(t='CAPSULE', co=(x, 0, .25), r=.074, size=(.1, 1, 1), rot=(0, P / 2, 0))])
        else:
            # Taper from a squared hip into the turned-up cuff. Leave room
            # for the shin to rotate inside it when the knee bends.
            def trouser(u,v):
                theta = 2*P*u
                def rounded(q):
                    return math.copysign(abs(q)**.79,q)
                w = .105 + .004*v + .011*math.sin(v*P)
                return (x+rounded(math.sin(theta))*w,-rounded(math.cos(theta))*(.109+.038*v),.36+.327*v)
            patch('pants','leg'+side,PANTS,20,6,trouser,True)
            rolled = M('fabric', darker(ch['pants'],1.34 if ch['id']!='football' else .93))
            if lg=='shorts':
                prim('cyl','fold','leg'+side,rolled,(x,0,.391),(.124,.133,.072),top=.944)
                prim('torus','welt','leg'+side,PANTSD,(x,0,.428),(1,1.076,1),R=.114,r=.005)
                if not ch.get('socks'):
                    prim('cyl','sportsSock','shin'+side,WHITE,(x,0,.204),(.071,.071,.082))
                    prim('torus','stripe','shin'+side,TOP,(x,0,.229),R=.071,r=.007)
            else:
                prim('sphere','knee','leg'+side,PANTS,(x,0,.364),(.108,.116,.081))
                prim('cyl','trouser','shin'+side,PANTS,(x,0,.278),(.101,.104,.23),top=1.035)
                prim('cyl','rolledHem','shin'+side,rolled,(x,0,.205),(.112,.112,.063))
                for off in (-.026,.026):
                    prim('torus','cuffSeam','shin'+side,rolled,(x,0,.205+off),R=.11,r=.006)

        if lg == 'kilt': pass
        elif lg == 'shorts' and ch.get('socks'):
            prim('torus', 'hem' + side, 'leg' + side, PANTSD, (x, 0, .385), (1, 1, 1), R=.094, r=.018)
            meta('shin' + side, 'shin' + side, M('fabric', ch['socks']), [dict(t='CAPSULE', co=(x, 0, .25), r=.062, size=(.1, 1, 1), rot=(0, P / 2, 0))])
            prim('torus', 'sockTop' + side, 'shin' + side, ACC, (x, 0, .335), (1, 1, 1), R=.062, r=.012)
        elif lg == 'shorts':
            prim('torus', 'hem' + side, 'leg' + side, PANTSD, (x, 0, .385), (1, 1, 1), R=.092, r=.014)
            meta('shin' + side, 'shin' + side, SK, [dict(t='CAPSULE', co=(x, 0, .27), r=.067, size=(.09, 1, 1), rot=(0, P / 2, 0))])
            prim('cyl', 'sock' + side, 'shin' + side, WHITE, (x, 0, .135), (.06, .06, .1))
            prim('torus', 'sockRib' + side, 'shin' + side, WHITE, (x, 0, .185), (1, 1, 1), R=.06, r=.012)
        else:
            meta('shin' + side, 'shin' + side, PANTS, [dict(t='CAPSULE', co=(x, 0, .25), r=.074, size=(.1, 1, 1), rot=(0, P / 2, 0))])
            if lg == 'jeans': prim('torus', 'cuff' + side, 'shin' + side, M('fabric', darker(ch['pants'], 1.25)), (x, 0, .16), (1, 1, 1), R=.074, r=.024)
            else: prim('torus', 'cuff' + side, 'shin' + side, PANTSD, (x, 0, .16), (1, 1, 1), R=.072, r=.014)
            if lg == 'cargo':
                prim('cube', 'cargo' + side, 'leg' + side, PANTSD, (x + s * .085, 0, .5), (.03, .1, .1), bevel=.01)
                prim('cube', 'cargoFlap' + side, 'leg' + side, PANTSD, (x + s * .09, 0, .555), (.025, .105, .025), bevel=.006)
        ft = ch.get('feet', 'sneaker'); SH = M('plastic', ch.get('shoes', 0xffffff), rough=.35, coat=.4); SA = M('plastic', ch['shoeAccent'])
        if ft == 'sandal':
            meta('foot' + side, 'shin' + side, SK, [dict(t='ELLIPSOID', co=(x, -.03, .05), r=.083, size=(1, 1.8, .78)), dict(t='CAPSULE', co=(x, 0, .12), r=.05, size=(.05, 1, 1), rot=(0, P / 2, 0))], res=.005)
            prim('cube','sandalSole','shin'+side,SH,(x,-.03,.017),(.184,.336,.044),bevel=.32)
            tube('toeStrap', 'shin'+side, SA,
                 [(x+.081*math.cos(t*P/8), -.09, .035+.082*math.sin(t*P/8))
                  for t in range(9)], .015)
            prim('torus', 'ankleStrap' + side, 'shin' + side, SA, (x, 0, .12), (1, 1, 1), R=.077, r=.015)
            continue
        if ft == 'boot':
            prim('cyl', 'bootShaft' + side, 'shin' + side, SH, (x, .01, .15), (.068, .068, .12))
            prim('torus', 'bootRim' + side, 'shin' + side, M('fabric', 0xf4f4f4) if J == 'puffer' else SA, (x, .01, .21), (1, 1, 1), R=.068, r=.022 if J == 'puffer' else .012)
        # A broad toe, high padded tongue and stacked sole read at running scale.
        foot = 'shin'+side
        sole = M('rubber',0x26283a if ft=='cleat' else 0x593119 if ch['id']=='explorer' else 0xfffaf0)
        prim('cube','outsole',foot,sole,(x,-.038,.035),(.212,.362,.069),bevel=.28)
        prim('cube','upper',foot,SA,(x,-.036,.093),(.201,.346,.132),bevel=.32)
        prim('cube','toe',foot,SH,(x,-.158,.087),(.201,.135,.107),bevel=.38)
        prim('cube','tongue',foot,SA,(x,-.066,.149),(.134,.101,.114),(.41,0,0),bevel=.25)
        prim('torus','ankle',foot,SH,(x,.01,.164),(1,1.21,1),R=.074,r=.018)
        for j in range(3):
            prim('cube','lace',foot,WHITE,(x,-.146+j*.018,.152+j*.017),(.121,.021,.016),(.42,0,0),bevel=.22)
        for o in (-1,1):
            for k in range(2):
                d = k*.046
                tube('swoop',foot,SH,[(x+o*.095,-.077+d,.066),(x+o*.101,-.046+d,.103),(x+o*.089,-.008+d,.146)],.012)
        prim('cube','heelTab',foot,SH,(x,.13,.112),(.081,.024,.079),bevel=.18)
        if ft=='cleat':
            for yy in (-.15,-.05,.04,.1):
                prim('cyl','stud',foot,SA,(x,yy,.004),(.018,.018,.015))


# =====================================================================
from mathutils import Matrix
# Budgets are triangle counts. Reserve fine detail for eyes, insignia and fingers.
BUDGET = dict(head=13100, torso=5400, body=340,
              armL=760, armR=760, foreL=1280, foreR=1280,
              legL=650, legR=650, shinL=1900, shinR=1900)
def compact(parts, budget):
    counts = [sum(len(p.vertices)-2 for p in ob.data.polygons) for ob in parts]
    # Keep the concentric eye surfaces aligned, even under detailed hats.
    fixed = {'iris','limbus','pupil','white','teeth','smile','tongue','badge','sleeveInlay'}
    def preserve(ob):
        return ob.name.split('.')[0] in fixed
    reserved = sum(n for ob,n in zip(parts,counts) if preserve(ob))
    ratio = min(1.,max(.04,(budget-reserved)/max(1,sum(counts)-reserved)))
    for ob,tri in zip(parts,counts):
        if ratio < 1 and tri > 24 and not preserve(ob):
            ob.modifiers.new('dec', 'DECIMATE').ratio = min(1., max(24/tri,ratio))
            ob = bake(ob)
        # Joining many coloured pieces as vertex colours keeps the GLB draw
        # calls proportional to joint count. Preserve the painted head colours.
        mat = ob.data.materials[0]
        inp = mat.node_tree.nodes['Principled BSDF'].inputs
        if not ob.data.color_attributes.get('Color'):
            rgba = tuple(inp['Base Color'].default_value)
            colors = ob.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
            colors.data.foreach_set('color',rgba*len(ob.data.vertices))
        family = mat.name.split('_')[0]
        # Retain the response to highlights while sharing materials across colours.
        if family == 'hair':
            finish, rough = 'hair', .39
        elif family == 'skin':
            finish, rough = 'skin', .55
        elif inp['Roughness'].default_value < .4:
            finish, rough = 'plastic', .31
        else:
            finish, rough = 'matte', .68
        ob.data.materials[0] = M(finish,0xffffff,rough=rough,coat=0.,sheen=0.,sss=0.)
        yield ob

def bake_contact_shade(objects, joints_at):
    """Pack contact shade into the alpha channel of opaque vertex colours."""
    coords, faces = [], []
    for obj in objects:
        start = len(coords)
        origin = Vector(joints_at[obj.name])
        coords.extend(v.co + origin for v in obj.data.vertices)
        faces.extend(tuple(start+i for i in face.vertices) for face in obj.data.polygons)
    tree = BVHTree.FromPolygons(coords, faces)
    # A fixed cosine-weighted hemisphere gives reproducible results. Only
    # nearby geometry contributes so moving limbs don't carry a cast shadow.
    directions = []
    for i in range(32):
        r = math.sqrt((i+.5)/32)
        a = i * P * (3-math.sqrt(5))
        directions.append(Vector((r*math.cos(a), r*math.sin(a), math.sqrt(1-r*r))))
    up = Vector((0,0,1))
    for obj in objects:
        origin = Vector(joints_at[obj.name])
        reach = .105 if obj.name in ('torso','head') else .056
        mesh = obj.data
        mesh.update()
        attr = mesh.color_attributes['Color'].data
        for v in mesh.vertices:
            n = v.normal
            if n.length < .5: continue
            start = origin + v.co + n*.003
            turn = up.rotation_difference(n)
            occlusion = 0.
            for d in directions:
                dist = tree.ray_cast(start, turn @ d, reach)[3]
                if dist is not None:
                    occlusion += 1 - (dist/reach)**2
            shade = max(.24, 1 - 1.12 * occlusion / len(directions))
            # Keep the sRGB palette intact. Only one quantized value varies
            # across each colour, and the GPU interpolates between vertices.
            attr[v.index].color[3] = round(shade*15)/15

def joints(gb):
    J = dict(body=(0, 0, .66), torso=(0, 0, .72), head=(0, 0, 1.22))
    for s, side in ((-1, 'L'), (1, 'R')):
        J['arm' + side] = (s * .27 * gb, 0, 1.12); J['fore' + side] = (s * (.27 * gb + .02), 0, .87)
        J['leg' + side] = (s * .11 * gb, 0, .62); J['shin' + side] = (s * .11 * gb, 0, .34)
    return J
def export_char(ch, parts):
    J = joints(GB[ch['id']]); by = {}
    for ob in parts: by.setdefault(ob['bone'], []).append(ob)
    merged = []
    for bone, obs in by.items():
        baked = list(compact(obs, BUDGET[bone]))
        if len(baked)>1:
            with bpy.context.temp_override(active_object=baked[0], selected_editable_objects=baked, object=baked[0]):
                bpy.ops.object.join()
        m = baked[0]; m.data.transform(m.matrix_world); m.matrix_world = Matrix()
        m.data.transform(Matrix.Translation(-Vector(J[bone])))            # bone-local
        m.name = m.data.name = bone; merged.append(m)
        print('BONE', ch['id'], bone, len(m.data.polygons))
    bake_contact_shade(merged, J)
    for o in bpy.data.objects: o.select_set(o in merged)
    path = os.path.join(OUT, ch['id'] + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=False, export_vertex_color='ACTIVE', export_normals=True, export_tangents=False, export_materials='EXPORT',
                              export_cameras=False, export_lights=False, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_color_quantization=8)
    print('EXPORTED', path, os.path.getsize(path))
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    PARTS.clear()

sel = pick(ONLY)
if not sel or (MODE == 'turn' and len(sel)!=1):
    raise ValueError('Provide a valid character id for a turnaround')

if MODE == 'talk':
    r = SC.render
    r.engine = 'CYCLES'
    SC.cycles.samples = 12
    SC.cycles.use_denoising = True
    r.resolution_x = r.resolution_y = 320
    r.film_transparent = True
    r.image_settings.file_format = 'WEBP'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.quality = 92
    SC.view_settings.view_transform = 'AgX'
    SC.view_settings.look = 'AgX - Punchy'
    target = Vector((0,0,1.56))
    for name, loc, watts, color in [('key',(-2,-3,3.5),530,0xffeddd),
                                     ('fill',(3,-2,1.9),235,0xfff9ee),
                                     ('rim',(1,2,3),700,0xaddaff)]:
        light = bpy.data.lights.new(name,'AREA')
        light.energy, light.color, light.size = watts, lin(color), 2.5
        ob = bpy.data.objects.new(name,light)
        SC.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (target-ob.location).to_track_quat('-Z','Y').to_euler()
    cam = bpy.data.objects.new('portrait',bpy.data.cameras.new('portrait'))
    SC.collection.objects.link(cam)
    SC.camera = cam
    cam.location = (.2,-3,1.62)
    cam.data.lens = 103
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
    for label, mouth_pose in [('closed',(.108,.013)),('small',(.085,.042)),
                              ('wide',(.118,.078)),('round',(.047,.08))]:
        build(sel[0])
        r.filepath = os.path.join(OUT,label+'.webp')
        bpy.ops.render.render(write_still=True)
        for part in PARTS:
            bpy.data.objects.remove(part,do_unlink=True)
        PARTS.clear()
    sys.exit(0)

if MODE == 'export':
    for ch in sel:
        build(ch); export_char(ch, list(PARTS))
    sys.exit(0)

if MODE in ('proof','sheet','turn'):
    def spin(obj,center,angles):
        pivot = Matrix.Translation(Vector(center))
        rot = Euler(tuple(math.radians(a) for a in angles)).to_matrix().to_4x4()
        obj.matrix_world = pivot @ rot @ pivot.inverted() @ obj.matrix_world
    def pose(parts,ch,variation,angle,run=False):
        joints_at = joints(GB[ch['id']])
        bpy.context.view_layer.update()
        for ob in parts:
            bone = ob['bone']
            side = -1 if bone.endswith('L') else 1
            if bone.startswith(('arm','fore')):
                raised = side==(-1 if variation%2==0 else 1)
                if run:
                    shoulder,elbow,away = (-46,-74,25) if raised else (65,-29,19)
                elif ch['id']=='festivalSkin' and side>0:
                    shoulder,elbow,away = 2,-5,18
                elif ch['id']=='salma' or ch['id']=='aser':
                    holding = (side>0)==(ch['id']=='aser')
                    shoulder,elbow,away = (-12,-62,3) if holding else (0,-17,12)
                elif ch['id']=='yousef':
                    shoulder,elbow,away = 14,-27,16
                elif ch['id']=='laila':
                    shoulder,elbow,away = (-42,-72,23) if raised else (12,-22,16)
                else:
                    shoulder,elbow,away = (-21,-88,9) if raised else (10,-18,13)
                if bone.startswith('fore'):
                    spin(ob,joints_at[bone],(elbow,0, -side*(30 if ch['id'] in ('aser','salma') else 14 if raised else 0)))
                spin(ob,joints_at['arm'+bone[-1]],(shoulder,-side*away,-side*(10 if raised else 0)))
            if bone.startswith(('leg','shin')):
                if run and bone.startswith('shin'):
                    spin(ob,joints_at[bone],(74 if side<0 else 45,0,0))
                if not run and bone.startswith('shin'):
                    spin(ob,joints_at[bone],(-side*(4 if variation%2 else -5),side*5,0))
                stride = (32 if side<0 else -61) if run else side*(4 if variation%2 else -5)
                spin(ob,joints_at['leg'+bone[-1]],(stride,-side*5,side*9))
            if bone=='head':
                spin(ob,joints_at['head'],(-14 if run else 2,3 if variation%2 else -4,-angle*.55 if abs(angle)<55 else 0))
            if run and not bone.startswith(('leg','shin')):
                spin(ob,(0,0,.68),(14,0,5))
            spin(ob,(0,0,0),(0,0,angle))
    showcase = MODE=='turn'
    if showcase: sel=[sel[0]]*3
    for i,ch in enumerate(sel):
        start = len(PARTS)
        build(ch)
        parts = PARTS[start:]
        angle = (22,-168,34)[i] if showcase else (23,-20,15,-20,19,-16)[i]
        run = showcase and i==2
        pose(parts,ch,i,angle,run)
        bpy.context.view_layer.update()
        low = min((ob.matrix_world @ v.co).z for ob in parts if ob['bone'].startswith('shin') for v in ob.data.vertices)
        for ob in parts:
            ob.location.x += (i-(len(sel)-1)*.5)*(1.24 if showcase else 1.08)
            ob.location.z -= low
            if run: ob.location.z += .114
        print('MODEL',ch['id'],len(parts),flush=True)
    r=SC.render; r.engine='CYCLES'; r.film_transparent=False
    devices=bpy.context.preferences.addons['cycles'].preferences
    try:
        devices.compute_device_type='OPTIX'; devices.refresh_devices()
        for d in devices.devices: d.use = d.type=='OPTIX'
        if any(d.use for d in devices.devices): SC.cycles.device='GPU'
    except TypeError:
        SC.cycles.device='CPU'
    SC.cycles.samples = 10 if MODE=='proof' else 28
    SC.cycles.max_bounces=4; SC.cycles.use_denoising=True
    SC.view_settings.view_transform='AgX'; SC.view_settings.look='AgX - Punchy'
    w=bpy.data.worlds.new('Sky'); SC.world=w; w.use_nodes=True
    bg=w.node_tree.nodes['Background']; bg.inputs['Color'].default_value=(*lin(0x1949b5),1)
    bg.inputs['Strength'].default_value=.55
    bpy.ops.mesh.primitive_plane_add(size=120)
    floor=bpy.context.object; floor.location.z=-.004; floor.data.materials.append(M('matte',0x1b4294))
    def light(name,loc,power,size,color):
        data=bpy.data.lights.new(name,'AREA'); data.energy=power; data.size=size; data.color=lin(color)
        ob=bpy.data.objects.new(name,data); ob.location=loc; SC.collection.objects.link(ob)
        ob.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    light('Key',(-3,-4,5),735,3,0xffead8)
    light('Bounce',(3,-4,2.1),295,4,0xffe1cf)
    light('Rim',(2,2,3.2),1030,2.5,0xffd394)
    light('Edge',(-2,1.5,2.25),680,1.6,0x9bcfff)
    cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));SC.collection.objects.link(cam);SC.camera=cam
    cam.data.type='ORTHO'
    cam.location=(0,-9,2.22)
    cam.rotation_euler=(Vector((0,0,1.014))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=2.37 if len(sel)==1 else 3.96 if showcase else 6.86
    r.resolution_x, r.resolution_y=(780,980) if len(sel)==1 else (2080,1280) if showcase else (2700,990)
    r.filepath=os.path.join(OUT,MODE+'-'+(ONLY or 'chars')+'.png')
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

for i, ch in enumerate(sel):
    start = len(PARTS)
    build(ch)
    root = bpy.data.objects.new('char_' + ch['id'], None); SC.collection.objects.link(root)
    col = bpy.data.collections.new(ch['id']); SC.collection.children.link(col)
    for ob in PARTS[start:]:
        ob['char'] = ch['id']; ob.parent = root
        for c in list(ob.users_collection): c.objects.unlink(ob)
        col.objects.link(ob)
    root.location.x = (i - (len(sel) - 1) / 2) * 1.05
    print('BUILT', ch['id'], len(PARTS) - start, 'parts', sum(len(o.data.polygons) for o in PARTS[start:] if o.type == 'MESH'), 'faces')

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, ('skins' if ONLY == 'skins' else 'characters') + '.blend'))

if MODE in ('render', 'quick'):
    r = SC.render; r.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.cycles.samples = 40 if MODE == 'render' else 24
    SC.cycles.use_denoising = True; r.film_transparent = False
    SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Punchy'
    w = bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*lin(0x1d3c9e), 1); bg.inputs['Strength'].default_value = .6
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=8, fill_type='NGON'); bpy.context.active_object.data.materials.append(M('matte', 0x2a4fc0))
    def area(name, loc, power, size, color, target=(0, 0, .9)):
        L = bpy.data.lights.new(name, 'AREA'); L.energy = power; L.size = size; L.color = lin(color)
        o = bpy.data.objects.new(name, L); o.location = loc; SC.collection.objects.link(o)
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area('key', (2.5, -4, 3.5), 900, 4, 0xfff0dc); area('fill', (-4, -3, 1.8), 260, 5, 0xcfe0ff)
    area('rim', (-2, 4, 3), 1000, 4, 0xa8d4ff); area('rim2', (3, 3.5, 2.2), 450, 3, 0xffd6a8)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); SC.camera = cam
    def shoot(name, loc, target, lens, res):
        cam.location = loc; cam.data.lens = lens; r.resolution_x, r.resolution_y = res
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        r.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('RENDERED', name)
    if len(sel) > 1: shoot('lineup', (0, -9.5, 1.5), (0, 0, .95), 50, (2400, 1050))
    for i, ch in enumerate(sel):
        x = (i - (len(sel) - 1) / 2) * 1.05
        for c2 in sel: bpy.data.collections[c2['id']].hide_render = c2 is not ch     # portrait: this character only
        shoot(ch['id'] + '-front', (x + 1.1, -3.6, 1.35), (x, 0, .95), 70, (800, 1000))
        if MODE == 'render': shoot(ch['id'] + '-face', (x + .45, -1.8, 1.55), (x, 0, 1.52), 85, (800, 800))
