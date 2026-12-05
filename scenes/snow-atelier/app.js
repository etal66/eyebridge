'use strict';
const $=s=>document.querySelector(s),canvas=$('#world'),V=THREE.Vector3,C=SnowCore,clamp=THREE.MathUtils.clamp;
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});}catch(e){$('#error').hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const daySky='#C4D8E5',scene=new THREE.Scene();
scene.background=new THREE.Color(daySky);scene.fog=new THREE.Fog(daySky,38,90);
const camera=new THREE.OrthographicCamera(-12,12,8,-8,.1,300);
const initialFocus=new V(0,3,-6.5),focus=initialFocus.clone();
const minimumPitch=.14;
const cameraAngles=[
 {selector:'#cameraOblique',yaw:.16,pitch:.70},
 {selector:'#cameraFront',yaw:0,pitch:minimumPitch},
 {selector:'#cameraRear',yaw:Math.PI,pitch:minimumPitch}
];
let view=34,yaw=cameraAngles[0].yaw,pitch=cameraAngles[0].pitch,cameraMode=false;
function updateCamera(){
 const aspect=innerWidth/innerHeight;
 const width=view*(cameraMode?Math.max(aspect,1.12):aspect);
 const height=width/aspect;
 const sinPitch=Math.sin(pitch),cosPitch=Math.cos(pitch);
 // Keep the lowest camera ray above the snow at the near plane.
 // Moving an orthographic camera along its view axis preserves its framing.
 const distance=Math.max(55,(height/2*cosPitch-focus.y+.25)/sinPitch);
 const extraDistance=distance-55;
 camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;
 camera.far=300+extraDistance;
 scene.fog.near=38+extraDistance;
 scene.fog.far=90+extraDistance;
 camera.position.copy(focus).add(new V(Math.sin(yaw)*cosPitch,sinPitch,Math.cos(yaw)*cosPitch).multiplyScalar(distance));
 camera.lookAt(focus);
 camera.updateProjectionMatrix();
 camera.updateMatrixWorld();
}
updateCamera();const lightDir=new V(2.6,3,-.6).normalize(),sun=new THREE.DirectionalLight('#ffffff',1);sun.position.copy(lightDir).multiplyScalar(35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:90});sun.shadow.bias=-.00015;sun.shadow.normalBias=.015;scene.add(sun);
// Ivory snow stock, spruce-green cutouts and red folded walls, with blue-grey winter shadows.
// Prints are anchored to the surfaces so they move with the existing scene pieces.
const winterLight={dusk:{value:0},positions:{value:Array.from({length:32},()=>new V(0,-100,0))}};
function painted(color,snow=false,terrain=false,print=0){const m=new THREE.MeshToonMaterial({color,vertexColors:terrain});m.onBeforeCompile=shader=>{
  shader.uniforms.winterDusk=winterLight.dusk;shader.uniforms.winterLamps=winterLight.positions;
  shader.uniforms.inkLight={value:lightDir};shader.uniforms.inkBlue={value:new THREE.Color('#9aacc9')};shader.uniforms.inkSnow={value:snow?1:0};shader.uniforms.inkTerrain={value:terrain?1:0};
  shader.vertexShader='varying vec3 inkNormal; varying vec3 inkWorld; varying vec3 paperLocal; varying vec2 paperUV;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\ninkNormal=normalize(mat3(modelMatrix)*objectNormal);');
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ninkWorld=(modelMatrix*vec4(transformed,1.)).xyz; paperLocal=position; paperUV=uv;');
  shader.fragmentShader=`#define PAPER_PRINT ${print}
    uniform float winterDusk; uniform vec3 winterLamps[32];
    varying vec3 inkNormal; varying vec3 inkWorld; varying vec3 paperLocal; varying vec2 paperUV;
    uniform vec3 inkLight; uniform vec3 inkBlue; uniform float inkSnow; uniform float inkTerrain;
    float paperHash(vec3 p){return fract(sin(dot(p,vec3(73.19,149.3,53.8)))*43758.5453);}
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>');
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=normalize(inkNormal);
    float wrap=clamp((dot(n,inkLight)+.35)/1.35,0.,1.);
    float shade=mix(.30,1.,smoothstep(0.,.94,wrap))*mix(.42,1.,getShadowMask());
    vec3 paper=diffuseColor.rgb;
    vec3 fibrePoint=mix(paperLocal,inkWorld,inkTerrain);
    float tooth=paperHash(floor(fibrePoint*123.));
    float fibre=paperHash(floor(fibrePoint*vec3(91.,47.,107.)));
    float fleck=paperHash(floor(fibrePoint*36.));
    paper*=.91+tooth*.08+fibre*.065+fleck*.055;
    #if PAPER_PRINT == 1
      float row=paperUV.x*10.;
      float tile=paperUV.y*16.+floor(row)*.5;
      float seam=fract(row+.20*sin(fract(tile)*3.1416));
      paper*=1.-.26*(1.-smoothstep(.0,.15,seam));
      paper=mix(paper,vec3(.95,.91,.81),(1.-smoothstep(.05,.13,abs(seam-.14)))*.24);
      paper*=.87+.20*paperHash(vec3(floor(row),floor(tile),1.));
    #elif PAPER_PRINT == 2
      float grain=sin(paperLocal.y*93.+sin(paperLocal.x*8.+paperLocal.z*8.)*1.4);
      paper*=.90+.12*smoothstep(-.8,.5,grain);
      paper*=.88+.19*paperHash(vec3(floor(paperLocal.y*2.94),3.,4.));
    #elif PAPER_PRINT == 3
      float layer=fract((paperLocal.y+.045*sin(paperLocal.x*5.+paperLocal.z*4.))*5.);
      paper*=.79+.21*smoothstep(.02,.25,layer);
      paper=mix(paper,vec3(.94,.91,.83),.30*(1.-smoothstep(.0,.09,abs(layer-.22))));
    #elif PAPER_PRINT == 4
      float stem=abs(fract((paperLocal.x+abs(paperLocal.y)*1.55)*7.)-.5);
      float needles=(1.-smoothstep(.07,.17,stem))*smoothstep(.18,.38,fract(paperLocal.y*12.));
      paper*=.79+.37*needles+.12*step(.52,fract(paperLocal.y*3.));
    #endif
    vec3 shadeColor=mix(paper*vec3(.49,.50,.65),paper*inkBlue*.79,inkSnow);
    outgoingLight=mix(shadeColor,paper,shade);
    float lip=smoothstep(.52,.86,dot(n,inkLight))*(1.-smoothstep(.08,.43,abs(dot(normalize(vViewPosition),normal))));
    outgoingLight=mix(outgoingLight,vec3(.90,.82,.67),lip*.18*(1.-inkTerrain));
    outgoingLight*=mix(vec3(1.),vec3(.24,.34,.55),winterDusk);
    float warmth=0.;for(int i=0;i<32;i++){vec3 delta=winterLamps[i]-inkWorld;float d2=dot(delta,delta);warmth+=exp(-d2*.22)*.22;}
    outgoingLight+=vec3(1.,.53,.19)*min(warmth,.85)*winterDusk*(.3+.7*max(0.,inkNormal.y));
    #include <opaque_fragment>`);
};m.customProgramCacheKey=()=>`paper-${snow}-${terrain}-${print}`;return m;}
const snowMat=painted('#eee9df',true),snowballMat=painted('#f0e9da',true,false,3),groundMat=painted('#eee9df',true,true),woodMat=painted('#6b5143',false,false,2),carrotMat=painted('#db663e'),greenMat=painted('#576c4d'),darkMat=painted('#28374a'),stoneMat=painted('#8f99a6');
const outlineMat=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{ink:{value:new THREE.Color('#27303e')}},vertexShader:'void main(){vec3 p=position+normal*.018;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 ink; void main(){gl_FragColor=vec4(ink,1.); #include <colorspace_fragment>\n}'});
// Preprocessor directives must begin on their own line.
outlineMat.fragmentShader='uniform vec3 ink; void main(){gl_FragColor=vec4(ink,1.);\n#include <colorspace_fragment>\n}';
const field=new C.SnowField(),g=new THREE.PlaneGeometry(field.size,field.size,field.n,field.n);g.rotateX(-Math.PI/2);const gp=g.attributes.position,colors=new Float32Array(gp.count*3);colors.fill(1);g.setAttribute('color',new THREE.BufferAttribute(colors,3));for(let i=0;i<gp.count;i++)gp.setY(i,field.base[i]);g.computeVertexNormals();const ground=new THREE.Mesh(g,groundMat);ground.receiveShadow=true;scene.add(ground);
// The surrounding snow extends beyond the far clipping plane.
const outer=new THREE.Shape();outer.moveTo(-2000,-2000);outer.lineTo(2000,-2000);outer.lineTo(2000,2000);outer.lineTo(-2000,2000);outer.closePath();const cut=new THREE.Path(),half=field.size/2;cut.moveTo(-half,-half);cut.lineTo(-half,half);cut.lineTo(half,half);cut.lineTo(half,-half);cut.closePath();outer.holes.push(cut);
const beyond=new THREE.Mesh(new THREE.ShapeGeometry(outer),painted('#eee9df',true));beyond.rotation.x=-Math.PI/2;beyond.receiveShadow=true;scene.add(beyond);
function stampObject(o,force=0,ink=true){const p=o.mesh.position,r=Math.max(.14,o.type==='snow'?o.r*.96:o.r*.78),aspect=o.type==='branch'?.22:o.type==='carrot'?.5:1;const pressure=clamp(.1+o.r*.19+force*.015,.12,.6);field.stamp(p.x,p.z,r,pressure,aspect,o.mesh.rotation.y);}
function syncField(){if(!field.dirty.size)return;const expanded=new Set();for(const i of field.dirty){const x=i%(field.n+1),z=Math.floor(i/(field.n+1));for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)expanded.add(clamp(z+dz,0,field.n)*(field.n+1)+clamp(x+dx,0,field.n));}for(const i of expanded){const d=field.smoothHeight(i%(field.n+1),Math.floor(i/(field.n+1)));gp.setY(i,field.base[i]+d);const shade=clamp(-d*1.6,0,.55);colors[i*3]=1-shade*.39;colors[i*3+1]=1-shade*.27;colors[i*3+2]=1-shade*.08;}gp.needsUpdate=true;g.attributes.color.needsUpdate=true;g.computeVertexNormals();field.dirty.clear();}
function part(geometry,material,parent,outline=true){const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);if(outline){const shell=new THREE.Mesh(geometry,outlineMat);shell.userData.outline=true;mesh.add(shell);}return mesh;}
function ballGeometry(){const geo=new THREE.SphereGeometry(1,64,48),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.009*Math.sin(x*8+y*6)*Math.sin(z*7-y*4)+.005*Math.cos(x*16+z*11);p.setXYZ(i,x*f,y*f,z*f);}geo.computeVertexNormals();return geo;}
const templateBall=ballGeometry(),objects=[],particles=[];let nextId=1,selected=null,drawing=null,drag=null,roll=null,orbit=null,space=false,liftMode=false,rotationMode=false,simTime=0;let garden=null;
function fragmentGeometry(seed){let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};const geo=new THREE.SphereGeometry(1,56,40),p=geo.attributes.position;
 const cuts=[];for(let i=0;i<7;i++){const a=i/7*Math.PI*2+random()*.5,n=new V(Math.cos(a),random()*1.7-.85,Math.sin(a)).normalize();cuts.push({n,d:.43+random()*.37});}cuts.push({n:new V(.2,1,.12).normalize(),d:.48+random()*.24},{n:new V(-.1,-1,.2).normalize(),d:.48+random()*.22});
 const stretch=new V(.88+random()*.23,.75+random()*.2,.85+random()*.22),dir=new V();for(let i=0;i<p.count;i++){dir.fromBufferAttribute(p,i).normalize();let radius=1+.025*Math.sin(dir.x*13+seed)*Math.sin(dir.y*11+dir.z*7);for(const cut of cuts){const dot=dir.dot(cut.n);if(dot>0)radius=Math.min(radius,cut.d/dot);}dir.multiplyScalar(radius).multiply(stretch);p.setXYZ(i,dir.x,dir.y,dir.z);}geo.computeVertexNormals();geo.computeBoundingBox();return geo;
}
function create(type,x,z,r=.4,y,fragmentSeed=null){const group=new THREE.Group(),visual=new THREE.Group();group.add(visual);scene.add(group);let main;
 if(type==='snow'){main=part(fragmentSeed===null?templateBall.clone():fragmentGeometry(fragmentSeed),snowballMat,visual);visual.scale.setScalar(r);}
 if(type==='carrot'){main=part(new THREE.ConeGeometry(.16,.7,32),carrotMat,visual);main.rotation.x=Math.PI/2;main.position.z=.14;for(let i=0;i<3;i++){const leaf=part(new THREE.CylinderGeometry(.015,.03,.3,10),greenMat,visual);leaf.position.set((i-1)*.04,.08,-.22);leaf.rotation.z=(i-1)*.5;}r=.34;}
 if(type==='button'){main=part(new THREE.CylinderGeometry(.15,.15,.08,32),darkMat,visual);main.rotation.x=Math.PI/2;for(let i=0;i<4;i++){const hole=part(new THREE.SphereGeometry(.025,10,8),snowMat,visual,false);hole.position.set((i%2-.5)*.095,(Math.floor(i/2)-.5)*.095,.046);}r=.17;}
 if(type==='stone'){main=part(new THREE.SphereGeometry(.27,28,20),stoneMat,visual);main.scale.set(1,.63,.8);r=.24;}
 if(type==='branch'){main=part(new THREE.CylinderGeometry(.035,.06,1.25,16),woodMat,visual);main.rotation.z=-.75;for(let i=0;i<2;i++){const b=part(new THREE.CylinderGeometry(.018,.03,.5,12),woodMat,visual);b.position.set(.17+i*.12,.23+i*.12,0);b.rotation.z=.6;}r=.59;}
 if(type==='hat'){const wool=painted('#d5a143');main=part(new THREE.SphereGeometry(.46,40,24,0,Math.PI*2,0,Math.PI/2),wool,visual);main.position.y=.02;const brim=part(new THREE.TorusGeometry(.43,.085,12,48),wool,visual);brim.rotation.x=Math.PI/2;part(new THREE.SphereGeometry(.11,20,16),snowMat,visual).position.y=.55;r=.48;}
 if(type==='scarf'){const cloth=painted('#bd493e');main=part(new THREE.TorusGeometry(.55,.095,12,56),cloth,visual);main.rotation.x=Math.PI/2;for(let i=0;i<2;i++){const tail=part(new THREE.BoxGeometry(.20,.55+i*.14,.07),cloth,visual);tail.position.set(-.18+i*.25,-.27-i*.05,.50);tail.rotation.z=(i-.5)*.2;}r=.59;}
 if(type==='bucket'){const metal=painted('#568d94');metal.side=THREE.DoubleSide;main=part(new THREE.CylinderGeometry(.39,.30,.56,40,1,true),metal,visual);const rim=part(new THREE.TorusGeometry(.39,.035,8,40),darkMat,visual);rim.rotation.x=Math.PI/2;rim.position.y=.28;const handle=part(new THREE.TorusGeometry(.32,.022,8,32,Math.PI),darkMat,visual);handle.position.y=.24;r=.43;}
 const o={id:nextId++,type,mesh:group,visual,main,r,v:new V(),parent:null,offset:new V(),grounded:false,integrity:C.resistance(r),squash:0,lastInk:null,travel:0,forming:false,fragment:fragmentSeed!==null,throwUntil:0,collisionGraceUntil:0,restPositions:type==='snow'?main.geometry.attributes.position.array.slice():null};group.userData.object=o;group.position.set(x,y??field.sample(x,z)+r*.85,z);objects.push(o);return o;}
