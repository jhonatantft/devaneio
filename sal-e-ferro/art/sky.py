# Sal e Ferro: sky: volumetric clouds at dawn, traced in Cycles into a panorama. blender -b -P art/sky.py -- width samples
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared import *
A = sys.argv[sys.argv.index('--') + 1:]; WID, AM = int(A[0]), int(A[1])
sc = wipe()
SUN_AZ, SUN_EL = math.radians(28), math.radians(13)          # azimuth to the left of the +y axis (front of the level)
D = Vector((-math.sin(SUN_AZ) * math.cos(SUN_EL), math.cos(SUN_AZ) * math.cos(SUN_EL), math.sin(SUN_EL)))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree
tc = nt.nodes.new('ShaderNodeTexSky'); kinds = [i.identifier for i in tc.bl_rna.properties['sky_type'].enum_items]; log(kinds)
tc.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in kinds else 'NISHITA'
tc.sun_elevation = SUN_EL; tc.sun_rotation = -SUN_AZ; tc.sun_disc = False; tc.altitude = 200
for k, v in (('air_density', 1.3), ('dust_density', 2.2), ('aerosol_density', 2.2), ('ozone_density', 2.0)):
    if hasattr(tc, k): setattr(tc, k, v)
nt.links.new(tc.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = 1.
s = bpy.data.lights.new('sun', 'SUN'); s.energy = 30.; s.angle = math.radians(.6); s.color = (1., .66, .38); o = bpy.data.objects.new('sun', s); sc.collection.objects.link(o)
o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-D).to_track_quat('-Z', 'Y')

def cloud(name, z0, z1, esc, cover_, dens, seedNum, spin=0., stretch=1.):
    ob = item(box((0, 0, (z0 + z1) / 2), (900, 900, z1 - z0)), name); m = Mat(name); n = m.nt
    v = m.vec((1 / esc, stretch / esc, 1.5 / esc), None, (seedNum, seedNum * .37, 0))
    big = m.no('ShaderNodeTexNoise', {'Vector': m.vec((.22, .22, 0), v), 'Scale': 1., 'Detail': 3., 'Roughness': .5}).outputs[0]
    shape = m.no('ShaderNodeTexNoise', {'Vector': v, 'Scale': 1., 'Detail': 9., 'Roughness': .60, 'Distortion': .15}).outputs[0]
    h = m.mul(m.sound(m.z, -z0), 1 / (z1 - z0)); top = m.mul(m.strip(h, 0., .12), m.inv(m.strip(h, .30, 1.)))
    # opens a tear on the side of the sun and closes the storm on the opposite side
    side = m.no('ShaderNodeVectorMath', {0: m.pos, 1: (D.x / 380, D.y / 380, 0)}, operation='DOT_PRODUCT').outputs['Value']
    c = m.sound(m.sound(shape, m.mul(m.sound(big, -.5), .9)), m.mul(side, -.16)); c = m.sound(c, m.mul(m.sound(top, -1.), .32))
    d = m.mul(m.strip(c, cover_, cover_ + .13), dens)
    vs = m.no('ShaderNodeVolumePrincipled', {'Color': (.985, .985, .99, 1), 'Density': d, 'Anisotropy': .55}); out = m.no('ShaderNodeOutputMaterial'); n.links.new(vs.outputs[0], out.inputs['Volume'])
    ob.data.materials.append(m.m); return ob
cloud('cumulus', 10, 30, 19, .445, 1.9, 8.6); cloud('rags', 7, 11, 9, .55, .8, 21.3, stretch=1.6); cloud('highs', 46, 50, 30, .50, .16, 11.7, stretch=2.6)
item(box((0, 0, -60.5), (4000, 4000, 1))).data.materials.append((lambda m: (m.end((.42, .42, .44), .9), m.m)[1])(Mat('salt')))
cam = bpy.data.cameras.new('c'); cam.type = 'CLOTH'
for target in (cam, getattr(cam, 'cycles', None)):
    if target is None: continue
    for k, v in (('panorama_type', 'EQUIRECTANGULAR'), ('latitude_min', math.radians(-6)), ('latitude_max', math.pi / 2), ('longitude_min', -math.pi), ('longitude_max', math.pi)):
        try: setattr(target, k, v)
        except Exception as e: pass
oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc; oc.location = (0, 0, .5); oc.rotation_euler = (math.pi / 2, 0, 0); cam.clip_end = 9999
sc.render.resolution_x, sc.render.resolution_y = WID, round(WID * 96 / 360); sc.render.resolution_percentage = 100
sc.cycles.samples = AM; sc.cycles.use_denoising = True; sc.cycles.volume_bounces = 12; sc.cycles.max_bounces = 16
for k, v in (('volume_step_rate', 1.), ('volume_max_steps', 256), ('volume_biased', False)):
    if hasattr(sc.cycles, k): setattr(sc.cycles, k, v)
p = os.path.join(HERE, '..', 'out', 'sky.exr'); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); log('render')
im = bpy.data.images.load(p); W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[..., :3]; log('média', a.mean((0, 1)), 'p99', np.percentile(a, 99), 'max', a.max())
np.save(os.path.join(HERE, '..', 'out', 'sky.npy'), a.astype(np.float16)); json.dump({'sun': list(D), 'lat0': -6, 'lat1': 90}, open(os.path.join(OUT, 'sky.json'), 'w'))
def agx(c): c = np.maximum(c, 0); return srgb(c * (1 + c / 16) / (1 + c))
record(agx(a * (.5 / max(1e-6, float(np.median(a))))), '../out/sky.jpg', 92); log('end')
