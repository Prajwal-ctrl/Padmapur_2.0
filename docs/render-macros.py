import bpy as b,os
from mathutils import Vector
os.makedirs("macros",exist_ok=True)
s=b.context.scene
s.render.resolution_percentage=100
s.cycles.samples=48
s.camera.data.dof.use_dof=False
s.cycles.use_denoising=False
for name,loc,aim,lens,w,h in [
('relief',(-.032,-.18,.174),(0,-.020,.165),282,700,700),
('gold',(-.095,-.195,.219),(-.002,-.013,.188),184,960,620),
('seal',(.11,-.232,.18),(0,-.013,.165),175,680,820),
('edge',(.098,-.22,.152),(.012,-.036,.136),185,760,650),
('river',(-.048,-.251,.075),(0,-.036,.070),128,1040,630),
('petals',(.074,-.211,.016),(.004,-.031,.015),121,960,560)]:
 c=s.camera;c.location=loc;c.rotation_euler=(Vector(aim)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens
 s.render.resolution_x=w;s.render.resolution_y=h;s.render.filepath=os.path.abspath('macros/'+name+'.png')
 b.ops.render.render(write_still=True)
