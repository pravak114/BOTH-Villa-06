'use strict';
const stops=house.rooms;
const levels=[0,-1.65,-3.15,-6.3];
const getLevel=y=>y===0?0:y===-6.3?2:1;
const areas=levels.map(y=>({
 slabs:house.floors.filter(a=>a[0]==y),blocks:house.obstacles.filter(a=>a[0]==y),
 names:house.zones.filter(a=>a[0]==y)
}));
const inside=(x,z,x1,z1,x2,z2)=>x>=x1&&x<=x2&&z>=z1&&z<=z2;
const standOn=(a,x,z)=>a.slabs.some(r=>inside(x,z,r[1],r[2],r[3],r[4]));
function allowed(y,x,z,r=.132){
 if(y===-6.3&&x>-.01-r&&z>-.01-r)return false;
 const a=areas[levels.indexOf(y)];
 if(!standOn(a,x,z)||!standOn(a,x+r,z)||!standOn(a,x-r,z)||!standOn(a,x,z+r)||!standOn(a,x,z-r))return false;
 for(let q of a.blocks){
 let d=q[5]?r*.82:r;
 if(x<=q[1]-d||z<=q[2]-d||x>=q[3]+d||z>=q[4]+d)continue;
 let u=Math.max(0,q[1]-x,x-q[3]),v=Math.max(0,q[2]-z,z-q[4]);
 if(u*u+v*v<d*d)return false
 }return true
}
function locate(y,x,z){let p=areas[levels.indexOf(y)].names.find(q=>inside(x,z,q[2],q[3],q[4],q[5]));return p?p[1]:['Upper gallery','Half-landing','Bedroom landing','Lower landing'][levels.indexOf(y)]}
function moveBy(cam,dx,dz){
 let n=Math.ceil(Math.hypot(dx,dz)/.035);
 for(let i=0;i<n;i++){
 if(allowed(cam.floor,cam.x+dx/n,cam.z))cam.x+=dx/n;
 if(allowed(cam.floor,cam.x,cam.z+dz/n))cam.z+=dz/n
 }}
