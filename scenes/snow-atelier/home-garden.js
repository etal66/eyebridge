(function(root){
'use strict';
function extend(api,c){
 const {THREE:T,scene,camera,canvas,env,anchors,trees,strings,sled,box,snowCap,register,painted,part,snowMat,woodMat,field,glowTexture,winterLight}=c,V=T.Vector3,$=s=>document.querySelector(s),G=root.GarlandCore;
 const cream=painted('#ece0ca'),wall=painted('#a83832',false,false,2),roofPaper=painted('#eee9df',true,false,1),green=painted('#254e41'),leaf=painted('#426956'),ribbon=painted('#ce403b');
 const house=new T.Group();house.position.set(0,0,-12);env.add(house);
 box(house,11,5.6,5,0,2.8,0,wall);box(house,11.3,.25,5.3,0,.16,0,cream);
 for(let y=.5;y<5.6;y+=.34)box(house,11.03,.035,5.03,0,y,0,painted('#8b302c'));
 function beam(parent,a,b,width,mat){const delta=b.clone().sub(a),m=part(new T.CylinderGeometry(width,width,delta.length(),8),mat,parent,false);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());return m;}
 function gable(x,y,z,w,h,d){const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();const m=part(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),wall,house);m.position.set(x,y,z-d);for(const sign of [-1,1]){const len=Math.hypot(w/2,h),r=box(house,len+.3,.19,d+.5,x+sign*w/4,y+h/2,z-d/2,roofPaper);r.rotation.z=-sign*Math.atan2(h,w/2);beam(house,new V(x,y+h+.15,z+.3),new V(x+sign*(w/2+.15),y+.08,z+.3),.09,cream);}return [new V(x-w/2,y+.2,z+.35),new V(x,y+h+.22,z+.35),new V(x+w/2,y+.2,z+.35)];}
 const mainRoof=gable(0,5.6,2.7,11.8,3.4,5.5);
 // Deep front porch, white columns and a smaller entrance gable.
 box(house,9,.3,2.2,0,.35,3.35,cream);for(const x of [-4.2,-2.2,2.2,4.2]){box(house,.22,2.9,.22,x,1.95,4.2,cream);box(house,.42,.18,.42,x,.58,4.2,cream);box(house,.4,.16,.4,x,3.37,4.2,cream);}
 box(house,9.5,.2,2.5,0,3.45,3.35,snowMat);const porchRoof=gable(0,3.5,4.65,4.8,1.6,2.3);
 for(let i=0;i<3;i++)box(house,2.9,.16,1.2+i*.38,0,.12+i*.16,4.55,cream);
 const windows=[];
 function windowAt(parent,x,y,z,w,h){
  box(parent,w+.2,h+.2,.14,x,y,z,cream);
  const mat=new T.MeshBasicMaterial({color:'#e8bf72'});
  windows.push(mat);
  box(parent,w,h,.03,x,y,z+.10,mat);
  box(parent,.07,h,.06,x,y,z+.14,cream);
  box(parent,w,.065,.06,x,y,z+.14,cream);
  snowCap(parent,x,y-h/2-.12,z+.16,w*.65,.09,.2);
 }
 for(const x of [-3.6,3.6]){windowAt(house,x,1.9,2.59,1.65,1.7);windowAt(house,x,4.5,2.59,1.4,1.45);}windowAt(house,0,4.8,2.59,1.1,1.1);
 box(house,1.45,2.35,.15,0,1.6,2.65,ribbon);box(house,.08,2.5,.22,-.8,1.6,2.65,cream);box(house,.08,2.5,.22,.8,1.6,2.65,cream);
 function wreath(x,y,z,r){const decoration=new T.Group();decoration.position.set(x,y,z);decoration.userData.houseDecoration='wreath';house.add(decoration);part(new T.TorusGeometry(r,.13,10,40),green,decoration);for(let i=0;i<12;i++){const a=i/12*Math.PI*2,b=part(new T.SphereGeometry(.045,8,6),ribbon,decoration,false);b.position.set(Math.cos(a)*r,Math.sin(a)*r,.13);}const bow=box(decoration,.48,.16,.12,0,r,.2,ribbon);bow.rotation.z=.12;}
 wreath(0,6.7,2.85,.65);wreath(0,2.25,2.86,.38);wreath(-3.6,4.6,2.85,.4);wreath(3.6,4.6,2.85,.4);
 box(house,.85,2,1,-3.8,7,-1,wall);snowCap(house,-3.8,8.04,-1,.6,.14,.65);
 // Extend construction geometry only; fixtures retain their original shape and thickness.
 for(const item of house.children){item.position.z*=2;const g=item.geometry;if(g&&(g.type==='ExtrudeGeometry'||g.type==='BoxGeometry'&&g.parameters.depth>=1.2))g.scale(1,1,2);}
 // The side and rear fixtures use the final wall positions and the same window construction as the front.
 for(const side of [-1,1]){
  const facade=new T.Group();
  facade.position.set(side*5.5,0,0);
  facade.rotation.y=side*Math.PI/2;
  house.add(facade);
  for(const z of [-1.8,-3.6]){
   windowAt(facade,-side*z,2.15,.09,1.18,1.52);
  }
 }
 const rear=new T.Group();
 rear.position.z=-5;
 rear.rotation.y=Math.PI;
 house.add(rear);
 for(const x of [-3.2,3.2]){
  windowAt(rear,x,1.9,.09,1.65,1.7);
  windowAt(rear,x,4.45,.09,1.4,1.45);
 }
 windowAt(rear,0,6.6,.67,.95,1.05);
 for(const side of [-1,1]){
  beam(rear,new V(0,9.15,.66),new V(side*6.05,5.68,.66),.09,cream);
 }
 house.position.z=-16.65;register(house,'prop',{center:new V(0,3,-16.65)});c.solidBoxes.push(new T.Box3(new V(-5.6,0,-21.85),new V(5.6,5.6,-11.25)));
 house.updateMatrixWorld(true);
 function houseLights(points){const world=points.map(p=>house.localToWorld(new V(p.x,p.y,p.z*2)));let path=[];for(let i=1;i<world.length;i++)path.push(...G.sagSpan(world[i-1],world[i],.035,35));const entry=api.buildString(path,true);entry.group.traverse(m=>{if(m.isInstancedMesh){for(let i=0;i<m.count;i++)m.setColorAt(i,new T.Color(i%2?'#ffe3a1':'#ffc56a'));m.instanceColor.needsUpdate=true;}if(m.isSprite)m.material.color.set('#ffce80');});}
 houseLights(mainRoof);houseLights(porchRoof);houseLights([new V(-4.5,3.4,4.3),new V(-2.4,3.05,4.3),new V(0,3.4,4.3),new V(2.4,3.05,4.3),new V(4.5,3.4,4.3)]);
 // Evening light is evaluated on the actual deformed snow surface in the palette shader.
 let evening=false;function setEvening(value){evening=!!value;winterLight.dusk.value=evening?1:0;scene.background.set(evening?'#26344c':c.daySky);scene.fog.color.copy(scene.background);$('#daytime').setAttribute('aria-pressed',evening);$('#daytime').setAttribute('aria-label',evening?'Switch to daylight':'Switch to dusk');windows.forEach(m=>m.color.set(evening?'#ffcd79':'#d7bb84'));if(evening)api.signal('evening');}
 $('#daytime').onclick=()=>setEvening(!evening);
 let fenceMode=false,gesture=null,sledDrag=null;const fences=[];
 function ground(e){return c.groundPoint(e);}
 function createFence(a,b){a=a.clone();b=b.clone();a.y=b.y=0;const length=a.distanceTo(b);if(length<.65||length>30||fences.length>=20)return null;const group=new T.Group();env.add(group);const direction=b.clone().sub(a).normalize(),posts=[],segments=Math.ceil(length/1.8),yaw=Math.atan2(-direction.z,direction.x);
  for(let i=0;i<=segments;i++){const p=a.clone().lerp(b,i/segments);p.y=field.sample(p.x,p.z);box(group,.16,1.45,.16,p.x,p.y+.72,p.z,cream);snowCap(group,p.x,p.y+1.48,p.z,.14,.07,.14);posts.push(p.clone().add(new V(0,1.4,0)));}
  for(let i=1;i<posts.length;i++){const p=posts[i-1],q=posts[i],mid=p.clone().add(q).multiplyScalar(.5);for(const h of [-.85,-.28]){const rail=box(group,p.distanceTo(q),.12,.12,mid.x,mid.y+h,mid.z,woodMat);rail.rotation.y=yaw;}for(let j=1;j<5;j++){const p2=p.clone().lerp(q,j/5);const slat=box(group,.09,.9,.08,p2.x,p2.y-.48,p2.z,cream);slat.rotation.y=yaw;}}
  const anchor=register(group,'fence',{posts,center:a.clone().lerp(b,.5),direction});const entry={group,anchor,a,b};fences.push(entry);api.signal("fence");return entry;
 }
 function undoFence(){const f=fences.pop();if(!f)return;env.remove(f.group);anchors.splice(anchors.indexOf(f.anchor),1);f.group.traverse(m=>m.geometry?.dispose());}
 function preview(){for(const [id,p]of[['#rangeStart',gesture.a],['#rangeEnd',gesture.b]]){$(id).setAttribute('cx',p.clientX);$(id).setAttribute('cy',p.clientY);}for(const [name,value]of Object.entries({x1:gesture.a.clientX,y1:gesture.a.clientY,x2:gesture.b.clientX,y2:gesture.b.clientY}))$('#rangeLine').setAttribute(name,value);$('#lightPreview').style.display='block';}
 function setFenceMode(value){fenceMode=value;gesture=null;api.setMode(false);$('#fenceTool').setAttribute('aria-pressed',value);if(value){c.cancelManipulation();c.notify('Drag a fence line in the snow · Ctrl+Z to undo · Esc to exit');}}
 $('#fenceTool').onclick=()=>setFenceMode(!fenceMode);
 const oldDown=api.pointerDown,oldMove=api.pointerMove,oldUp=api.pointerUp,oldUpdate=api.update,oldReset=api.reset,oldResolve=api.resolve;
 const ray=new T.Raycaster(),ndc=new T.Vector2(),sledStart=sled.position.clone();
 api.pointerDown=e=>{if(e.button!==0)return oldDown(e);if(fenceMode){gesture={a:{clientX:e.clientX,clientY:e.clientY},b:{clientX:e.clientX,clientY:e.clientY}};preview();return true;}if(api.active)return oldDown(e);env.updateMatrixWorld(true);const rect=canvas.getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(ndc,camera);if(sled.parent&&ray.intersectObject(sled,true).length){const p=ground(e);if(p){sledDrag={offset:sled.position.clone().sub(p)};c.cancelManipulation();return true;}}return oldDown(e);};
 function moveSled(target){target.x=T.MathUtils.clamp(target.x,-22,22);target.z=T.MathUtils.clamp(target.z,-7,22);const prev=sled.position.clone(),distance=Math.hypot(target.x-prev.x,target.z-prev.z),steps=Math.max(1,Math.ceil(distance/.09));for(let i=1;i<=steps;i++){const p=prev.clone().lerp(target,i/steps);for(const x of [-.46,.46]){const r=new V(x,0,0).applyAxisAngle(new V(0,1,0),sled.rotation.y).add(p);field.stamp(r.x,r.z,.24,.12);}}sled.position.set(target.x,field.sample(target.x,target.z)+.03,target.z);const anchor=anchors.find(a=>a.group===sled);anchor.center.copy(sled.position).add(new V(0,.5,0));if(distance>.3)api.signal("sled");}
 api.pointerMove=e=>{if(gesture){gesture.b={clientX:e.clientX,clientY:e.clientY};preview();return true;}if(sledDrag){const p=ground(e);if(p)moveSled(p.add(sledDrag.offset));return true;}return oldMove(e);};
 api.pointerUp=(cancel=false)=>{if(sledDrag){sledDrag=null;return true;}if(gesture){const g=gesture;gesture=null;$('#lightPreview').style.display='none';if(!cancel){const a=ground(g.a),b=ground(g.b);if(a&&b&&createFence(a,b))c.notify('Fence placed. You can hang lights on it.');else c.notify('Drag a fence 0.65–30 m long (up to 20 sections).');}return true;}return oldUp(cancel);};
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){setFenceMode(false);sledDrag=null;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&fenceMode){e.preventDefault();undoFence();}});
 const lightButton=$('#lights').onclick;$('#lights').onclick=()=>{fenceMode=false;gesture=null;$('#fenceTool').setAttribute('aria-pressed',false);lightButton();};
 api.update=now=>{oldUpdate(now);const pool=[];for(const s of strings){const stride=Math.max(1,Math.floor(s.points.length/5));for(let i=0;i<s.points.length;i+=stride)pool.push(s.points[i]);s.group.traverse(m=>{if(m.isSprite){m.material.opacity=evening?.72:.24;m.scale.setScalar(evening?.7:.30);}});}pool.push(new V(-3.6,1.4,-11.25),new V(3.6,1.4,-11.25),new V(0,1,-7));for(let i=0;i<32;i++){const p=pool[Math.floor(i*pool.length/32)];winterLight.positions.value[i].copy(p||new V(0,-100,0));}};
 api.resolve=o=>{oldResolve(o);for(const f of fences){const p=o.mesh.position,d=f.b.clone().sub(f.a),t=T.MathUtils.clamp(p.clone().sub(f.a).dot(d)/d.lengthSq(),0,1),q=f.a.clone().addScaledVector(d,t),delta=p.clone().sub(q);delta.y=0;const length=delta.length();if(p.y<1.7+o.r&&length<o.r+.12){if(length<.001)delta.set(-d.z,0,d.x).normalize();else delta.divideScalar(length);p.addScaledVector(delta,o.r+.12-length);o.v.x*=.3;o.v.z*=.3;}}};
 api.reset=()=>{oldReset();while(fences.length)undoFence();setFenceMode(false);sled.position.copy(sledStart);sledDrag=null;};
 const baseActive=Object.getOwnPropertyDescriptor(api,'active').get;Object.defineProperty(api,'active',{get:()=>fenceMode||baseActive()});
 Object.assign(api,{getFenceMode:()=>fenceMode,createFence,undoFence,setFenceMode,setEvening,moveSled,fences,sled,house});
}
root.HomeGarden={extend};
})(typeof globalThis!=='undefined'?globalThis:this);
