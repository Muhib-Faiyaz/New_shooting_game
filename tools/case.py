"""Run with blender -b -t 2 -P tools/case.py from project root."""
import bpy, json
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
meshes = {}
def panel(color,x,y,z,w,d,h,r=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    obj=bpy.context.object
    obj.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel=obj.modifiers.new("Rolled edges","BEVEL")
    bevel.width=r
    bevel.segments=1
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    mesh=obj.data
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        for i in tri.vertices:
            a,b,c=obj.matrix_world @ mesh.vertices[i].co
            meshes.setdefault(color,[]).extend(round(v,4) for v in (a,c,-b))
shell,trim,steel,mark="525d47","242927","9a9986","f1b44b"
panel(shell,0,0,.418,.965,.96,.8,.045)
panel(trim,0,0,.81,.98,.98,.035)
panel("68715b",0,0,.90,.98,.98,.153,.03)
for s in (-1,1):
    for x in (-.42,-.19,.19,.42):
        panel(shell,x,s*.48,.425,.068,.04,.73)
        panel(shell,s*.48,x,.425,.04,.068,.73)
        if s==1: panel(shell,x,0,.975,.068,.89,.05)
    for x in (-.31,.31):
        panel(trim,x,s*.487,.78,.108,.035,.235)
        panel(steel,x,s*.51,.77,.068,.022,.132,.006)
        panel(trim,x,s*.528,.79,.082,.019,.032,.004)
    panel(trim,0,s*.485,.57,.28,.024,.15)
    panel(steel,0,s*.505,.59,.212,.023,.037)
    for j in range(3): panel(mark,-.084+j*.078,s*.486,.28,.05,.013,.09,.003)
    panel(trim,s*.488,0,.53,.023,.26,.16)
    panel(steel,s*.508,0,.55,.025,.221,.033)
Path("src/case.json").write_text(json.dumps(meshes,separators=(',',':')))
# Machined top dial and index marks for the first-person optic.
meshes.clear()
import math
def dial(color,z,r,h,teeth=0):
    count=teeth*2 or 32
    rings=[]
    for height,rad in ((z-h/2,r-.00065),(z-h/2+.00065,r),(z+h/2-.00065,r),(z+h/2,r-.00065)):
        ring=[]
        for i in range(count):
            a=math.tau*i/count
            rr=rad-(.0009 if teeth and i%2 else 0)
            ring.append((math.cos(a)*rr,height,-math.sin(a)*rr))
        rings.append(ring)
    for i in range(count):
        j=(i+1)%count
        triangles=[[(0,z+h/2,0),rings[-1][i],rings[-1][j]]]
        for low,high in zip(rings,rings[1:]):
            triangles.extend([[low[i],low[j],high[i]],[high[i],low[j],high[j]]])
        for tri in triangles:
            meshes.setdefault(color,[]).extend(round(v,5) for p in tri for v in p)
dial("313338",.199,.015,.012)
dial("998461",.205,.017,.002)
dial("464951",.211,.018,.010,32)
dial("22262b",.216,.014,.002)
panel("818381",0,0,.217,.018,.002,.001,.0002)
for i in range(-3,4):
    panel("ffc251" if i==0 else "cec9ae",.003*i,-.014,.200,.001,.002,.005 if i==0 else .003,.0002)
Path("src/optic.json").write_text(json.dumps(meshes,separators=(',',':')))