function attachAccessory(o,b,point){if(o.type==='hat'){o.mesh.position.copy(b.mesh.position).add(new V(0,b.r*.92,0));o.visual.scale.setScalar(b.r/.5);}else if(o.type==='scarf'){o.mesh.position.copy(b.mesh.position).add(new V(0,b.r*.55,0));o.visual.scale.setScalar(b.r/.73);}else{const dir=point.clone().sub(b.mesh.position).normalize();o.mesh.position.copy(b.mesh.position).addScaledVector(dir,b.r*.93);o.mesh.lookAt(o.mesh.position.clone().add(dir));}o.parent=b;o.offset.copy(o.mesh.position).sub(b.mesh.position);garden?.signal('decorate');}
function select(o){selected=o;gizmo.visible=!!o&&rotationMode;}
function ancestor(o,a){for(let p=o.parent;p;p=p.parent)if(p===a)return true;return false;}
function detach(o){o.parent=null;o.grounded=false;}
function remove(o){for(const c of objects)if(c.parent===o){detach(c);c.v.copy(o.v).add(new V((Math.random()-.5)*.6,.15,(Math.random()-.5)*.6));}scene.remove(o.mesh);const i=objects.indexOf(o);if(i>=0)objects.splice(i,1);o.mesh.traverse(m=>{if(m.isMesh&&!m.userData.outline)m.geometry.dispose();});if(selected===o)select(null);if(roll?.o===o)roll=null;if(drag?.o===o)drag=null;}
const puffGeo=new THREE.SphereGeometry(1,10,8);
function burst(p,count=15,speed=1){for(let i=0;i<count;i++){const m=new THREE.Mesh(puffGeo,snowMat);m.position.copy(p);m.scale.setScalar(.025+Math.random()*.065);scene.add(m);particles.push({m,v:new V((Math.random()-.5)*speed,Math.random()*speed+.3,(Math.random()-.5)*speed),life:.5+Math.random()*.6});}}
function dent(o,worldPoint,amount,damage=amount*.1,contactAngle=1.15){if(o.type!=='snow'||amount<=0)return;o.mesh.updateMatrixWorld(true);const local=o.mesh.worldToLocal(worldPoint.clone()).normalize(),pos=o.main.geometry.attributes.position,v=new V(),cutoff=Math.cos(contactAngle);const strength=clamp(amount/Math.max(.25,o.r)*.36,.008,.28);
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const length=v.length(),a=v.clone().normalize().dot(local);if(a>cutoff){const rest=Math.hypot(o.restPositions[i*3],o.restPositions[i*3+1],o.restPositions[i*3+2]);const factor=Math.max(rest*.66/length,1-strength*Math.pow((a-cutoff)/(1-cutoff),1.6));pos.setXYZ(i,v.x*factor,v.y*factor,v.z*factor);}}
 pos.needsUpdate=true;o.main.geometry.computeVertexNormals();o.squash=Math.min(.15,o.squash+strength*.35);o.integrity-=Math.max(0,damage);}
