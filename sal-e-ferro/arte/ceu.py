# Sal e Ferro — céu: nuvens volumétricas ao amanhecer, traçadas no Cycles num panorama. blender -b -P arte/ceu.py -- largura amostras
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *
A = sys.argv[sys.argv.index('--') + 1:]; LARG, AM = int(A[0]), int(A[1])
sc = limpar()
SOL_AZ, SOL_EL = math.radians(28), math.radians(13)          # azimute para a esquerda do eixo +y (frente da fase)
D = Vector((-math.sin(SOL_AZ) * math.cos(SOL_EL), math.cos(SOL_AZ) * math.cos(SOL_EL), math.sin(SOL_EL)))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree
tc = nt.nodes.new('ShaderNodeTexSky'); tipos = [i.identifier for i in tc.bl_rna.properties['sky_type'].enum_items]; log(tipos)
tc.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in tipos else 'NISHITA'
tc.sun_elevation = SOL_EL; tc.sun_rotation = -SOL_AZ; tc.sun_disc = False; tc.altitude = 200
for k, v in (('air_density', 1.3), ('dust_density', 2.2), ('aerosol_density', 2.2), ('ozone_density', 2.0)):
    if hasattr(tc, k): setattr(tc, k, v)
nt.links.new(tc.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = 1.
s = bpy.data.lights.new('sol', 'SUN'); s.energy = 30.; s.angle = math.radians(.6); s.color = (1., .66, .38); o = bpy.data.objects.new('sol', s); sc.collection.objects.link(o)
o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-D).to_track_quat('-Z', 'Y')

def nuvem(nome, z0, z1, esc, cob, dens, semente, giro=0., alonga=1.):
    ob = objeto(caixa((0, 0, (z0 + z1) / 2), (900, 900, z1 - z0)), nome); m = Mat(nome); n = m.nt
    v = m.vec((1 / esc, alonga / esc, 1.5 / esc), None, (semente, semente * .37, 0))
    grande = m.no('ShaderNodeTexNoise', {'Vector': m.vec((.22, .22, 0), v), 'Scale': 1., 'Detail': 3., 'Roughness': .5}).outputs[0]
    forma = m.no('ShaderNodeTexNoise', {'Vector': v, 'Scale': 1., 'Detail': 9., 'Roughness': .60, 'Distortion': .15}).outputs[0]
    h = m.mul(m.som(m.z, -z0), 1 / (z1 - z0)); topo = m.mul(m.faixa(h, 0., .12), m.inv(m.faixa(h, .30, 1.)))
    # abre um rasgo no lado do sol e fecha a tempestade no lado oposto
    lado = m.no('ShaderNodeVectorMath', {0: m.pos, 1: (D.x / 380, D.y / 380, 0)}, operation='DOT_PRODUCT').outputs['Value']
    c = m.som(m.som(forma, m.mul(m.som(grande, -.5), .9)), m.mul(lado, -.16)); c = m.som(c, m.mul(m.som(topo, -1.), .32))
    d = m.mul(m.faixa(c, cob, cob + .13), dens)
    vs = m.no('ShaderNodeVolumePrincipled', {'Color': (.985, .985, .99, 1), 'Density': d, 'Anisotropy': .55}); out = m.no('ShaderNodeOutputMaterial'); n.links.new(vs.outputs[0], out.inputs['Volume'])
    ob.data.materials.append(m.m); return ob
nuvem('cumulos', 10, 30, 19, .445, 1.9, 8.6); nuvem('farrapos', 7, 11, 9, .55, .8, 21.3, alonga=1.6); nuvem('altas', 46, 50, 30, .50, .16, 11.7, alonga=2.6)
objeto(caixa((0, 0, -60.5), (4000, 4000, 1))).data.materials.append((lambda m: (m.fim((.42, .42, .44), .9), m.m)[1])(Mat('sal')))
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'
for alvo in (cam, getattr(cam, 'cycles', None)):
    if alvo is None: continue
    for k, v in (('panorama_type', 'EQUIRECTANGULAR'), ('latitude_min', math.radians(-6)), ('latitude_max', math.pi / 2), ('longitude_min', -math.pi), ('longitude_max', math.pi)):
        try: setattr(alvo, k, v)
        except Exception as e: pass
oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc; oc.location = (0, 0, .5); oc.rotation_euler = (math.pi / 2, 0, 0); cam.clip_end = 9999
sc.render.resolution_x, sc.render.resolution_y = LARG, round(LARG * 96 / 360); sc.render.resolution_percentage = 100
sc.cycles.samples = AM; sc.cycles.use_denoising = True; sc.cycles.volume_bounces = 12; sc.cycles.max_bounces = 16
for k, v in (('volume_step_rate', 1.), ('volume_max_steps', 256), ('volume_biased', False)):
    if hasattr(sc.cycles, k): setattr(sc.cycles, k, v)
p = os.path.join(AQUI, '..', 'out', 'ceu.exr'); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); log('render')
im = bpy.data.images.load(p); W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[..., :3]; log('média', a.mean((0, 1)), 'p99', np.percentile(a, 99), 'max', a.max())
np.save(os.path.join(AQUI, '..', 'out', 'ceu.npy'), a.astype(np.float16)); json.dump({'sol': list(D), 'lat0': -6, 'lat1': 90}, open(os.path.join(OUT, 'ceu.json'), 'w'))
def agx(c): c = np.maximum(c, 0); return srgb(c * (1 + c / 16) / (1 + c))
gravar(agx(a * (.5 / max(1e-6, float(np.median(a))))), '../out/ceu.jpg', 92); log('fim')