function supportHeight(o){if(!o.fragment)return o.r*.84;const box=o.main.geometry.boundingBox;let low=0;for(let i=0;i<8;i++){const v=new V(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).multiply(o.visual.scale).applyQuaternion(o.mesh.quaternion);low=Math.min(low,v.y);}return -low*.93;}
function shatter(o){if(!objects.includes(o))return;const p=o.mesh.position.clone(),r=o.r,v=o.v.clone();remove(o);burst(p,20,1.5);if(r>.22&&objects.length<125){const count=4+Math.floor(Math.random()*2),weights=Array.from({length:count},()=>.2+Math.random()*.8),sum=weights.reduce((a,b)=>a+b,0);for(let i=0;i<count;i++){const a=i/count*Math.PI*2+(Math.random()-.5)*.3,cr=r*Math.cbrt(weights[i]/sum*.82),child=create('snow',p.x+Math.cos(a)*r*.6,p.z+Math.sin(a)*r*.6,cr,p.y+(Math.random()-.5)*r*.4,(Math.random()*4294967295)>>>0);child.mesh.rotation.set(Math.random()*.6-.3,Math.random()*Math.PI*2,Math.random()*.6-.3);child.v.copy(v).multiplyScalar(.25).add(new V(Math.cos(a)*.7,.25+Math.random()*.35,Math.sin(a)*.7));child.squash=.04;child.collisionGraceUntil=simTime+.6;}}}
function collide(a,b,dt){if(a.forming||b.forming||ancestor(a,b)||ancestor(b,a))return;const delta=a.mesh.position.clone().sub(b.mesh.position),min=(a.r+b.r)*(a.fragment||b.fragment?.73:.91),d=delta.length();if(d>=min||d<.0001)return;const n=delta.divideScalar(d),relative=a.v.clone().sub(b.v),speed=Math.max(0,-relative.dot(n));const heldA=drag?.o===a||roll?.o===a,heldB=drag?.o===b||roll?.o===b,staticA=!!a.parent,staticB=!!b.parent,massA=C.bodyMass(a.r,a.type),massB=C.bodyMass(b.r,b.type),total=massA+massB;
 const overlap=min-d;if(!staticA&&!staticB){a.mesh.position.addScaledVector(n,overlap*massB/total);b.mesh.position.addScaledVector(n,-overlap*massA/total);}else if(!staticA)a.mesh.position.addScaledVector(n,overlap);else if(!staticB)b.mesh.position.addScaledVector(n,-overlap);
 const key=Math.min(a.id,b.id)+':'+Math.max(a.id,b.id),last=contacts.get(key)??-10,thrown=a.throwUntil>simTime||b.throwUntil>simTime;
 const toB=C.impactResponse(b.r,a.r,speed,a.type,thrown),toA=C.impactResponse(a.r,b.r,speed,b.type,thrown);
 if(speed>.38&&simTime-last>.2&&simTime>=a.collisionGraceUntil&&simTime>=b.collisionGraceUntil){contacts.set(key,simTime);const point=b.mesh.position.clone().addScaledVector(n,b.r*.9);
  const damageB=a.type==='snow'&&!thrown?Math.min(toB.damage,Math.max(0,b.integrity-C.resistance(b.r)*.65)):toB.damage,damageA=b.type==='snow'&&!thrown?Math.min(toA.damage,Math.max(0,a.integrity-C.resistance(a.r)*.65)):toA.damage;
  dent(b,point,toB.indent,damageB,toB.contactAngle);dent(a,a.mesh.position.clone().addScaledVector(n,-a.r),toA.indent,damageA,toA.contactAngle);burst(point,Math.min(13,3+Math.floor(speed)),Math.min(speed*.18,1.4));
  if(b.parent&&(damageB>C.resistance(b.r)*.28||(thrown||a.type!=='snow')&&toB.velocityTransfer>2.5))detach(b);if(a.parent&&(damageA>C.resistance(a.r)*.28||(thrown||b.type!=='snow')&&toA.velocityTransfer>2.5))detach(a);
  if(!heldB&&!b.parent)b.v.addScaledVector(n,-Math.min(toB.velocityTransfer,9));if(!heldA&&!a.parent)a.v.addScaledVector(n,Math.min(toA.velocityTransfer,9));
  if(b.type==='snow'&&b.integrity<=0)shatter(b);if(a.type==='snow'&&a.integrity<=0)shatter(a);
 }else if(speed>.01){if(!heldA&&!staticA)a.v.addScaledVector(n,speed*.8*massB/total);if(!heldB&&!staticB)b.v.addScaledVector(n,-speed*.8*massA/total);}
}
const contacts=new Map(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new V(0,1,0),0);
function cast(e){const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);}
function groundPoint(e,y=0){cast(e);plane.constant=-y;const p=new V();return ray.ray.intersectPlane(plane,p);}
function pick(e){cast(e);const hits=ray.intersectObjects(objects.map(o=>o.mesh),true).filter(h=>!h.object.userData.outline);if(!hits.length)return null;let m=hits[0].object;while(m&&!m.userData.object)m=m.parent;return m?{o:m.userData.object,point:hits[0].point}:null;}
const gizmo=new THREE.Group();scene.add(gizmo);gizmo.visible=false;['#b86464','#6c9375','#6488b9'].forEach((color,i)=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.026,10,96),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.88,depthTest:false}));ring.userData.axis=i;ring.renderOrder=20;if(i===0)ring.rotation.y=Math.PI/2;if(i===1)ring.rotation.x=Math.PI/2;gizmo.add(ring);const hit=new THREE.Mesh(new THREE.TorusGeometry(1,.09,8,64),new THREE.MeshBasicMaterial({visible:false}));hit.rotation.copy(ring.rotation);hit.userData.axis=i;gizmo.add(hit);});
function rotateToggle(){rotationMode=!rotationMode;$('#rotate').setAttribute('aria-pressed',rotationMode);select(selected);}
const cameraTool=$('#cameraTool');
const cameraViews=$('#cameraViews');
function updateCameraPresets(){
 for(const angle of cameraAngles){
  const active=Math.abs(angle.yaw-yaw)<.0001&&Math.abs(angle.pitch-pitch)<.0001;
  $(angle.selector).setAttribute('aria-pressed',active);
 }
}
function setCameraMode(value){
 cameraMode=value;
 cameraTool.setAttribute('aria-pressed',value);
 cameraViews.hidden=!value;
 canvas.classList.toggle('camera-mode',value);
 if(value&&roll){roll.o.v.set(0,0,0);roll=null;}
 updateCameraPresets();
 updateCamera();
}
function turnCamera(horizontal,vertical){
 yaw=THREE.MathUtils.euclideanModulo(yaw-horizontal,Math.PI*2);
 pitch=clamp(pitch+vertical,minimumPitch,1.3);
 updateCameraPresets();
 updateCamera();
}
cameraTool.onclick=()=>setCameraMode(!cameraMode);
for(const angle of cameraAngles){
 $(angle.selector).onclick=()=>{
  yaw=angle.yaw;
  pitch=angle.pitch;
  focus.copy(initialFocus);
  updateCameraPresets();
  updateCamera();
 };
}
cameraTool.addEventListener('keydown',e=>{
 const delta={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
 if(!delta||!cameraMode)return;
 e.preventDefault();
 turnCamera(...delta);
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(e.isPrimary===false||orbit)return;
 canvas.setPointerCapture(e.pointerId);
 if(e.button===2||(cameraMode&&e.button===0)){
  orbit={x:e.clientX,y:e.clientY,pan:!!e.shiftKey,left:e.button===0};
  return;
 }
 if(garden?.pointerDown(e))return;
 if(e.button!==0)return;cast(e);if(gizmo.visible){const hit=ray.intersectObjects(gizmo.children)[0];if(hit){drag={o:selected,axis:hit.object.userData.axis,x:e.clientX,y:e.clientY};return;}}
 const h=pick(e);if(h){const o=h.o;select(o);detach(o);o.throwUntil=0;o.v.set(0,0,0);const p=groundPoint(e,o.mesh.position.y);drag={o,target:o.mesh.position.clone(),lift:space||liftMode,startY:e.clientY,startHeight:o.mesh.position.y,offset:p?o.mesh.position.clone().sub(p):new V(),lastInput:performance.now(),velocity:new V()};roll=null;stampObject(o,0,true);}else{select(null);const p=groundPoint(e);if(p&&Math.abs(p.x)<24&&Math.abs(p.z)<24)drawing={last:p.clone(),lastScreen:new THREE.Vector2(e.clientX,e.clientY),angle:null,curvature:0,length:0,ball:null};}});
canvas.addEventListener('pointermove',e=>{
 if(e.isPrimary===false)return;
 if(orbit){
  const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
  if(orbit.pan){
   const scale=(camera.top-camera.bottom)/innerHeight;
   focus.addScaledVector(new V(Math.cos(yaw),0,-Math.sin(yaw)),-dx*scale);
   focus.addScaledVector(new V(Math.sin(yaw),0,Math.cos(yaw)),-dy*scale/Math.sin(pitch));
   focus.x=clamp(focus.x,-22,22);focus.z=clamp(focus.z,-24,22);
   updateCamera();
  }else{
   const horizontalScale=orbit.left?Math.PI*1.6/canvas.getBoundingClientRect().width:.005;
   turnCamera(dx*horizontalScale,dy*.004);
  }
  orbit.x=e.clientX;orbit.y=e.clientY;
  return;
 }
 if(garden?.pointerMove(e))return;
 if(drag){if(drag.axis!==undefined){drag.o.mesh.rotation[['x','y','z'][drag.axis]]+=((e.clientX-drag.x)-(e.clientY-drag.y))*.012;drag.x=e.clientX;drag.y=e.clientY;garden?.signal('rotate');return;}const p=groundPoint(e,drag.startHeight);if(!p)return;p.add(drag.offset);drag.lift=drag.lift||space||liftMode;p.x=clamp(p.x,-24,24);p.z=clamp(p.z,-24,24);p.y=drag.lift?Math.max(drag.o.r+.25,drag.startHeight+(drag.startY-e.clientY)*view/innerHeight*1.45):field.sample(p.x,p.z)+drag.o.r*.82;drag.target.copy(p);drag.lastInput=performance.now();return;}
 if(drawing){const p=groundPoint(e);if(!p)return;const d=p.distanceTo(drawing.last),dx=e.clientX-drawing.lastScreen.x,dy=e.clientY-drawing.lastScreen.y;if(Math.hypot(dx,dy)<2)return;const angle=Math.atan2(dy,dx);if(drawing.angle!==null){const turn=Math.atan2(Math.sin(angle-drawing.angle),Math.cos(angle-drawing.angle));drawing.curvature+=Math.abs(turn);}drawing.angle=angle;drawing.length+=Math.min(d,.3);drawing.last.copy(p);drawing.lastScreen.set(e.clientX,e.clientY);
  // The first visible amount is a tiny gathering of powder at the CURRENT cursor, never a pop at the initial click.
  if(!drawing.ball&&drawing.curvature>.23&&drawing.length>.07){drawing.ball=create('snow',p.x,p.z,.018);drawing.ball.forming=true;select(drawing.ball);}
  if(drawing.ball){const o=drawing.ball;const angularWeight=clamp(drawing.curvature/1.2,.25,1);o.r=C.formRadius(o.r,Math.min(d,.4)*angularWeight);o.visual.scale.setScalar(o.r);o.mesh.position.set(p.x,field.sample(p.x,p.z)+o.r*.82,p.z);o.integrity=C.resistance(o.r);if(o.r>.07)stampObject(o,0,false);if(o.r>.12)garden?.signal('form');}return;}
 if(roll){const p=groundPoint(e,roll.o.mesh.position.y);if(p){p.x=clamp(p.x,-24,24);p.z=clamp(p.z,-24,24);roll.target.copy(p);}}});
function release(e){if(e?.isPrimary===false)return;if(orbit){orbit=null;return;}if(garden?.pointerUp())return;if(drawing?.ball){drawing.ball.forming=false;stampObject(drawing.ball,0,true);}if(drag&&drag.axis===undefined&&objects.includes(drag.o)){const o=drag.o,speed=performance.now()-drag.lastInput<140?drag.velocity.length():0;let attach=null;
 if(drag.lift&&speed<3)for(const b of objects){if(b===o||b.type!=='snow'||ancestor(b,o))continue;const d=o.mesh.position.distanceTo(b.mesh.position);if(d<b.r+o.r+.35&&o.mesh.position.y>b.mesh.position.y+ (o.type==='snow'?b.r*.35:-b.r)){if(!attach||d<attach.d)attach={b,d};}}
 if(attach){const b=attach.b;if(o.type==='snow')o.mesh.position.set(b.mesh.position.x,b.mesh.position.y+b.r*.91+o.r*.89,b.mesh.position.z);else{const dir=o.mesh.position.clone().sub(b.mesh.position).normalize();o.mesh.position.copy(b.mesh.position).addScaledVector(dir,b.r*.93);o.mesh.lookAt(o.mesh.position.clone().add(dir));}o.parent=b;o.offset.copy(o.mesh.position).sub(b.mesh.position);o.v.set(0,0,0);if(o.type==='snow')garden?.signal('stack');else attachAccessory(o,b,o.mesh.position.clone());}
 else if(drag.lift&&speed>1){o.v.copy(drag.velocity).clampLength(0,17);o.v.y=Math.max(.6,o.v.y);o.throwUntil=simTime+5;garden?.signal('throw');}else{o.v.set(0,0,0);if(!drag.lift)stampObject(o,0,true);}}
 drag=null;drawing=null;}
canvas.addEventListener('pointerup',release);
canvas.addEventListener('pointercancel',e=>{if(e.isPrimary===false)return;garden?.pointerUp(true);release(e);});
canvas.addEventListener('wheel',e=>{
 e.preventDefault();
 if(!e.deltaY)return;
 const now=performance.now();
 if(!cameraMode){
  const hit=garden?.active?null:pick(e);
  const rolling=roll&&now-roll.time<500;
  if(rolling||hit?.o.type==='snow'){
   const o=rolling?roll.o:hit.o;
   if(!roll||roll.o!==o){
    detach(o);
    o.throwUntil=0;
    roll={o,target:o.mesh.position.clone(),time:now};
   }
   roll.time=now;
   select(o);
   return;
  }
 }
 const pixelsPerUnit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
 const scroll=clamp(e.deltaY*pixelsPerUnit,-120,120);
 view=clamp(view*Math.exp(scroll*.00045),7,42);
 updateCamera();
},{passive:false});
window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();space=true;}if(e.code==='KeyR'&&!e.repeat)rotateToggle();if(e.code==='Escape'){if(cameraMode)setCameraMode(false);garden?.setMode(false);rotationMode=false;$('#rotate').setAttribute('aria-pressed','false');select(null);}if(e.code==='Delete'&&selected)remove(selected);});window.addEventListener('keyup',e=>{if(e.code==='Space')space=false;});window.addEventListener('blur',()=>{space=false;garden?.pointerUp(true);release();roll=null;});
document.querySelectorAll('[data-item]').forEach(b=>{b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',b.dataset.item);e.dataTransfer.effectAllowed='copy';});b.addEventListener('click',()=>{const o=create(b.dataset.item,1,3);stampObject(o);select(o);});});canvas.addEventListener('dragover',e=>e.preventDefault());canvas.addEventListener('drop',e=>{e.preventDefault();const type=e.dataTransfer.getData('text/plain');if(!['carrot','branch','button','stone','hat','scarf','bucket'].includes(type))return;const h=pick(e),p=groundPoint(e);if(!p)return;const o=create(type,clamp(p.x,-24,24),clamp(p.z,-24,24));if(h?.o.type==='snow'){attachAccessory(o,h.o,h.point);}else stampObject(o);select(o);});
$('#seed').onclick=()=>{const o=create('snow',-2+Math.random()*4,3+Math.random(),.28);stampObject(o);select(o);};$('#lift').onclick=()=>{liftMode=!liftMode;$('#lift').setAttribute('aria-pressed',liftMode);};$('#rotate').onclick=rotateToggle;
function setup(){const b=create('snow',1,-1,1.06);stampObject(b);b.mesh.position.y=field.sample(1,-1)+b.r*.84;const m=create('snow',1,-1,.73,b.mesh.position.y+b.r*.91+.73*.89),h=create('snow',1,-1,.5,m.mesh.position.y+.73*.91+.5*.89);m.parent=b;m.offset.copy(m.mesh.position).sub(b.mesh.position);h.parent=m;h.offset.copy(h.mesh.position).sub(m.mesh.position);
 for(const x of [-.17,.17]){const eye=create('button',1+x,-.57);eye.mesh.position.y=h.mesh.position.y+.06;eye.parent=h;eye.offset.copy(eye.mesh.position).sub(h.mesh.position);}const nose=create('carrot',1,-.5);nose.mesh.position.y=h.mesh.position.y-.08;nose.parent=h;nose.offset.copy(nose.mesh.position).sub(h.mesh.position);
 for(const y of [-.19,.16]){const c=create('button',1,-.31);c.mesh.position.y=m.mesh.position.y+y;c.parent=m;c.offset.copy(c.mesh.position).sub(m.mesh.position);}
 for(const sign of [-1,1]){const arm=create('branch',1+sign*.99,-1);arm.mesh.position.y=m.mesh.position.y;arm.mesh.rotation.z=sign*1.25;arm.parent=m;arm.offset.copy(arm.mesh.position).sub(m.mesh.position);}
 const cap=create('hat',1,-1);attachAccessory(cap,h,h.mesh.position);const scarf=create('scarf',1,-1);attachAccessory(scarf,m,m.mesh.position);
 for(const [x,z,r] of [[-3.5,1.5,.62],[-1.6,4,.35],[4.3,2.7,.47]]){const o=create('snow',x,z,r);stampObject(o);o.mesh.position.y=field.sample(x,z)+r*.84;}const rock=create('stone',-4,-2);stampObject(rock);const twig=create('branch',3,-3.2);twig.mesh.rotation.z=1.1;stampObject(twig);}
$('#reset').onclick=()=>{garden?.reset();objects.slice().forEach(remove);particles.forEach(p=>scene.remove(p.m));particles.length=0;field.reset();contacts.clear();roll=drag=drawing=null;setup();};$('#photo').onclick=()=>{renderer.render(scene,camera);const a=document.createElement('a');a.download='snow-atelier.png';a.href=canvas.toDataURL('image/png');a.click();};
function moveOnSnow(o,desired,dt,growing){const prev=o.mesh.position.clone(),d=desired.clone().sub(prev);d.y=0;const length=Math.min(d.length(),3.2*dt);if(length<.00001){o.v.set(0,0,0);return;}d.normalize();o.mesh.position.addScaledVector(d,length);if(growing){o.r=C.growRadius(o.r,length);o.travel+=length;if(o.travel>.6)garden?.signal('roll');o.integrity=Math.min(C.resistance(o.r),o.integrity+length*.002);o.mesh.rotateOnWorldAxis(new V(d.z,0,-d.x),length/o.r);}stampObject(o);o.mesh.position.y=field.sample(o.mesh.position.x,o.mesh.position.z)+supportHeight(o);o.v.copy(o.mesh.position).sub(prev).divideScalar(dt);}
function step(dt){simTime+=dt;const now=performance.now();if(roll&&now-roll.time>480){roll.o.v.set(0,0,0);roll=null;}
 if(roll&&objects.includes(roll.o))moveOnSnow(roll.o,roll.target,dt,true);
 if(drag&&drag.axis===undefined&&objects.includes(drag.o)){const o=drag.o,prev=o.mesh.position.clone();const delta=drag.target.clone().sub(prev),length=delta.length();if(length>.0001)o.mesh.position.addScaledVector(delta,Math.min(1,dt*27,dt*18/length));o.v.copy(o.mesh.position).sub(prev).divideScalar(dt);if(length>.01)drag.velocity.lerp(o.v,.38);else drag.velocity.multiplyScalar(Math.exp(-dt*16));if(!drag.lift){stampObject(o);o.mesh.position.y=field.sample(o.mesh.position.x,o.mesh.position.z)+supportHeight(o);}}
 for(const o of [...objects]){o.squash*=Math.exp(-dt*3.5);if(o.type==='snow')o.visual.scale.set(o.r*(1+o.squash*.45),o.r*(1-o.squash),o.r*(1+o.squash*.45));if(o.parent){if(objects.includes(o.parent)){o.mesh.position.copy(o.parent.mesh.position).add(o.offset);o.v.copy(o.parent.v);continue;}detach(o);}if(o.forming||drag?.o===o||roll?.o===o)continue;
  o.v.y-=9.8*dt;o.mesh.position.addScaledVector(o.v,dt);const p=o.mesh.position;p.x=clamp(p.x,-24,24);p.z=clamp(p.z,-24,24);const floor=field.sample(p.x,p.z)+supportHeight(o);
  if(p.y<=floor){const impact=-o.v.y;if(!o.grounded||impact>.8){stampObject(o,impact,true);if(impact>1.1){dent(o,p.clone().add(new V(0,-o.r,0)),Math.min(.5,impact*.035),C.resistance(o.r)*Math.pow(Math.max(0,impact-7)/15,2)*.3);burst(p,12,impact*.22);}if(o.type==='snow'&&o.integrity<=0){shatter(o);continue;}}p.y=field.sample(p.x,p.z)+supportHeight(o);o.v.y=0;o.grounded=true;o.throwUntil=Math.min(o.throwUntil,simTime+.12);const travel=Math.hypot(o.v.x,o.v.z)*dt;if(travel>.001){stampObject(o);o.mesh.rotation.x+=o.v.z*dt/o.r;o.mesh.rotation.z-=o.v.x*dt/o.r;if(o.type==='snow'){o.r=C.growRadius(o.r,travel);o.travel+=travel;}}o.v.x*=Math.exp(-dt*3.8);o.v.z*=Math.exp(-dt*3.8);}else o.grounded=false;
 }
 const list=[...objects];for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(objects.includes(list[i])&&objects.includes(list[j]))collide(list[i],list[j],dt);
 for(const o of objects){if(o.parent)o.mesh.position.copy(o.parent.mesh.position).add(o.offset);else garden?.resolve(o);}
}
setup();syncField();if(typeof WinterGarden!=='undefined')garden=WinterGarden.create({THREE,scene,camera,canvas,painted,snowMat,woodMat,part,field,objects,winterLight,daySky,groundPoint,pick,select,create,remove,cancelManipulation:()=>{if(drawing?.ball)drawing.ball.forming=false;drag=drawing=roll=null;},hideRotation:()=>{rotationMode=false;gizmo.visible=false;$('#rotate').setAttribute('aria-pressed','false');}});let previous=performance.now(),accumulator=0,frame=0;
function animate(now){requestAnimationFrame(animate);const elapsed=Math.min((now-previous)/1000,.05);previous=now;accumulator+=elapsed;while(accumulator>=1/120){step(1/120);accumulator-=1/120;}if(++frame%2===0)syncField();
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=elapsed;p.v.y-=6*elapsed;p.m.position.addScaledVector(p.v,elapsed);if(p.life<=0){scene.remove(p.m);particles.splice(i,1);}}
 garden?.update(now);if(selected){gizmo.position.copy(selected.mesh.position);gizmo.scale.setScalar(selected.r+.25);}renderer.render(scene,camera);
}
requestAnimationFrame(animate);window.addEventListener('resize',()=>{updateCamera();renderer.setSize(innerWidth,innerHeight);});
// Read-only diagnostics expose state for verification, not commands.
window.snowAtelier={get objects(){return objects;},field,renderer,scene,camera,get garden(){return garden;},get stats(){return {objects:objects.length,terrainRevision:field.revision,formingRadius:drawing?.ball?.r??null,rollingDistance:roll?.o?.travel??null};}};



