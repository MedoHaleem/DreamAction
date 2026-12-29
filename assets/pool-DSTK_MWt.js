import{Bn as e,Br as t,Bt as n,Cn as r,Et as i,Kt as a,Lr as o,Mt as s,Nn as c,Pn as l,Tt as u,Xt as d,Zr as f,an as p,cn as m,dn as h,in as g,jr as _,kn as v,kt as y,ln as b,sn as x,un as S,vn as C,wn as w,yn as T}from"./shaders-DpYS_Inp.js";import{t as E}from"./three.module-C4j44Pp4.js";var D=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),O=1234567,k=Math.PI/180,A=180/Math.PI;function j(e,t,n){return Math.max(t,Math.min(n,e))}function M(e,t){return(e%t+t)%t}function N(e,t,n){return(1-n)*e+n*t}var P={DEG2RAD:k,RAD2DEG:A,generateUUID:function(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(D[e&255]+D[e>>8&255]+D[e>>16&255]+D[e>>24&255]+`-`+D[t&255]+D[t>>8&255]+`-`+D[t>>16&15|64]+D[t>>24&255]+`-`+D[n&63|128]+D[n>>8&255]+`-`+D[n>>16&255]+D[n>>24&255]+D[r&255]+D[r>>8&255]+D[r>>16&255]+D[r>>24&255]).toLowerCase()},clamp:j,euclideanModulo:M,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:N,damp:function(e,t,n,r){return N(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(M(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(O=e);let t=O+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*k},radToDeg:function(e){return e*A},isPowerOfTwo:function(e){return!(e&e-1)&&e!==0},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log(e)/Math.LN2)},floorPowerOfTwo:function(e){return 2**Math.floor(Math.log(e)/Math.LN2)},setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:console.warn(`../math.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:function(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*0xffffffff);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*0x7fffffff);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw Error(`Invalid component type.`)}},denormalize:function(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/0xffffffff;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/0x7fffffff,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw Error(`Invalid component type.`)}}},F=class e{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(o===0)e[t+0]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u;else if(o===1)e[t+0]=d,e[t+1]=f,e[t+2]=p,e[t+3]=m;else{if(u!==m||s!==d||c!==f||l!==p){let e=1-o,t=s*d+c*f+l*p+u*m,n=t>=0?1:-1,r=1-t*t;if(r>2**-52){let i=Math.sqrt(r),a=Math.atan2(i,t*n);e=Math.sin(e*a)/i,o=Math.sin(o*a)/i}let i=o*n;if(s=s*e+d*i,c=c*e+f*i,l=l*e+p*i,u=u*e+m*i,e===1-o){let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new e(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:console.warn(`../math.Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<2**-52?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(j(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let n=this._x,r=this._y,i=this._z,a=this._w,o=a*e._w+n*e._x+r*e._y+i*e._z;if(o<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,o=-o):this.copy(e),o>=1)return this._w=a,this._x=n,this._y=r,this._z=i,this;let s=1-o*o;if(s<=2**-52){let e=1-t;return this._w=e*a+t*this._w,this._x=e*n+t*this._x,this._y=e*r+t*this._y,this._z=e*i+t*this._z,this.normalize(),this}let c=Math.sqrt(s),l=Math.atan2(c,o),u=Math.sin((1-t)*l)/c,d=Math.sin(t*l)/c;return this._w=a*u+this._w*d,this._x=n*u+this._x*d,this._y=r*u+this._y*d,this._z=i*u+this._z*d,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},I=class e{constructor(t=0,n=0,r=0){this.isVector3=!0,e.prototype.isVector3=!0,this.x=t,this.y=n,this.z=r}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`index is out of range: `+e)}}clone(){return new e(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(te.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(te.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ee.copy(this).projectOnVector(e),this.sub(ee)}reflect(e){return this.sub(ee.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(j(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}abs(){return this.x=Math.abs(this.x),this.y=Math.abs(this.y),this.z=Math.abs(this.z),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ee=new I,te=new F,ne=2e3,L=class e{constructor(t,n,r,i,a,o,s,c,l,u,d,f,p,m,h,g){this.isMatrix4=!0,e.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,r,i,a,o,s,c,l,u,d,f,p,m,h,g)}extractPosition(e){return console.warn(`THREE.Matrix4: .extractPosition() has been renamed to .copyPosition().`),this.copyPosition(e)}multiplyToArray(e,t,n){return console.error(`THREE.Matrix4: .multiplyToArray() has been removed.`),this}setRotationFromQuaternion(e){return this.makeRotationFromQuaternion(e)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,n=e.elements,r=1/R.setFromMatrixColumn(e,0).length(),i=1/R.setFromMatrixColumn(e,1).length(),a=1/R.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(re,e,ie)}lookAt(e,t,n){let r=this.elements;return V.subVectors(e,t),V.lengthSq()===0&&(V.z=1),V.normalize(),B.crossVectors(n,V),B.lengthSq()===0&&(Math.abs(n.z)===1?V.x+=1e-4:V.z+=1e-4,V.normalize(),B.crossVectors(n,V)),B.normalize(),ae.crossVectors(V,B),r[0]=B.x,r[4]=ae.x,r[8]=V.x,r[1]=B.y,r[5]=ae.y,r[9]=V.y,r[2]=B.z,r[6]=ae.z,r[10]=V.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],F=r[11],I=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*F,i[12]=a*w+o*O+s*M+c*I,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*F,i[13]=l*w+u*O+d*M+f*I,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*F,i[14]=p*w+m*O+h*M+g*I,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*F,i[15]=_*w+v*O+y*M+b*I,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15];return p*(+i*s*u-r*c*u-i*o*d+n*c*d+r*o*f-n*s*f)+m*(+t*s*f-t*c*d+i*a*d-r*a*f+r*c*l-i*s*l)+h*(+t*c*u-t*o*f-i*a*u+n*a*f+i*o*l-n*c*l)+g*(-r*o*l-t*s*u+t*o*d+r*a*u-n*a*d+n*s*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=u*h*c-m*d*c+m*s*f-o*h*f-u*s*g+o*d*g,v=p*d*c-l*h*c-p*s*f+a*h*f+l*s*g-a*d*g,y=l*m*c-p*u*c+p*o*f-a*m*f-l*o*g+a*u*g,b=p*u*s-l*m*s-p*o*d+a*m*d+l*o*h-a*u*h,x=t*_+n*v+r*y+i*b;if(x===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let S=1/x;return e[0]=_*S,e[1]=(m*d*i-u*h*i-m*r*f+n*h*f+u*r*g-n*d*g)*S,e[2]=(o*h*i-m*s*i+m*r*c-n*h*c-o*r*g+n*s*g)*S,e[3]=(u*s*i-o*d*i-u*r*c+n*d*c+o*r*f-n*s*f)*S,e[4]=v*S,e[5]=(l*h*i-p*d*i+p*r*f-t*h*f-l*r*g+t*d*g)*S,e[6]=(p*s*i-a*h*i-p*r*c+t*h*c+a*r*g-t*s*g)*S,e[7]=(a*d*i-l*s*i+l*r*c-t*d*c-a*r*f+t*s*f)*S,e[8]=y*S,e[9]=(p*u*i-l*m*i-p*n*f+t*m*f+l*n*g-t*u*g)*S,e[10]=(a*m*i-p*o*i+p*n*c-t*m*c-a*n*g+t*o*g)*S,e[11]=(l*o*i-a*u*i-l*n*c+t*u*c+a*n*f-t*o*f)*S,e[12]=b*S,e[13]=(l*m*r-p*u*r+p*n*d-t*m*d-l*n*h+t*u*h)*S,e[14]=(p*o*r-a*m*r-p*n*s+t*m*s+a*n*h-t*o*h)*S,e[15]=(a*u*r-l*o*r+l*n*s-t*u*s-a*n*d+t*o*d)*S,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements,i=R.set(r[0],r[1],r[2]).length(),a=R.set(r[4],r[5],r[6]).length(),o=R.set(r[8],r[9],r[10]).length();this.determinant()<0&&(i=-i),e.x=r[12],e.y=r[13],e.z=r[14],z.copy(this);let s=1/i,c=1/a,l=1/o;return z.elements[0]*=s,z.elements[1]*=s,z.elements[2]*=s,z.elements[4]*=c,z.elements[5]*=c,z.elements[6]*=c,z.elements[8]*=l,z.elements[9]*=l,z.elements[10]*=l,t.setFromRotationMatrix(z),n.x=i,n.y=a,n.z=o,this}makePerspective(e,t,n,r,i,a,o=ne){let s=this.elements,c=2*i/(t-e),l=2*i/(n-r),u=(t+e)/(t-e),d=(n+r)/(n-r),f,p;if(o===2e3)f=-(a+i)/(a-i),p=-2*a*i/(a-i);else if(o===2001)f=-a/(a-i),p=-a*i/(a-i);else throw Error(`Matrix4.makePerspective(): Invalid coordinate system: `+o);return s[0]=c,s[4]=0,s[8]=u,s[12]=0,s[1]=0,s[5]=l,s[9]=d,s[13]=0,s[2]=0,s[6]=0,s[10]=f,s[14]=p,s[3]=0,s[7]=0,s[11]=-1,s[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=ne){let s=this.elements,c=1/(t-e),l=1/(n-r),u=1/(a-i),d=(t+e)*c,f=(n+r)*l,p,m;if(o===2e3)p=(a+i)*u,m=-2*u;else if(o===2001)p=i*u,m=-1*u;else throw Error(`../math.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return s[0]=2*c,s[4]=0,s[8]=0,s[12]=-d,s[1]=0,s[5]=2*l,s[9]=0,s[13]=-f,s[2]=0,s[6]=0,s[10]=m,s[14]=-p,s[3]=0,s[7]=0,s[11]=0,s[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},R=new I,z=new L,re=new I(0,0,0),ie=new I(1,1,1),B=new I,ae=new I,V=new I,oe=new L,se=new F,ce=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new e(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(j(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-j(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(j(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-j(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(j(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-j(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:console.warn(`../math.Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return oe.makeRotationFromQuaternion(e),this.setFromRotationMatrix(oe,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return se.setFromEuler(this),this.setFromQuaternion(se,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(e){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ce.DEFAULT_ORDER=`XYZ`;var le=class e{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`index is out of range: `+e)}}clone(){return new e(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(j(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};le.isVector2=!0;var H=class e{constructor(t=0,n=0,r=0,i=1){e.prototype.isVector4=!0,this.x=t,this.y=n,this.z=r,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`index is out of range: `+e)}}clone(){return new e(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ue=class e{constructor(t,n,r,i,a,o,s,c,l){e.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,r,i,a,o,s,c,l)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return this.premultiply(de.makeScale(e,t)),this}rotate(e){return this.premultiply(de.makeRotation(-e)),this}translate(e,t){return this.premultiply(de.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new e().fromArray(this.elements)}},de=new ue,U;{let e=U||={};e[e.Random=0]=`Random`,e[e.Loop=1]=`Loop`,e[e.PingPong=2]=`PingPong`,e[e.Burst=3]=`Burst`}function W(e,t,n,r){let i;switch(U.Random===e?t=Math.random():U.Burst===e&&r.isBursting&&(t=r.burstParticleIndex/r.burstParticleCount),i=n>0?Math.floor(t/n)*n:t,e){case U.Loop:i%=1;break;case U.PingPong:i=Math.abs(i%2-1)}return i}var et=class e{constructor(e,t,n,r){this.p=[e,t,n,r]}genValue(e){let t=e*e,n=e*e*e,r=1-e,i=r*r,a=i*r;return this.p[0]*a+this.p[1]*i*e*3+this.p[2]*r*t*3+this.p[3]*n}derivativeCoefficients(e){let t=[];for(let n=e,r=n.length-1;r>0;r--){let e=[];for(let t=0;t<r;t++){let i=r*(n[t+1]-n[t]);e.push(i)}t.push(e),n=e}return t}getSlope(e){let t=this.derivativeCoefficients(this.p)[0],n=1-e,r=n*n,i=n*e*2,a=e*e;return r*t[0]+i*t[1]+a*t[2]}controlCurve(e,t){this.p[1]=e/3+this.p[0],this.p[2]=this.p[3]-t/3}hull(e){let t=this.p,n=[],r,i=0,a=0,o=0,s=[];for(s[i++]=t[0],s[i++]=t[1],s[i++]=t[2],s[i++]=t[3];t.length>1;){for(n=[],a=0,o=t.length-1;a<o;a++)r=e*t[a]+(1-e)*t[a+1],s[i++]=r,n.push(r);t=n}return s}split(t){let n=this.hull(t);return{left:new e(n[0],n[4],n[7],n[9]),right:new e(n[9],n[8],n[6],n[3]),span:n}}clone(){return new e(this.p[0],this.p[1],this.p[2],this.p[3])}toJSON(){return{p0:this.p[0],p1:this.p[1],p2:this.p[2],p3:this.p[3]}}static fromJSON(t){return new e(t.p0,t.p1,t.p2,t.p3)}},tt=e=>({r:e.x,g:e.y,b:e.z,a:e.w}),nt=e=>new H(e.r,e.g,e.b,e.a),rt=(e,t)=>{switch(t){case`Vector3`:return new I(e.x,e.y,e.z);case`Vector4`:return new H(e.x,e.y,e.z,e.w);case`Color`:return new I(e.r,e.g,e.b);default:return e}},it=(e,t)=>{switch(t){case`Vector3`:return{x:e.x,y:e.y,z:e.z};case`Vector4`:return{x:e.x,y:e.y,z:e.z,w:e.w};case`Color`:return{r:e.x,g:e.y,b:e.z};default:return e}},at=class e{constructor(e,t){this.a=e,this.b=t,this.type=`value`}startGen(e){}genColor(e,t){let n=Math.random();return t.copy(this.a).lerp(this.b,n)}toJSON(){return{type:`RandomColor`,a:tt(this.a),b:tt(this.b)}}static fromJSON(t){return new e(nt(t.a),nt(t.b))}clone(){return new e(this.a.clone(),this.b.clone())}},ot=class e{constructor(e,t){this.a=e,this.b=t,this.indexCount=-1,this.type=`value`}startGen(e){this.indexCount=e.length,e.push(Math.random())}genColor(e,t){return this.indexCount===-1&&this.startGen(e),t.copy(this.a).lerp(this.b,e[this.indexCount])}toJSON(){return{type:`ColorRange`,a:tt(this.a),b:tt(this.b)}}static fromJSON(t){return new e(nt(t.a),nt(t.b))}clone(){return new e(this.a.clone(),this.b.clone())}},st=class e{constructor(e,t){this.subType=t,this.type=`function`,this.keys=e}findKey(e){let t=0,n=0,r=this.keys.length-1;for(;n+1<r;)if(t=Math.floor((n+r)/2),e<this.getStartX(t))r=t-1;else if(e>this.getEndX(t))n=t+1;else return t;for(let t=n;t<=r;t++)if(e>=this.getStartX(t)&&e<=this.getEndX(t))return t;return-1}getStartX(e){return this.keys[e][1]}getEndX(e){return e+1<this.keys.length?this.keys[e+1][1]:1}genValue(e,t){let n=this.findKey(t);return this.subType===`Number`?n===-1?this.keys[0][0]:n+1>=this.keys.length?this.keys[this.keys.length-1][0]:(this.keys[n+1][0]-this.keys[n][0])*((t-this.getStartX(n))/(this.getEndX(n)-this.getStartX(n)))+this.keys[n][0]:n===-1?e.copy(this.keys[0][0]):n+1>=this.keys.length?e.copy(this.keys[this.keys.length-1][0]):e.copy(this.keys[n][0]).lerp(this.keys[n+1][0],(t-this.getStartX(n))/(this.getEndX(n)-this.getStartX(n)))}toJSON(){return this.keys[0][0].constructor.name,{type:`CLinearFunction`,subType:this.subType,keys:this.keys.map(([e,t])=>({value:it(e,this.subType),pos:t}))}}static fromJSON(t){return new e(t.keys.map(e=>[rt(e.value,t.subType),e.pos]),t.subType)}clone(){return this.subType===`Number`?new e(this.keys.map(([e,t])=>[e,t]),this.subType):new e(this.keys.map(([e,t])=>[e.clone(),t]),this.subType)}},ct=new I,lt=class e{constructor(e=[[new I(0,0,0),0],[new I(1,1,1),0]],t=[[1,0],[1,1]]){this.type=`function`,this.color=new st(e,`Color`),this.alpha=new st(t,`Number`)}genColor(e,t,n){return this.color.genValue(ct,n),t.set(ct.x,ct.y,ct.z,this.alpha.genValue(1,n))}toJSON(){return{type:`Gradient`,color:this.color.toJSON(),alpha:this.alpha.toJSON()}}static fromJSON(t){if(t.functions){let n=t.functions.map(e=>[ot.fromJSON(e.function).a,e.start]);return t.functions.length>0&&n.push([ot.fromJSON(t.functions[t.functions.length-1].function).b,1]),new e(n.map(e=>[new I(e[0].x,e[0].y,e[0].z),e[1]]),n.map(e=>[e[0].w,e[1]]))}{let n=new e;return n.alpha=st.fromJSON(t.alpha),n.color=st.fromJSON(t.color),n}}clone(){let t=new e;return t.alpha=this.alpha.clone(),t.color=this.color.clone(),t}startGen(e){}},ut=new H,dt=class e{constructor(e,t){this.indexCount=0,this.type=`function`,this.gradient1=e,this.gradient2=t}startGen(e){this.indexCount=e.length,e.push(Math.random())}genColor(e,t,n){return this.gradient1.genColor(e,t,n),this.gradient2.genColor(e,ut,n),e&&e[this.indexCount]!==void 0?t.lerp(ut,e[this.indexCount]):t.lerp(ut,Math.random()),t}toJSON(){return{type:`RandomColorBetweenGradient`,gradient1:this.gradient1.toJSON(),gradient2:this.gradient2.toJSON()}}static fromJSON(t){return new e(lt.fromJSON(t.gradient1),lt.fromJSON(t.gradient2))}clone(){return new e(this.gradient1.clone(),this.gradient2.clone())}},en=class e{constructor(e){this.color=e,this.type=`value`}startGen(e){}genColor(e,t){return t.copy(this.color)}toJSON(){return{type:`ConstantColor`,color:tt(this.color)}}static fromJSON(t){return new e(nt(t.color))}clone(){return new e(this.color.clone())}};function tn(e){switch(e.type){case`ConstantColor`:return en.fromJSON(e);case`ColorRange`:return ot.fromJSON(e);case`RandomColor`:return at.fromJSON(e);case`Gradient`:return lt.fromJSON(e);case`RandomColorBetweenGradient`:return dt.fromJSON(e);default:return new en(new H(1,1,1,1))}}var G=class e{constructor(e){this.value=e,this.type=`value`}startGen(e){}genValue(e){return this.value}toJSON(){return{type:`ConstantValue`,value:this.value}}static fromJSON(t){return new e(t.value)}clone(){return new e(this.value)}},nn=class e{constructor(e,t){this.a=e,this.b=t,this.indexCount=-1,this.type=`value`}startGen(e){this.indexCount=e.length,e.push(Math.random())}genValue(e){return this.indexCount===-1&&this.startGen(e),P.lerp(this.a,this.b,e[this.indexCount])}toJSON(){return{type:`IntervalValue`,a:this.a,b:this.b}}static fromJSON(t){return new e(t.a,t.b)}clone(){return new e(this.a,this.b)}},rn=class{constructor(){this.functions=[]}findFunction(e){let t=0,n=0,r=this.functions.length-1;for(;n+1<r;)if(t=Math.floor((n+r)/2),e<this.getStartX(t))r=t-1;else if(e>this.getEndX(t))n=t+1;else return t;for(let t=n;t<=r;t++)if(e>=this.functions[t][1]&&e<=this.getEndX(t))return t;return-1}getStartX(e){return this.functions[e][1]}setStartX(e,t){e>0&&(this.functions[e][1]=t)}getEndX(e){return e+1<this.functions.length?this.functions[e+1][1]:1}setEndX(e,t){e+1<this.functions.length&&(this.functions[e+1][1]=t)}insertFunction(e,t){let n=this.findFunction(e);this.functions.splice(n+1,0,[t,e])}removeFunction(e){return this.functions.splice(e,1)[0][0]}getFunction(e){return this.functions[e][0]}setFunction(e,t){this.functions[e][0]=t}get numOfFunctions(){return this.functions.length}},an=class e extends rn{constructor(e=[[new et(0,1/3,1/3*2,1),0]]){super(),this.type=`function`,this.functions=e}genValue(e,t=0){let n=this.findFunction(t);return n===-1?0:this.functions[n][0].genValue((t-this.getStartX(n))/(this.getEndX(n)-this.getStartX(n)))}toSVG(e,t){if(t<1)return``;let n=[`M`,0,this.functions[0][0].p[0]].join(` `);for(let r=1/t;r<=1;r+=1/t)n=[n,`L`,r*e,this.genValue(void 0,r)].join(` `);return n}toJSON(){return{type:`PiecewiseBezier`,functions:this.functions.map(([e,t])=>({function:e.toJSON(),start:t}))}}static fromJSON(t){return new e(t.functions.map(e=>[et.fromJSON(e.function),e.start]))}clone(){return new e(this.functions.map(([e,t])=>[e.clone(),t]))}startGen(e){}};function K(e){switch(e.type){case`ConstantValue`:return G.fromJSON(e);case`IntervalValue`:return nn.fromJSON(e);case`PiecewiseBezier`:return an.fromJSON(e);default:return new G(0)}}var on=class e{constructor(){this.indexCount=0,this.type=`rotation`}startGen(e){this.indexCount=e.length,e.push(new F);let t,n,r,i,a,o;do t=Math.random()*2-1,n=Math.random()*2-1,r=t*t+n*n;while(r>1);do i=Math.random()*2-1,a=Math.random()*2-1,o=i*i+a*a;while(o>1);let s=Math.sqrt((1-r)/o);e[this.indexCount].set(t,n,s*i,s*a)}genValue(e,t,n,r){return this.indexCount===-1&&this.startGen(e),t.copy(e[this.indexCount]),t}toJSON(){return{type:`RandomQuat`}}static fromJSON(t){return new e}clone(){return new e}},sn=class e{constructor(e,t){this.axis=e,this.angle=t,this.type=`rotation`}startGen(e){this.angle.startGen(e)}genValue(e,t,n,r){return t.setFromAxisAngle(this.axis,this.angle.genValue(e,r)*n)}toJSON(){return{type:`AxisAngle`,axis:{x:this.axis.x,y:this.axis.y,z:this.axis.z},angle:this.angle.toJSON()}}static fromJSON(t){return new e(new I(t.axis.x,t.axis.y,t.axis.z),K(t.angle))}clone(){return new e(this.axis.clone(),this.angle.clone())}},cn=class e{constructor(e,t,n,r){this.angleX=e,this.angleY=t,this.angleZ=n,this.type=`rotation`,this.eular=new ce(0,0,0,r)}startGen(e){this.angleX.startGen(e),this.angleY.startGen(e),this.angleZ.startGen(e)}genValue(e,t,n,r){return this.eular.set(this.angleX.genValue(e,r)*n,this.angleY.genValue(e,r)*n,this.angleZ.genValue(e,r)*n),t.setFromEuler(this.eular)}toJSON(){return{type:`Euler`,angleX:this.angleX.toJSON(),angleY:this.angleY.toJSON(),angleZ:this.angleZ.toJSON(),eulerOrder:this.eular.order}}static fromJSON(t){return new e(K(t.angleX),K(t.angleY),K(t.angleZ),t.eulerOrder)}clone(){return new e(this.angleX,this.angleY,this.angleZ,this.eular.order)}};function ln(e){switch(e.type){case`AxisAngle`:return sn.fromJSON(e);case`Euler`:return cn.fromJSON(e);case`RandomQuat`:return on.fromJSON(e);default:return new on}}var un=class e{constructor(e,t,n){this.x=e,this.y=t,this.z=n,this.type=`vec3function`}startGen(e){this.x.startGen(e),this.y.startGen(e),this.z.startGen(e)}genValue(e,t,n){return t.set(this.x.genValue(e,n),this.y.genValue(e,n),this.z.genValue(e,n))}toJSON(){return{type:`Vector3Function`,x:this.x.toJSON(),y:this.y.toJSON(),z:this.z.toJSON()}}static fromJSON(t){return new e(K(t.x),K(t.y),K(t.z))}clone(){return new e(this.x,this.y,this.z)}};function dn(e){return e.type===`Vector3Function`?un.fromJSON(e):new un(new G(0),new G(0),new G(0))}function er(e){switch(e.type){case`ConstantValue`:case`IntervalValue`:case`PiecewiseBezier`:return K(e);case`AxisAngle`:case`RandomQuat`:case`Euler`:return ln(e);case`Vector3Function`:return dn(e);default:return new G(0)}}var tr=class e{constructor(e={}){this.type=`cone`,this.currentValue=0,this.radius=e.radius??10,this.arc=e.arc??2*Math.PI,this.thickness=e.thickness??1,this.angle=e.angle??Math.PI/6,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[]}update(e,t){U.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t)}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t),r=P.lerp(1-this.thickness,1,Math.random()),i=n*this.arc,a=Math.sqrt(r),o=Math.sin(i),s=Math.cos(i);e.position.x=a*s,e.position.y=a*o,e.position.z=0;let c=this.angle*a;e.velocity.set(0,0,Math.cos(c)).addScaledVector(e.position,Math.sin(c)).multiplyScalar(e.startSpeed),e.position.multiplyScalar(this.radius)}toJSON(){return{type:`cone`,radius:this.radius,arc:this.arc,thickness:this.thickness,angle:this.angle,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({radius:t.radius,arc:t.arc,thickness:t.thickness,angle:t.angle,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({radius:this.radius,arc:this.arc,thickness:this.thickness,angle:this.angle,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},nr=class e{constructor(e={}){this.type=`circle`,this.currentValue=0,this.radius=e.radius??10,this.arc=e.arc??2*Math.PI,this.thickness=e.thickness??1,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[]}update(e,t){this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t),r=P.lerp(1-this.thickness,1,Math.random()),i=n*this.arc;e.position.x=Math.cos(i),e.position.y=Math.sin(i),e.position.z=0,e.velocity.copy(e.position).multiplyScalar(e.startSpeed),e.position.multiplyScalar(this.radius*r)}toJSON(){return{type:`circle`,radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}};function rr(e,t){return Math.floor(Math.random()*(t-e))+e}var ir=new I(0,1,0),ar=new I(0,0,0),or=new I(1,1,1),sr=new I(0,0,1),cr=class e{constructor(e={}){this.type=`donut`,this.currentValue=0,this.radius=e.radius??10,this.arc=e.arc??2*Math.PI,this.thickness=e.thickness??1,this.donutRadius=e.donutRadius??this.radius*.2,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[],this._m1=new L}update(e,t){U.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t)}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t),r=Math.random(),i=P.lerp(1-this.thickness,1,Math.random()),a=n*this.arc,o=r*Math.PI*2,s=Math.sin(a),c=Math.cos(a);if(e.position.x=this.radius*c,e.position.y=this.radius*s,e.position.z=0,e.velocity.z=this.donutRadius*i*Math.sin(o),e.velocity.x=this.donutRadius*i*Math.cos(o)*c,e.velocity.y=this.donutRadius*i*Math.cos(o)*s,e.position.add(e.velocity),e.velocity.normalize().multiplyScalar(e.startSpeed),e.rotation instanceof F){let t=e.rotation;t.x===0&&t.y===0&&t.z===0&&t.w===1&&(this._m1.lookAt(ar,e.velocity,ir),e.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:`donut`,radius:this.radius,arc:this.arc,thickness:this.thickness,donutRadius:this.donutRadius,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({radius:t.radius,arc:t.arc,thickness:t.thickness,donutRadius:t.donutRadius,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({radius:this.radius,arc:this.arc,thickness:this.thickness,donutRadius:this.donutRadius,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},lr=class e{constructor(){this.type=`point`,this._m1=new L}update(e,t){}initialize(e){let t=Math.random(),n=Math.random(),r=t*Math.PI*2,i=Math.acos(2*n-1),a=Math.cbrt(Math.random()),o=Math.sin(r),s=Math.cos(r),c=Math.sin(i),l=Math.cos(i);if(e.velocity.x=a*c*s,e.velocity.y=a*c*o,e.velocity.z=a*l,e.velocity.multiplyScalar(e.startSpeed),e.position.setScalar(0),e.rotation instanceof F){let t=e.rotation;t.x===0&&t.y===0&&t.z===0&&t.w===1&&(this._m1.lookAt(ar,e.velocity,ir),e.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:`point`}}static fromJSON(t){return new e}clone(){return new e}},ur=class e{constructor(e={}){this.type=`sphere`,this.currentValue=0,this.radius=e.radius??10,this.arc=e.arc??2*Math.PI,this.thickness=e.thickness??1,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[],this._m1=new L}update(e,t){U.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t)}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t),r=Math.random(),i=P.lerp(1-this.thickness,1,Math.random()),a=n*this.arc,o=Math.acos(2*r-1),s=Math.sin(a),c=Math.cos(a),l=Math.sin(o),u=Math.cos(o);if(e.position.x=l*c,e.position.y=l*s,e.position.z=u,e.velocity.copy(e.position).multiplyScalar(e.startSpeed),e.position.multiplyScalar(this.radius*i),e.rotation instanceof F){let t=e.rotation;t.x===0&&t.y===0&&t.z===0&&t.w===1&&(this._m1.lookAt(ar,e.position,ir),e.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:`sphere`,radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},dr=class e{constructor(e={}){this.type=`hemisphere`,this.currentValue=0,this.radius=e.radius??10,this.arc=e.arc??2*Math.PI,this.thickness=e.thickness??1,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[],this._m1=new L}update(e,t){U.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t)}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t),r=Math.random(),i=P.lerp(1-this.thickness,1,Math.random()),a=n*this.arc,o=Math.acos(r),s=Math.sin(a),c=Math.cos(a),l=Math.sin(o),u=Math.cos(o);if(e.position.x=l*c,e.position.y=l*s,e.position.z=u,e.velocity.copy(e.position).multiplyScalar(e.startSpeed),e.position.multiplyScalar(this.radius*i),e.rotation instanceof F){let t=e.rotation;t.x===0&&t.y===0&&t.z===0&&t.w===1&&(this._m1.lookAt(ar,e.position,ir),e.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:`hemisphere`,radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},ei=class e{constructor(e={}){this.type=`grid`,this.width=e.width??1,this.height=e.height??1,this.column=e.column??10,this.row=e.row??10}initialize(e){let t=Math.floor(Math.random()*this.row),n=Math.floor(Math.random()*this.column);e.position.x=n*this.width/this.column-this.width/2,e.position.y=t*this.height/this.row-this.height/2,e.position.z=0,e.velocity.set(0,0,e.startSpeed)}toJSON(){return{type:`grid`,width:this.width,height:this.height,column:this.column,row:this.row}}static fromJSON(t){return new e(t)}clone(){return new e({width:this.width,height:this.height,column:this.column,row:this.row})}update(e,t){}},ti=class e{constructor(e={}){this.type=`rectangle`,this.currentValue=0,this.width=e.width??10,this.height=e.height??10,this.thickness=e.thickness??1,this.mode=e.mode??U.Random,this.spread=e.spread??0,this.speed=e.speed??new G(1),this.memory=[],this._m1=new L}update(e,t){this.currentValue+=this.speed.genValue(this.memory,e.emissionState.time/e.duration)*t}initialize(e,t){let n=W(this.mode,this.currentValue,this.spread,t)*(2*(this.width+this.height)),r,i;n<this.width?(r=n-this.width/2,i=-this.height/2):n<this.width+this.height?(r=this.width/2,i=n-this.width-this.height/2):n<2*this.width+this.height?(r=this.width/2-(n-this.width-this.height),i=this.height/2):(r=-this.width/2,i=this.height/2-(n-2*this.width-this.height));let a=Math.random(),o=1-this.thickness*a;if(e.position.x=r*o,e.position.y=i*o,e.position.z=0,e.velocity.x=r,e.velocity.y=i,e.velocity.z=0,e.velocity.normalize().multiplyScalar(e.startSpeed),e.rotation instanceof F){let t=e.rotation;t.x===0&&t.y===0&&t.z===0&&t.w===1&&(this._m1.lookAt(ar,e.velocity,ir),e.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:`rectangle`,width:this.width,height:this.height,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new e({width:t.width,height:t.height,thickness:t.thickness,mode:t.mode,speed:t.speed?K(t.speed):void 0,spread:t.spread})}clone(){return new e({width:this.width,height:this.height,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},ni={circle:{type:`circle`,params:[[`radius`,[`number`]],[`arc`,[`radian`]],[`thickness`,[`number`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:nr,loadJSON:nr.fromJSON},cone:{type:`cone`,params:[[`radius`,[`number`]],[`arc`,[`radian`]],[`thickness`,[`number`]],[`angle`,[`radian`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:tr,loadJSON:tr.fromJSON},donut:{type:`donut`,params:[[`radius`,[`number`]],[`arc`,[`radian`]],[`thickness`,[`number`]],[`donutRadius`,[`number`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:cr,loadJSON:cr.fromJSON},point:{type:`point`,params:[],constructor:lr,loadJSON:lr.fromJSON},sphere:{type:`sphere`,params:[[`radius`,[`number`]],[`arc`,[`radian`]],[`thickness`,[`number`]],[`angle`,[`radian`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:ur,loadJSON:ur.fromJSON},hemisphere:{type:`hemisphere`,params:[[`radius`,[`number`]],[`arc`,[`radian`]],[`thickness`,[`number`]],[`angle`,[`radian`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:dr,loadJSON:dr.fromJSON},grid:{type:`grid`,params:[[`width`,[`number`]],[`height`,[`number`]],[`rows`,[`number`]],[`column`,[`number`]]],constructor:ei,loadJSON:ei.fromJSON},rectangle:{type:`rectangle`,params:[[`width`,[`number`]],[`height`,[`number`]],[`thickness`,[`number`]],[`mode`,[`emitterMode`]],[`spread`,[`number`]],[`speed`,[`valueFunc`,`value`]]],constructor:ti,loadJSON:ti.fromJSON}};function ri(e,t){return ni[e.type].loadJSON(e,t)}var ii=class e{constructor(e){this.color=e,this.type=`ColorOverLife`}initialize(e){this.color.startGen(e.memory)}update(e,t){this.color.genColor(e.memory,e.color,e.age/e.life),e.color.x*=e.startColor.x,e.color.y*=e.startColor.y,e.color.z*=e.startColor.z,e.color.w*=e.startColor.w}frameUpdate(e){}toJSON(){return{type:this.type,color:this.color.toJSON()}}static fromJSON(t){return new e(tn(t.color))}clone(){return new e(this.color.clone())}reset(){}},ai=class e{constructor(e){this.angularVelocity=e,this.type=`RotationOverLife`}initialize(e){typeof e.rotation==`number`&&this.angularVelocity.startGen(e.memory)}update(e,t){typeof e.rotation==`number`&&(e.rotation+=t*this.angularVelocity.genValue(e.memory,e.age/e.life))}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON()}}static fromJSON(t){return new e(K(t.angularVelocity))}frameUpdate(e){}clone(){return new e(this.angularVelocity.clone())}reset(){}},oi=class e{constructor(e){this.angularVelocity=e,this.type=`Rotation3DOverLife`,this.tempQuat=new F,this.tempQuat2=new F}initialize(e){e.rotation instanceof F&&(e.angularVelocity=new F,this.angularVelocity.startGen(e.memory))}update(e,t){e.rotation instanceof F&&(this.angularVelocity.genValue(e.memory,this.tempQuat,t,e.age/e.life),e.rotation.multiply(this.tempQuat))}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON()}}static fromJSON(t){return new e(ln(t.angularVelocity))}frameUpdate(e){}clone(){return new e(this.angularVelocity.clone())}reset(){}},si=class e{initialize(e,t){this.ps=t,this.x.startGen(e.memory),this.y.startGen(e.memory),this.z.startGen(e.memory)}constructor(e,t,n){this.x=e,this.y=t,this.z=n,this.type=`ForceOverLife`,this._temp=new I,this._tempScale=new I,this._tempQ=new F}update(e,t){this._temp.set(this.x.genValue(e.memory,e.age/e.life),this.y.genValue(e.memory,e.age/e.life),this.z.genValue(e.memory,e.age/e.life)),this.ps.worldSpace||this._temp.multiply(this._tempScale).applyQuaternion(this._tempQ),e.velocity.addScaledVector(this._temp,t)}toJSON(){return{type:this.type,x:this.x.toJSON(),y:this.y.toJSON(),z:this.z.toJSON()}}static fromJSON(t){return new e(K(t.x),K(t.y),K(t.z))}frameUpdate(e){if(this.ps&&!this.ps.worldSpace){let e=this._temp,t=this._tempQ,n=this._tempScale;this.ps.emitter.matrixWorld.decompose(e,t,n),t.invert(),n.set(1/n.x,1/n.y,1/n.z)}}clone(){return new e(this.x.clone(),this.y.clone(),this.z.clone())}reset(){}},ci=class e{initialize(e){this.size.startGen(e.memory)}constructor(e){this.size=e,this.type=`SizeOverLife`}update(e){this.size instanceof un?this.size.genValue(e.memory,e.size,e.age/e.life).multiply(e.startSize):e.size.copy(e.startSize).multiplyScalar(this.size.genValue(e.memory,e.age/e.life))}toJSON(){return{type:this.type,size:this.size.toJSON()}}static fromJSON(t){return new e(er(t.size))}frameUpdate(e){}clone(){return new e(this.size.clone())}reset(){}},li=class e{initialize(e){this.speed.startGen(e.memory)}constructor(e){this.speed=e,this.type=`SpeedOverLife`}update(e){e.speedModifier=this.speed.genValue(e.memory,e.age/e.life)}toJSON(){return{type:this.type,speed:this.speed.toJSON()}}static fromJSON(t){return new e(K(t.speed))}frameUpdate(e){}clone(){return new e(this.speed.clone())}reset(){}},ui=class e{constructor(e){this.frame=e,this.type=`FrameOverLife`}initialize(e){this.frame.startGen(e.memory)}update(e,t){this.frame instanceof an&&(e.uvTile=this.frame.genValue(e.memory,e.age/e.life))}frameUpdate(e){}toJSON(){return{type:this.type,frame:this.frame.toJSON()}}static fromJSON(t){return new e(K(t.frame))}clone(){return new e(this.frame.clone())}reset(){}},di=class e{constructor(e,t=new I(0,1,0)){this.orbitSpeed=e,this.axis=t,this.type=`OrbitOverLife`,this.temp=new I,this.rotation=new F}initialize(e){this.orbitSpeed.startGen(e.memory)}update(e,t){this.temp.copy(e.position).projectOnVector(this.axis),this.rotation.setFromAxisAngle(this.axis,this.orbitSpeed.genValue(e.memory,e.age/e.life)*t),e.position.sub(this.temp),e.position.applyQuaternion(this.rotation),e.position.add(this.temp)}frameUpdate(e){}toJSON(){return{type:this.type,orbitSpeed:this.orbitSpeed.toJSON(),axis:[this.axis.x,this.axis.y,this.axis.z]}}static fromJSON(t){return new e(K(t.orbitSpeed),t.axis?new I(t.axis[0],t.axis[1],t.axis[2]):void 0)}clone(){return new e(this.orbitSpeed.clone())}reset(){}},ea=class{constructor(e){this.data=e,this.next=null,this.prev=null}hasPrev(){return this.prev!==null}hasNext(){return this.next!==null}},ta=class{constructor(){this.length=0,this.head=this.tail=null}isEmpty(){return this.head===null}clear(){this.length=0,this.head=this.tail=null}front(){return this.head===null?null:this.head.data}back(){return this.tail===null?null:this.tail.data}dequeue(){if(this.head){let e=this.head.data;return this.head=this.head.next,this.head?this.head.prev=null:this.tail=null,this.length--,e}}pop(){if(this.tail){let e=this.tail.data;return this.tail=this.tail.prev,this.tail?this.tail.next=null:this.head=null,this.length--,e}}queue(e){let t=new ea(e);this.tail||=t,this.head&&(this.head.prev=t,t.next=this.head),this.head=t,this.length++}push(e){let t=new ea(e);this.head||=t,this.tail&&(this.tail.next=t,t.prev=this.tail),this.tail=t,this.length++}insertBefore(e,t){let n=new ea(t);n.next=e,n.prev=e.prev,n.prev!==null&&(n.prev.next=n),n.next.prev=n,e==this.head&&(this.head=n),this.length++}remove(e){if(this.head===null||this.tail===null)return;let t=this.head;for(e===this.head.data&&(this.head=this.head.next),e===this.tail.data&&(this.tail=this.tail.prev);t.next!==null&&t.data!==e;)t=t.next;t.data===e&&(t.prev!==null&&(t.prev.next=t.next),t.next!==null&&(t.next.prev=t.prev),this.length--)}*values(){let e=this.head;for(;e!==null;)yield e.data,e=e.next}},na=class{constructor(){this.startSpeed=0,this.startColor=new H,this.startSize=new I(1,1,1),this.position=new I,this.velocity=new I,this.age=0,this.life=1,this.size=new I(1,1,1),this.speedModifier=1,this.rotation=0,this.color=new H,this.uvTile=0,this.memory=[]}get died(){return this.age>=this.life}reset(){this.memory.length=0}},ra=class{constructor(e,t,n){this.position=e,this.size=t,this.color=n}},ia=class{constructor(){this.startSpeed=0,this.startColor=new H,this.startSize=new I(1,1,1),this.position=new I,this.velocity=new I,this.age=0,this.life=1,this.size=new I(1,1,1),this.length=100,this.speedModifier=1,this.color=new H,this.previous=new ta,this.uvTile=0,this.memory=[]}update(){for(this.age<=this.life?this.previous.push(new ra(this.position.clone(),this.size.x,this.color.clone())):this.previous.length>0&&this.previous.dequeue();this.previous.length>this.length;)this.previous.dequeue()}get died(){return this.age>=this.life}reset(){this.memory.length=0,this.previous.clear()}},aa=class e{initialize(e){this.width.startGen(e.memory)}constructor(e){this.width=e,this.type=`WidthOverLength`}update(e){if(e instanceof ia){let t=e.previous.values();for(let n=0;n<e.previous.length;n++){let r=t.next();r.value.size=this.width.genValue(e.memory,(e.previous.length-n)/e.length)}}}frameUpdate(e){}toJSON(){return{type:this.type,width:this.width.toJSON()}}static fromJSON(t){return new e(K(t.width))}clone(){return new e(this.width.clone())}reset(){}},oa=class e{constructor(e,t){this.direction=e,this.magnitude=t,this.type=`ApplyForce`,this.memory={data:[],dataCount:0},this.magnitudeValue=this.magnitude.genValue(this.memory)}initialize(e){}update(e,t){e.velocity.addScaledVector(this.direction,this.magnitudeValue*t)}frameUpdate(e){this.magnitudeValue=this.magnitude.genValue(this.memory)}toJSON(){return{type:this.type,direction:[this.direction.x,this.direction.y,this.direction.z],magnitude:this.magnitude.toJSON()}}static fromJSON(t){return new e(new I(t.direction[0],t.direction[1],t.direction[2]),K(t.magnitude??t.force))}clone(){return new e(this.direction.clone(),this.magnitude.clone())}reset(){}},sa=class e{constructor(e,t){this.center=e,this.magnitude=t,this.type=`GravityForce`,this.temp=new I}initialize(e){}update(e,t){this.temp.copy(this.center).sub(e.position).normalize(),e.velocity.addScaledVector(this.temp,this.magnitude/e.position.distanceToSquared(this.center)*t)}frameUpdate(e){}toJSON(){return{type:this.type,center:[this.center.x,this.center.y,this.center.z],magnitude:this.magnitude}}static fromJSON(t){return new e(new I(t.center[0],t.center[1],t.center[2]),t.magnitude)}clone(){return new e(this.center.clone(),this.magnitude)}reset(){}},ca=class e{constructor(e){this.angle=e,this.type=`ChangeEmitDirection`,this._temp=new I,this._q=new F,this.memory={data:[],dataCount:0}}initialize(e){let t=e.velocity.length();t!=0&&(e.velocity.normalize(),e.velocity.x===0&&e.velocity.y===0?this._temp.set(0,e.velocity.z,0):this._temp.set(-e.velocity.y,e.velocity.x,0),this.angle.startGen(this.memory),this._q.setFromAxisAngle(this._temp.normalize(),this.angle.genValue(this.memory)),this._temp.copy(e.velocity),e.velocity.applyQuaternion(this._q),this._q.setFromAxisAngle(this._temp,Math.random()*Math.PI*2),e.velocity.applyQuaternion(this._q),e.velocity.setLength(t))}update(e,t){}frameUpdate(e){}toJSON(){return{type:this.type,angle:this.angle.toJSON()}}static fromJSON(t){return new e(K(t.angle))}clone(){return new e(this.angle)}reset(){}},la;{let e=la||={};e[e.Death=0]=`Death`,e[e.Birth=1]=`Birth`,e[e.Frame=2]=`Frame`}var ua=class e{constructor(e,t,n,r=la.Frame,i=1){this.particleSystem=e,this.useVelocityAsBasis=t,this.subParticleSystem=n,this.mode=r,this.emitProbability=i,this.type=`EmitSubParticleSystem`,this.q_=new F,this.v_=new I,this.v2_=new I,this.subEmissions=[],this.subParticleSystem&&this.subParticleSystem.system&&(this.subParticleSystem.system.onlyUsedByOther=!0)}initialize(e){}update(e,t){(this.mode===la.Frame||this.mode===la.Birth&&e.age===0||this.mode===la.Death&&e.age+t>=e.life)&&this.emit(e,t)}emit(e,t){if(!this.subParticleSystem||Math.random()>this.emitProbability)return;let n=new L;this.setMatrixFromParticle(n,e),this.subEmissions.push({burstParticleCount:0,burstParticleIndex:0,isBursting:!1,burstIndex:0,burstWaveIndex:0,time:0,waitEmiting:0,matrix:n,travelDistance:0,particle:e})}frameUpdate(e){if(this.subParticleSystem)for(let t=0;t<this.subEmissions.length;t++)if(this.subEmissions[t].time>=this.subParticleSystem.system.duration)this.subEmissions[t]=this.subEmissions[this.subEmissions.length-1],this.subEmissions.length=this.subEmissions.length-1,t--;else{let n=this.subEmissions[t];n.particle&&n.particle.age<n.particle.life?this.setMatrixFromParticle(n.matrix,n.particle):n.particle=void 0,this.subParticleSystem.system.emit(e,n,n.matrix)}}toJSON(){return{type:this.type,subParticleSystem:this.subParticleSystem?this.subParticleSystem.uuid:``,useVelocityAsBasis:this.useVelocityAsBasis,mode:this.mode,emitProbability:this.emitProbability}}static fromJSON(t,n){return new e(n,t.useVelocityAsBasis,t.subParticleSystem,t.mode,t.emitProbability)}clone(){return new e(this.particleSystem,this.useVelocityAsBasis,this.subParticleSystem,this.mode,this.emitProbability)}reset(){}setMatrixFromParticle(e,t){let n;if(t.rotation===void 0||this.useVelocityAsBasis){if(t.velocity.x===0&&t.velocity.y===0&&(t.velocity.z===1||t.velocity.z===0))e.set(1,0,0,t.position.x,0,1,0,t.position.y,0,0,1,t.position.z,0,0,0,1);else{this.v_.copy(sr).cross(t.velocity),this.v2_.copy(t.velocity).cross(this.v_);let n=this.v_.length(),r=this.v2_.length();e.set(this.v_.x/n,this.v2_.x/r,t.velocity.x,t.position.x,this.v_.y/n,this.v2_.y/r,t.velocity.y,t.position.y,this.v_.z/n,this.v2_.z/r,t.velocity.z,t.position.z,0,0,0,1)}}else t.rotation instanceof F?n=t.rotation:(this.q_.setFromAxisAngle(sr,t.rotation),n=this.q_),e.compose(t.position,n,or);this.particleSystem.worldSpace||e.multiplyMatrices(this.particleSystem.emitter.matrixWorld,e)}},da=.5*(Math.sqrt(3)-1),eo=(3-Math.sqrt(3))/6,to=1/3,no=1/6,ro=(Math.sqrt(5)-1)/4,q=(5-Math.sqrt(5))/20,J=new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]),Y=new Float32Array([0,1,1,1,0,1,1,-1,0,1,-1,1,0,1,-1,-1,0,-1,1,1,0,-1,1,-1,0,-1,-1,1,0,-1,-1,-1,1,0,1,1,1,0,1,-1,1,0,-1,1,1,0,-1,-1,-1,0,1,1,-1,0,1,-1,-1,0,-1,1,-1,0,-1,-1,1,1,0,1,1,1,0,-1,1,-1,0,1,1,-1,0,-1,-1,1,0,1,-1,1,0,-1,-1,-1,0,1,-1,-1,0,-1,1,1,1,0,1,1,-1,0,1,-1,1,0,1,-1,-1,0,-1,1,1,0,-1,1,-1,0,-1,-1,1,0,-1,-1,-1,0]),io=class{constructor(e=Math.random){let t=typeof e==`function`?e:oo(e);this.p=ao(t),this.perm=new Uint8Array(512),this.permMod12=new Uint8Array(512);for(let e=0;e<512;e++)this.perm[e]=this.p[e&255],this.permMod12[e]=this.perm[e]%12}noise2D(e,t){let n=this.permMod12,r=this.perm,i=0,a=0,o=0,s=(e+t)*da,c=Math.floor(e+s),l=Math.floor(t+s),u=(c+l)*eo,d=c-u,f=l-u,p=e-d,m=t-f,h,g;p>m?(h=1,g=0):(h=0,g=1);let _=p-h+eo,v=m-g+eo,y=p-1+2*eo,b=m-1+2*eo,x=c&255,S=l&255,C=.5-p*p-m*m;if(C>=0){let e=n[x+r[S]]*3;C*=C,i=C*C*(J[e]*p+J[e+1]*m)}let w=.5-_*_-v*v;if(w>=0){let e=n[x+h+r[S+g]]*3;w*=w,a=w*w*(J[e]*_+J[e+1]*v)}let T=.5-y*y-b*b;if(T>=0){let e=n[x+1+r[S+1]]*3;T*=T,o=T*T*(J[e]*y+J[e+1]*b)}return 70*(i+a+o)}noise3D(e,t,n){let r=this.permMod12,i=this.perm,a,o,s,c,l=(e+t+n)*to,u=Math.floor(e+l),d=Math.floor(t+l),f=Math.floor(n+l),p=(u+d+f)*no,m=u-p,h=d-p,g=f-p,_=e-m,v=t-h,y=n-g,b,x,S,C,w,T;_>=v?v>=y?(b=1,S=x=0,w=C=1,T=0):_>=y?(b=1,S=x=0,C=1,w=0,T=1):(x=b=0,C=S=1,w=0,T=1):v<y?(x=b=0,S=1,C=0,T=w=1):_<y?(b=0,x=1,C=S=0,T=w=1):(b=0,x=1,S=0,w=C=1,T=0);let E=_-b+no,D=v-x+no,O=y-S+no,k=_-C+2*no,A=v-w+2*no,j=y-T+2*no,M=_-1+3*no,N=v-1+3*no,P=y-1+3*no,F=u&255,I=d&255,ee=f&255,te=.6-_*_-v*v-y*y;if(te<0)a=0;else{let e=r[F+i[I+i[ee]]]*3;te*=te,a=te*te*(J[e]*_+J[e+1]*v+J[e+2]*y)}let ne=.6-E*E-D*D-O*O;if(ne<0)o=0;else{let e=r[F+b+i[I+x+i[ee+S]]]*3;ne*=ne,o=ne*ne*(J[e]*E+J[e+1]*D+J[e+2]*O)}let L=.6-k*k-A*A-j*j;if(L<0)s=0;else{let e=r[F+C+i[I+w+i[ee+T]]]*3;L*=L,s=L*L*(J[e]*k+J[e+1]*A+J[e+2]*j)}let R=.6-M*M-N*N-P*P;if(R<0)c=0;else{let e=r[F+1+i[I+1+i[ee+1]]]*3;R*=R,c=R*R*(J[e]*M+J[e+1]*N+J[e+2]*P)}return 32*(a+o+s+c)}noise4D(e,t,n,r){let i=this.perm,a,o,s,c,l,u=(e+t+n+r)*ro,d=Math.floor(e+u),f=Math.floor(t+u),p=Math.floor(n+u),m=Math.floor(r+u),h=(d+f+p+m)*q,g=d-h,_=f-h,v=p-h,y=m-h,b=e-g,x=t-_,S=n-v,C=r-y,w=0,T=0,E=0,D=0;b>x?w++:T++,b>S?w++:E++,b>C?w++:D++,x>S?T++:E++,x>C?T++:D++,S>C?E++:D++;let O=+(w>=3),k=+(T>=3),A=+(E>=3),j=+(D>=3),M=+(w>=2),N=+(T>=2),P=+(E>=2),F=+(D>=2),I=+(w>=1),ee=+(T>=1),te=+(E>=1),ne=+(D>=1),L=b-O+q,R=x-k+q,z=S-A+q,re=C-j+q,ie=b-M+2*q,B=x-N+2*q,ae=S-P+2*q,V=C-F+2*q,oe=b-I+3*q,se=x-ee+3*q,ce=S-te+3*q,le=C-ne+3*q,H=b-1+4*q,ue=x-1+4*q,de=S-1+4*q,U=C-1+4*q,W=d&255,et=f&255,tt=p&255,nt=m&255,rt=.6-b*b-x*x-S*S-C*C;if(rt<0)a=0;else{let e=i[W+i[et+i[tt+i[nt]]]]%32*4;rt*=rt,a=rt*rt*(Y[e]*b+Y[e+1]*x+Y[e+2]*S+Y[e+3]*C)}let it=.6-L*L-R*R-z*z-re*re;if(it<0)o=0;else{let e=i[W+O+i[et+k+i[tt+A+i[nt+j]]]]%32*4;it*=it,o=it*it*(Y[e]*L+Y[e+1]*R+Y[e+2]*z+Y[e+3]*re)}let at=.6-ie*ie-B*B-ae*ae-V*V;if(at<0)s=0;else{let e=i[W+M+i[et+N+i[tt+P+i[nt+F]]]]%32*4;at*=at,s=at*at*(Y[e]*ie+Y[e+1]*B+Y[e+2]*ae+Y[e+3]*V)}let ot=.6-oe*oe-se*se-ce*ce-le*le;if(ot<0)c=0;else{let e=i[W+I+i[et+ee+i[tt+te+i[nt+ne]]]]%32*4;ot*=ot,c=ot*ot*(Y[e]*oe+Y[e+1]*se+Y[e+2]*ce+Y[e+3]*le)}let st=.6-H*H-ue*ue-de*de-U*U;if(st<0)l=0;else{let e=i[W+1+i[et+1+i[tt+1+i[nt+1]]]]%32*4;st*=st,l=st*st*(Y[e]*H+Y[e+1]*ue+Y[e+2]*de+Y[e+3]*U)}return 27*(a+o+s+c+l)}};function ao(e){let t=new Uint8Array(256);for(let e=0;e<256;e++)t[e]=e;for(let n=0;n<255;n++){let r=n+~~(e()*(256-n)),i=t[n];t[n]=t[r],t[r]=i}return t}function oo(e){let t=0,n=0,r=0,i=1,a=so();return t=a(` `),n=a(` `),r=a(` `),(t-=a(e))<0&&(t+=1),(n-=a(e))<0&&(n+=1),(r-=a(e))<0&&(r+=1),function(){let e=2091639*t+i*23283064365386963e-26;return t=n,n=r,r=e-(i=e|0)}}function so(){let e=0xefc8249d;return function(t){t=t.toString();for(let n=0;n<t.length;n++){e+=t.charCodeAt(n);let r=.02519603282416938*e;e=r>>>0,r-=e,r*=e,e=r>>>0,r-=e,e+=r*4294967296}return(e>>>0)*23283064365386963e-26}}var co=class e{constructor(e,t,n,r){this.scale=e,this.octaves=t,this.velocityMultiplier=n,this.timeScale=r,this.type=`TurbulenceField`,this.generator=new io,this.timeOffset=new I,this.temp=new I,this.temp2=new I,this.timeOffset.x=Math.random()/this.scale.x*this.timeScale.x,this.timeOffset.y=Math.random()/this.scale.y*this.timeScale.y,this.timeOffset.z=Math.random()/this.scale.z*this.timeScale.z}initialize(e){}update(e,t){let n=e.position.x/this.scale.x,r=e.position.y/this.scale.y,i=e.position.z/this.scale.z;this.temp.set(0,0,0);let a=1;for(let e=0;e<this.octaves;e++)this.temp2.set(this.generator.noise4D(n*a,r*a,i*a,this.timeOffset.x*a)/a,this.generator.noise4D(n*a,r*a,i*a,this.timeOffset.y*a)/a,this.generator.noise4D(n*a,r*a,i*a,this.timeOffset.z*a)/a),this.temp.add(this.temp2),a*=2;this.temp.multiply(this.velocityMultiplier),e.velocity.addScaledVector(this.temp,t)}toJSON(){return{type:this.type,scale:[this.scale.x,this.scale.y,this.scale.z],octaves:this.octaves,velocityMultiplier:[this.velocityMultiplier.x,this.velocityMultiplier.y,this.velocityMultiplier.z],timeScale:[this.timeScale.x,this.timeScale.y,this.timeScale.z]}}frameUpdate(e){this.timeOffset.x+=e*this.timeScale.x,this.timeOffset.y+=e*this.timeScale.y,this.timeOffset.z+=e*this.timeScale.z}static fromJSON(t){return new e(new I(t.scale[0],t.scale[1],t.scale[2]),t.octaves,new I(t.velocityMultiplier[0],t.velocityMultiplier[1],t.velocityMultiplier[2]),new I(t.timeScale[0],t.timeScale[1],t.timeScale[2]))}clone(){return new e(this.scale.clone(),this.octaves,this.velocityMultiplier.clone(),this.timeScale.clone())}reset(){}},lo=[],uo=new I,es=new F,ts=class e{constructor(e,t,n=new G(1),r=new G(0)){if(this.frequency=e,this.power=t,this.positionAmount=n,this.rotationAmount=r,this.type=`Noise`,this.duration=0,lo.length===0)for(let e=0;e<100;e++)lo.push(new io)}initialize(e){e.lastPosNoise=new I,e.lastRotNoise=typeof e.rotation==`number`?0:new F,e.generatorIndex=[rr(0,100),rr(0,100),rr(0,100),rr(0,100)],this.positionAmount.startGen(e.memory),this.rotationAmount.startGen(e.memory),this.frequency.startGen(e.memory),this.power.startGen(e.memory)}update(e,t){let n=this.frequency.genValue(e.memory,e.age/e.life),r=this.power.genValue(e.memory,e.age/e.life),i=this.positionAmount.genValue(e.memory,e.age/e.life),a=this.rotationAmount.genValue(e.memory,e.age/e.life);i>0&&e.lastPosNoise!==void 0&&(e.position.sub(e.lastPosNoise),uo.set(lo[e.generatorIndex[0]].noise2D(0,e.age*n)*r*i,lo[e.generatorIndex[1]].noise2D(0,e.age*n)*r*i,lo[e.generatorIndex[2]].noise2D(0,e.age*n)*r*i),e.position.add(uo),e.lastPosNoise.copy(uo)),a>0&&e.lastRotNoise!==void 0&&(typeof e.rotation==`number`?(e.rotation-=e.lastRotNoise,e.rotation+=lo[e.generatorIndex[3]].noise2D(0,e.age*n)*Math.PI*r*a):(e.lastRotNoise.invert(),e.rotation.multiply(e.lastRotNoise),es.set(lo[e.generatorIndex[0]].noise2D(0,e.age*n)*r*a,lo[e.generatorIndex[1]].noise2D(0,e.age*n)*r*a,lo[e.generatorIndex[2]].noise2D(0,e.age*n)*r*a,lo[e.generatorIndex[3]].noise2D(0,e.age*n)*r*a).normalize(),e.rotation.multiply(es),e.lastRotNoise.copy(es)))}toJSON(){return{type:this.type,frequency:this.frequency.toJSON(),power:this.power.toJSON(),positionAmount:this.positionAmount.toJSON(),rotationAmount:this.rotationAmount.toJSON()}}frameUpdate(e){this.duration+=e}static fromJSON(t){return new e(K(t.frequency),K(t.power),K(t.positionAmount),K(t.rotationAmount))}clone(){return new e(this.frequency.clone(),this.power.clone(),this.positionAmount.clone(),this.rotationAmount.clone())}reset(){}};new et(0,0,1,1);var ns=class e{constructor(e,t){this.color=e,this.speedRange=t,this.type=`ColorBySpeed`}initialize(e){this.color.startGen(e.memory)}update(e,t){let n=(e.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);this.color.genColor(e.memory,e.color,n),e.color.x*=e.startColor.x,e.color.y*=e.startColor.y,e.color.z*=e.startColor.z,e.color.w*=e.startColor.w}frameUpdate(e){}toJSON(){return{type:this.type,color:this.color.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new e(tn(t.color),nn.fromJSON(t.speedRange))}clone(){return new e(this.color.clone(),this.speedRange.clone())}reset(){}},rs=class e{initialize(e){this.size.startGen(e.memory)}constructor(e,t){this.size=e,this.speedRange=t,this.type=`SizeBySpeed`}update(e){let t=(e.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);this.size instanceof un?this.size.genValue(e.memory,e.size,t).multiply(e.startSize):e.size.copy(e.startSize).multiplyScalar(this.size.genValue(e.memory,t))}toJSON(){return{type:this.type,size:this.size.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new e(er(t.size),nn.fromJSON(t.speedRange))}frameUpdate(e){}clone(){return new e(this.size.clone(),this.speedRange.clone())}reset(){}},is=class e{constructor(e,t){this.angularVelocity=e,this.speedRange=t,this.type=`RotationBySpeed`,this.tempQuat=new F}initialize(e){typeof e.rotation==`number`&&this.angularVelocity.startGen(e.memory)}update(e,t){if(typeof e.rotation==`number`){let n=(e.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);e.rotation+=t*this.angularVelocity.genValue(e.memory,n)}}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new e(K(t.angularVelocity),nn.fromJSON(t.speedRange))}frameUpdate(e){}clone(){return new e(this.angularVelocity.clone(),this.speedRange.clone())}reset(){}},as=class e{initialize(e){this.speed.startGen(e.memory)}constructor(e,t){this.speed=e,this.dampen=t,this.type=`LimitSpeedOverLife`}update(e,t){let n=e.velocity.length(),r=this.speed.genValue(e.memory,e.age/e.life);if(n>r){let i=(n-r)/n;e.velocity.multiplyScalar(1-i*this.dampen*t*20)}}toJSON(){return{type:this.type,speed:this.speed.toJSON(),dampen:this.dampen}}static fromJSON(t){return new e(K(t.speed),t.dampen)}frameUpdate(e){}clone(){return new e(this.speed.clone(),this.dampen)}reset(){}},os={ApplyForce:{type:`ApplyForce`,constructor:oa,params:[[`direction`,[`vec3`]],[`magnitude`,[`value`]]],loadJSON:oa.fromJSON},Noise:{type:`Noise`,constructor:ts,params:[[`frequency`,[`value`]],[`power`,[`value`]],[`positionAmount`,[`value`]],[`rotationAmount`,[`value`]]],loadJSON:ts.fromJSON},TurbulenceField:{type:`TurbulenceField`,constructor:co,params:[[`scale`,[`vec3`]],[`octaves`,[`number`]],[`velocityMultiplier`,[`vec3`]],[`timeScale`,[`vec3`]]],loadJSON:co.fromJSON},GravityForce:{type:`GravityForce`,constructor:sa,params:[[`center`,[`vec3`]],[`magnitude`,[`number`]]],loadJSON:sa.fromJSON},ColorOverLife:{type:`ColorOverLife`,constructor:ii,params:[[`color`,[`colorFunc`]]],loadJSON:ii.fromJSON},RotationOverLife:{type:`RotationOverLife`,constructor:ai,params:[[`angularVelocity`,[`value`,`valueFunc`]]],loadJSON:ai.fromJSON},Rotation3DOverLife:{type:`Rotation3DOverLife`,constructor:oi,params:[[`angularVelocity`,[`rotationFunc`]]],loadJSON:oi.fromJSON},SizeOverLife:{type:`SizeOverLife`,constructor:ci,params:[[`size`,[`value`,`valueFunc`,`vec3Func`]]],loadJSON:ci.fromJSON},ColorBySpeed:{type:`ColorBySpeed`,constructor:ns,params:[[`color`,[`colorFunc`]],[`speedRange`,[`range`]]],loadJSON:ns.fromJSON},RotationBySpeed:{type:`RotationBySpeed`,constructor:is,params:[[`angularVelocity`,[`value`,`valueFunc`]],[`speedRange`,[`range`]]],loadJSON:is.fromJSON},SizeBySpeed:{type:`SizeBySpeed`,constructor:rs,params:[[`size`,[`value`,`valueFunc`,`vec3Func`]],[`speedRange`,[`range`]]],loadJSON:rs.fromJSON},SpeedOverLife:{type:`SpeedOverLife`,constructor:li,params:[[`speed`,[`value`,`valueFunc`]]],loadJSON:li.fromJSON},FrameOverLife:{type:`FrameOverLife`,constructor:ui,params:[[`frame`,[`value`,`valueFunc`]]],loadJSON:ui.fromJSON},ForceOverLife:{type:`ForceOverLife`,constructor:si,params:[[`x`,[`value`,`valueFunc`]],[`y`,[`value`,`valueFunc`]],[`z`,[`value`,`valueFunc`]]],loadJSON:si.fromJSON},OrbitOverLife:{type:`OrbitOverLife`,constructor:di,params:[[`orbitSpeed`,[`value`,`valueFunc`]],[`axis`,[`vec3`]]],loadJSON:di.fromJSON},WidthOverLength:{type:`WidthOverLength`,constructor:aa,params:[[`width`,[`value`,`valueFunc`]]],loadJSON:aa.fromJSON},ChangeEmitDirection:{type:`ChangeEmitDirection`,constructor:ca,params:[[`angle`,[`value`]]],loadJSON:ca.fromJSON},EmitSubParticleSystem:{type:`EmitSubParticleSystem`,constructor:ua,params:[[`particleSystem`,[`self`]],[`useVelocityAsBasis`,[`boolean`]],[`subParticleSystem`,[`particleSystem`]],[`mode`,[`number`]],[`emitProbability`,[`number`]]],loadJSON:ua.fromJSON},LimitSpeedOverLife:{type:`LimitSpeedOverLife`,constructor:as,params:[[`speed`,[`value`,`valueFunc`]],[`dampen`,[`number`]]],loadJSON:as.fromJSON}};function ss(e,t){return os[e.type]?os[e.type].loadJSON(e,t):null}var cs=[],ls=class e{get geometry(){return this._geometry}set geometry(e){if(this._geometry=e,e===void 0||typeof e==`string`)return;let t=new o;this._triangleIndexToArea.length=0;let n=0;if(!e.getIndex())return;let r=e.getIndex().array,i=r.length/3;this._triangleIndexToArea.push(0);for(let a=0;a<i;a++)t.setFromAttributeAndIndices(e.getAttribute(`position`),r[a*3],r[a*3+1],r[a*3+2]),n+=t.getArea(),this._triangleIndexToArea.push(n);e.userData.triangleIndexToArea=this._triangleIndexToArea}constructor(e){this.type=`mesh_surface`,this._triangleIndexToArea=[],this._tempA=new f,this._tempB=new f,this._tempC=new f,e&&(this.geometry=e)}initialize(e){let t=this._geometry;if(!t||t.getIndex()===null){e.position.set(0,0,0),e.velocity.set(0,0,1).multiplyScalar(e.startSpeed);return}let n=this._triangleIndexToArea.length-1,r=0,i=n,a=Math.random()*this._triangleIndexToArea[n];for(;r+1<i;){let e=Math.floor((r+i)/2);a<this._triangleIndexToArea[e]?i=e:r=e}let o=Math.random(),s=Math.random();o+s>1&&(o=1-o,s=1-s);let c=t.getIndex().array[r*3],l=t.getIndex().array[r*3+1],u=t.getIndex().array[r*3+2],d=t.getAttribute(`position`);this._tempA.fromBufferAttribute(d,c),this._tempB.fromBufferAttribute(d,l),this._tempC.fromBufferAttribute(d,u),this._tempB.sub(this._tempA),this._tempC.sub(this._tempA),this._tempA.addScaledVector(this._tempB,o).addScaledVector(this._tempC,s),e.position.copy(this._tempA),this._tempA.copy(this._tempB).cross(this._tempC).normalize(),e.velocity.copy(this._tempA).normalize().multiplyScalar(e.startSpeed)}toJSON(){return{type:`mesh_surface`,mesh:this._geometry?this._geometry.uuid:``}}static fromJSON(t,n){return new e(n.geometries[t.geometry])}clone(){return new e(this._geometry)}update(e,t){}},us={id:`three.quarks`,initialize:()=>{},emitterShapes:[{type:`mesh_surface`,params:[[`geometry`,[`geometry`]]],constructor:ls,loadJSON:ls.fromJSON}],behaviors:[]},ds=`
#ifdef SOFT_PARTICLES

    /* #ifdef LOGDEPTH
    float distSample = linearize_depth_log(sampleDepth, near, far);
    #else
    float distSample = ortho ? linearize_depth_ortho(sampleDepth, near, far) : linearize_depth(sampleDepth, near, far);
    #endif */

    vec2 p2 = projPosition.xy / projPosition.w;
    
    p2 = 0.5 * p2 + 0.5;

    float readDepth = texture2D(depthTexture, p2.xy).r;
    float viewDepth = linearize_depth(readDepth);

    float softParticlesFade = saturate(SOFT_INV_FADE_DISTANCE * ((viewDepth - SOFT_NEAR_FADE) - linearDepth));
    
    gl_FragColor *= softParticlesFade;

    //gl_FragColor = vec4(softParticlesFade , 0, 0, 1);
#endif
`,ec=`
#ifdef SOFT_PARTICLES

    uniform sampler2D depthTexture;
    uniform vec4 projParams;
    uniform vec2 softParams;

    varying vec4 projPosition;
    varying float linearDepth;

    #define SOFT_NEAR_FADE softParams.x
    #define SOFT_INV_FADE_DISTANCE softParams.y

    #define zNear projParams.x
    #define zFar projParams.y

    float linearize_depth(float d)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }

#endif
`,tc=`
#ifdef SOFT_PARTICLES
    varying vec4 projPosition;
    varying float linearDepth;
#endif
`,nc=`
#ifdef SOFT_PARTICLES
    projPosition = gl_Position;
    linearDepth = -mvPosition.z;
#endif
`,rc=`
#ifdef USE_MAP
    vec4 texelColor = texture2D( map, vUv);
    #ifdef TILE_BLEND
        texelColor = mix( texelColor, texture2D( map, vUvNext ), vUvBlend );
    #endif
    diffuseColor *= texelColor;
#endif
`,ic=`
#if defined( USE_UV ) || defined( USE_ANISOTROPY )

	varying vec2 vUv;
#ifdef TILE_BLEND
    varying vec2 vUvNext;
    varying float vUvBlend;
#endif

#endif
#ifdef USE_MAP

	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#ifdef TILE_BLEND
    varying vec2 vMapUvNext;
#endif

#endif
#ifdef USE_ALPHAMAP

	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;

#endif
#ifdef USE_LIGHTMAP

	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;

#endif
#ifdef USE_AOMAP

	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;

#endif
#ifdef USE_BUMPMAP

	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;

#endif
#ifdef USE_NORMALMAP

	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;

#endif
#ifdef USE_DISPLACEMENTMAP

	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;

#endif
#ifdef USE_EMISSIVEMAP

	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;

#endif
#ifdef USE_METALNESSMAP

	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;

#endif
#ifdef USE_ROUGHNESSMAP

	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;

#endif
#ifdef USE_ANISOTROPYMAP

	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;

#endif
#ifdef USE_CLEARCOATMAP

	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;

#endif
#ifdef USE_SHEEN_COLORMAP

	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;

#endif
#ifdef USE_IRIDESCENCEMAP

	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;

#endif
#ifdef USE_SPECULARMAP

	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;

#endif
#ifdef USE_SPECULAR_COLORMAP

	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;

#endif
#ifdef USE_TRANSMISSIONMAP

	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;

#endif
#ifdef USE_THICKNESSMAP

	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;

#endif
`,ac=`
#ifdef UV_TILE
    attribute float uvTile;
    uniform vec2 tileCount;
    
    mat3 makeTileTransform(float uvTile) {
        float col = mod(uvTile, tileCount.x);
        float row = (tileCount.y - floor(uvTile / tileCount.x) - 1.0);
        
        return mat3(
          1.0 / tileCount.x, 0.0, 0.0,
          0.0, 1.0 / tileCount.y, 0.0, 
          col / tileCount.x, row / tileCount.y, 1.0);
    }
#else
    mat3 makeTileTransform(float uvTile) {
        return mat3(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0);
    }
#endif

#if defined( USE_UV ) || defined( USE_ANISOTROPY )

	varying vec2 vUv;
#ifdef TILE_BLEND
    varying vec2 vUvNext;
    varying float vUvBlend;
#endif

#endif
#ifdef USE_MAP

	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#ifdef TILE_BLEND
    varying vec2 vMapUvNext;
#endif

#endif
#ifdef USE_ALPHAMAP

	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;

#endif
#ifdef USE_LIGHTMAP

	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;

#endif
#ifdef USE_AOMAP

	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;

#endif
#ifdef USE_BUMPMAP

	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;

#endif
#ifdef USE_NORMALMAP

	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;

#endif
#ifdef USE_DISPLACEMENTMAP

	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;

#endif
#ifdef USE_EMISSIVEMAP

	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;

#endif
#ifdef USE_METALNESSMAP

	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;

#endif
#ifdef USE_ROUGHNESSMAP

	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;

#endif
#ifdef USE_ANISOTROPYMAP

	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;

#endif
#ifdef USE_CLEARCOATMAP

	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;

#endif
#ifdef USE_SHEEN_COLORMAP

	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;

#endif
#ifdef USE_IRIDESCENCEMAP

	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;

#endif
#ifdef USE_SPECULARMAP

	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;

#endif
#ifdef USE_SPECULAR_COLORMAP

	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;

#endif
#ifdef USE_TRANSMISSIONMAP

	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;

#endif
#ifdef USE_THICKNESSMAP

	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;

#endif
`,oc=`
#ifdef UV_TILE
    mat3 tileTransform = makeTileTransform(floor(uvTile));
    #ifdef TILE_BLEND
        mat3 nextTileTransform = makeTileTransform(ceil(uvTile));
        vUvBlend = fract(uvTile);
    #endif
#else
    mat3 tileTransform = makeTileTransform(0.0);
#endif

#if defined( USE_UV ) || defined( USE_ANISOTROPY )

vUv = (tileTransform *vec3( uv, 1 )).xy;
#if defined( TILE_BLEND ) && defined( UV_TILE )
    vUvNext = (nextTileTransform *vec3( uv, 1 )).xy;
#endif

#endif
#ifdef USE_MAP

vMapUv = ( tileTransform * (mapTransform * vec3( MAP_UV, 1 ) )).xy;
#if defined( TILE_BLEND ) && defined( UV_TILE )
    vMapUvNext = (nextTileTransform * (mapTransform * vec3( MAP_UV, 1 ))).xy;
#endif

#endif
#ifdef USE_ALPHAMAP

vAlphaMapUv = ( tileTransform * (alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) )).xy;
    
#endif
#ifdef USE_LIGHTMAP

vLightMapUv = ( tileTransform * (lightMapTransform * vec3( LIGHTMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_AOMAP

vAoMapUv = ( tileTransform * (aoMapTransform * vec3( AOMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_BUMPMAP

vBumpMapUv = ( tileTransform * (bumpMapTransform * vec3( BUMPMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_NORMALMAP

vNormalMapUv = ( tileTransform * (normalMapTransform * vec3( NORMALMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_DISPLACEMENTMAP

vDisplacementMapUv = ( tileTransform * (displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_EMISSIVEMAP

vEmissiveMapUv = ( tileTransform * (emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_METALNESSMAP

vMetalnessMapUv = ( tileTransform * (metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_ROUGHNESSMAP

vRoughnessMapUv = ( tileTransform * (roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_ANISOTROPYMAP

vAnisotropyMapUv = ( tileTransform * (anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOATMAP

vClearcoatMapUv = ( tileTransform * (clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

vClearcoatNormalMapUv = ( tileTransform * (clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

vClearcoatRoughnessMapUv = ( tileTransform * (clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_IRIDESCENCEMAP

vIridescenceMapUv = ( tileTransform * (iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

vIridescenceThicknessMapUv = ( tileTransform * (iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SHEEN_COLORMAP

vSheenColorMapUv = ( tileTransform * (sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

vSheenRoughnessMapUv = ( tileTransform * (sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULARMAP

vSpecularMapUv = ( tileTransform * (specularMapTransform * vec3( SPECULARMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULAR_COLORMAP

vSpecularColorMapUv = ( tileTransform * (specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

vSpecularIntensityMapUv = ( tileTransform * (specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_TRANSMISSIONMAP

vTransmissionMapUv = ( tileTransform * transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_THICKNESSMAP

vThicknessMapUv = ( tileTransform * thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) )).xy;

#endif

`,sc=class extends v{constructor(e){super(),this.type=`ParticleEmitter`,this.system=e}clone(){let e=this.system.clone();return e.emitter.copy(this,!0),e.emitter}dispose(){}extractFromCache(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}toJSON(e,t={}){let n=this.children;this.children=this.children.filter(e=>e.type!==`ParticleSystemPreview`);let r=super.toJSON(e);return this.children=n,this.system!==null&&(r.object.ps=this.system.toJSON(e,t)),r}},X;{let e=X||={};e[e.BillBoard=0]=`BillBoard`,e[e.StretchedBillBoard=1]=`StretchedBillBoard`,e[e.Mesh=2]=`Mesh`,e[e.Trail=3]=`Trail`,e[e.HorizontalBillBoard=4]=`HorizontalBillBoard`,e[e.VerticalBillBoard=5]=`VerticalBillBoard`}var cc=class extends C{constructor(e){super(),this.type=`VFXBatch`,this.visibleSystems_=[],this.maxParticles=1e3,this.systems=new Set;let t=new b;t.mask=e.layers.mask;let n=e.material.clone();n.defines={},Object.assign(n.defines,e.material.defines),this.settings={instancingGeometry:e.instancingGeometry,renderMode:e.renderMode,renderOrder:e.renderOrder,material:n,uTileCount:e.uTileCount,vTileCount:e.vTileCount,blendTiles:e.blendTiles,softParticles:e.softParticles,softNearFade:e.softNearFade,softFarFade:e.softFarFade,layers:t},this.frustumCulled=!1,this.renderOrder=this.settings.renderOrder}addSystem(e){this.systems.add(e)}removeSystem(e){this.systems.delete(e)}applyDepthTexture(e){let t=this.material.uniforms.depthTexture;t&&t.value!==e&&(t.value=e,this.material.needsUpdate=!0)}getVisibleSystems(){return Array.from(this.systems).filter(e=>e.emitter.visible)}collectVisibleSystems(){let e=this.visibleSystems_;e.length=0;for(let t of this.systems)t.emitter.visible&&e.push(t);return e}},lc=new I(0,0,1),uc=new F,dc=new I,el=new I;new I;var tl=60,nl=new c(1,1,1,1),rl=class e{set time(e){this.emissionState.time=e}get time(){return this.emissionState.time}get layers(){return this.rendererSettings.layers}get texture(){return this.rendererSettings.material.map}set texture(e){this.rendererSettings.material.map=e,this.neededToUpdateRender=!0}get material(){return this.rendererSettings.material}set material(e){this.rendererSettings.material=e,this.neededToUpdateRender=!0}get uTileCount(){return this.rendererSettings.uTileCount}set uTileCount(e){this.rendererSettings.uTileCount=e,this.neededToUpdateRender=!0}get vTileCount(){return this.rendererSettings.vTileCount}set vTileCount(e){this.rendererSettings.vTileCount=e,this.neededToUpdateRender=!0}get blendTiles(){return this.rendererSettings.blendTiles}set blendTiles(e){this.rendererSettings.blendTiles=e,this.neededToUpdateRender=!0}get softParticles(){return this.rendererSettings.softParticles}set softParticles(e){this.rendererSettings.softParticles=e,this.neededToUpdateRender=!0}get softNearFade(){return this.rendererSettings.softNearFade}set softNearFade(e){this.rendererSettings.softNearFade=e,this.neededToUpdateRender=!0}get softFarFade(){return this.rendererSettings.softFarFade}set softFarFade(e){this.rendererSettings.softFarFade=e,this.neededToUpdateRender=!0}get instancingGeometry(){return this.rendererSettings.instancingGeometry}set instancingGeometry(e){this.restart(),this.particles.length=0,this.rendererSettings.instancingGeometry=e,this.neededToUpdateRender=!0}get renderMode(){return this.rendererSettings.renderMode}set renderMode(e){if(this.rendererSettings.renderMode!==e){let t=!1;switch(this.rendererSettings.renderMode===X.Trail&&(t=!0),this.rendererSettings.renderMode===X.Mesh&&(this.startRotation=new G(0)),e){case X.Trail:this.rendererEmitterSettings={startLength:new G(30),followLocalOrigin:!1},t=!0;break;case X.Mesh:this.rendererEmitterSettings={geometry:nl},this.startRotation=new sn(new I(0,1,0),new G(0));break;case X.StretchedBillBoard:this.rendererEmitterSettings={speedFactor:0,lengthFactor:2},this.rendererSettings.instancingGeometry=nl;break;case X.BillBoard:case X.VerticalBillBoard:case X.HorizontalBillBoard:this.rendererEmitterSettings={},this.rendererSettings.instancingGeometry=nl}this.rendererSettings.renderMode=e,t&&(this.restart(),this.particles.length=0),this.neededToUpdateRender=!0}}get renderOrder(){return this.rendererSettings.renderOrder}set renderOrder(e){this.rendererSettings.renderOrder=e,this.neededToUpdateRender=!0}get blending(){return this.rendererSettings.material.blending}set blending(e){this.rendererSettings.material.blending=e,this.neededToUpdateRender=!0}constructor(e){if(this.temp=new I,this.travelDistance=0,this.normalMatrix=new ue,this.memory=[],this.listeners={},this.firstTimeUpdate=!0,this.autoDestroy=e.autoDestroy!==void 0&&e.autoDestroy,this.duration=e.duration??1,this.looping=e.looping===void 0||e.looping,this.prewarm=e.prewarm!==void 0&&e.prewarm,this.startLife=e.startLife??new G(5),this.startSpeed=e.startSpeed??new G(0),this.startRotation=e.startRotation??new G(0),this.startSize=e.startSize??new G(1),this.startColor=e.startColor??new en(new H(1,1,1,1)),this.emissionOverTime=e.emissionOverTime??new G(10),this.emissionOverDistance=e.emissionOverDistance??new G(0),this.emissionBursts=e.emissionBursts??[],this.onlyUsedByOther=e.onlyUsedByOther??!1,this.emitterShape=e.shape??new ur,this.behaviors=e.behaviors??[],this.worldSpace=e.worldSpace??!1,this.rendererEmitterSettings=e.rendererEmitterSettings??{},e.renderMode===X.StretchedBillBoard){let t=this.rendererEmitterSettings;e.speedFactor!==void 0&&(t.speedFactor=e.speedFactor),t.speedFactor=t.speedFactor??0,t.lengthFactor=t.lengthFactor??0}this.rendererSettings={instancingGeometry:e.instancingGeometry??nl,renderMode:e.renderMode??X.BillBoard,renderOrder:e.renderOrder??0,material:e.material,uTileCount:e.uTileCount??1,vTileCount:e.vTileCount??1,blendTiles:e.blendTiles??!1,softParticles:e.softParticles??!1,softNearFade:e.softNearFade??0,softFarFade:e.softFarFade??0,layers:e.layers??new b},this.neededToUpdateRender=!0,this.particles=[],this.startTileIndex=e.startTileIndex||new G(0),this.emitter=new sc(this),this.paused=!1,this.particleNum=0,this.emissionState={isBursting:!1,burstParticleIndex:0,burstParticleCount:0,burstIndex:0,burstWaveIndex:0,time:0,waitEmiting:0,travelDistance:0},this.emissionBursts.forEach(e=>e.count.startGen(this.memory)),this.emissionOverDistance.startGen(this.memory),this.emitEnded=!1,this.markForDestroy=!1,this.prewarmed=!1}pause(){this.paused=!0}play(){this.paused=!1}stop(){this.restart(),this.pause()}spawn(e,t,n){uc.setFromRotationMatrix(n);let r=dc,i=uc,a=el;n.decompose(r,i,a);for(let r=0;r<e;r++){for(t.burstParticleIndex=r,this.particleNum++;this.particles.length<this.particleNum;)this.rendererSettings.renderMode===X.Trail?this.particles.push(new ia):this.particles.push(new na);let e=this.particles[this.particleNum-1];if(e.reset(),e.speedModifier=1,this.startColor.startGen(e.memory),this.startColor.genColor(e.memory,e.startColor,this.emissionState.time),e.color.copy(e.startColor),this.startSpeed.startGen(e.memory),e.startSpeed=this.startSpeed.genValue(e.memory,t.time/this.duration),this.startLife.startGen(e.memory),e.life=this.startLife.genValue(e.memory,t.time/this.duration),e.age=0,this.startSize.startGen(e.memory),this.startSize.type===`vec3function`)this.startSize.genValue(e.memory,e.startSize,t.time/this.duration);else{let n=this.startSize.genValue(e.memory,t.time/this.duration);e.startSize.set(n,n,n)}if(this.startTileIndex.startGen(e.memory),e.uvTile=this.startTileIndex.genValue(e.memory),e.size.copy(e.startSize),this.rendererSettings.renderMode===X.Mesh||this.rendererSettings.renderMode===X.BillBoard||this.rendererSettings.renderMode===X.VerticalBillBoard||this.rendererSettings.renderMode===X.HorizontalBillBoard||this.rendererSettings.renderMode===X.StretchedBillBoard){let n=e;this.startRotation.startGen(e.memory),this.rendererSettings.renderMode===X.Mesh?(n.rotation instanceof F||(n.rotation=new F),this.startRotation.type===`rotation`?this.startRotation.genValue(e.memory,n.rotation,1,t.time/this.duration):n.rotation.setFromAxisAngle(lc,this.startRotation.genValue(n.memory,t.time/this.duration))):n.rotation=this.startRotation.type===`rotation`?0:this.startRotation.genValue(n.memory,t.time/this.duration)}else if(this.rendererSettings.renderMode===X.Trail){let n=e;this.rendererEmitterSettings.startLength.startGen(n.memory),n.length=this.rendererEmitterSettings.startLength.genValue(n.memory,t.time/this.duration)}if(this.emitterShape.initialize(e,t),this.rendererSettings.renderMode===X.Trail&&this.rendererEmitterSettings.followLocalOrigin){let t=e;t.localPosition=new I().copy(t.position)}this.worldSpace?(e.position.applyMatrix4(n),e.startSize.multiply(a).abs(),e.size.copy(e.startSize),e.velocity.multiply(a).applyMatrix3(this.normalMatrix),e.rotation&&e.rotation instanceof F&&e.rotation.multiplyQuaternions(uc,e.rotation)):this.onlyUsedByOther&&(e.parentMatrix=n);for(let t=0;t<this.behaviors.length;t++)this.behaviors[t].initialize(e,this)}}endEmit(){this.emitEnded=!0,this.autoDestroy&&(this.markForDestroy=!0),this.fire({type:`emitEnd`,particleSystem:this})}dispose(){this._renderer&&this._renderer.deleteSystem(this),this.emitter.dispose(),this.emitter.parent&&this.emitter.parent.remove(this.emitter),this.fire({type:`destroy`,particleSystem:this})}restart(){this.memory.length=0,this.paused=!1,this.particleNum=0,this.emissionState.isBursting=!1,this.emissionState.burstIndex=0,this.emissionState.burstWaveIndex=0,this.emissionState.time=0,this.emissionState.waitEmiting=0,this.behaviors.forEach(e=>{e.reset()}),this.emitEnded=!1,this.markForDestroy=!1,this.prewarmed=!1,this.emissionBursts.forEach(e=>e.count.startGen(this.memory)),this.emissionOverDistance.startGen(this.memory)}update(e){if(this.paused)return;let t=this.emitter;for(;t.parent;)t=t.parent;if(t.type!==`Scene`)this.dispose();else if(this.firstTimeUpdate&&(this.firstTimeUpdate=!1,this.emitter.updateWorldMatrix(!0,!1)),this.emitEnded&&this.particleNum===0)this.markForDestroy&&this.emitter.parent&&this.dispose();else{if(this.looping&&this.prewarm&&!this.prewarmed){this.prewarmed=!0;for(let e=0;e<this.duration*tl;e++)this.update(1/tl)}e>.1&&(e=.1),this.neededToUpdateRender&&=(this._renderer&&this._renderer.updateSystem(this),!1),this.onlyUsedByOther||this.emit(e,this.emissionState,this.emitter.matrixWorld),this.emitterShape.update(this,e);for(let t=0;t<this.behaviors.length;t++){this.behaviors[t].frameUpdate(e);for(let n=0;n<this.particleNum;n++)this.particles[n].died||this.behaviors[t].update(this.particles[n],e)}for(let t=0;t<this.particleNum;t++)this.rendererEmitterSettings.followLocalOrigin&&this.particles[t].localPosition?(this.particles[t].position.copy(this.particles[t].localPosition),this.particles[t].parentMatrix?this.particles[t].position.applyMatrix4(this.particles[t].parentMatrix):this.particles[t].position.applyMatrix4(this.emitter.matrixWorld)):this.particles[t].position.addScaledVector(this.particles[t].velocity,e*this.particles[t].speedModifier),this.particles[t].age+=e;if(this.rendererSettings.renderMode===X.Trail)for(let e=0;e<this.particleNum;e++)this.particles[e].update();for(let e=0;e<this.particleNum;e++){let t=this.particles[e];t.died&&(!(t instanceof ia)||t.previous.length===0)&&(this.particles[e]=this.particles[this.particleNum-1],this.particles[this.particleNum-1]=t,this.particleNum--,e--,this.fire({type:`particleDied`,particleSystem:this,particle:t}))}}}emit(e,t,n){t.time>this.duration&&(this.looping?(t.time-=this.duration,t.burstIndex=0,this.behaviors.forEach(e=>{e.reset()})):!this.emitEnded&&!this.onlyUsedByOther&&this.endEmit()),this.normalMatrix.getNormalMatrix(n);let r=Math.ceil(t.waitEmiting);for(this.spawn(r,t,n),t.waitEmiting-=r;t.burstIndex<this.emissionBursts.length&&this.emissionBursts[t.burstIndex].time<=t.time;){if(Math.random()<this.emissionBursts[t.burstIndex].probability){let e=this.emissionBursts[t.burstIndex].count.genValue(this.memory,this.time);t.isBursting=!0,t.burstParticleCount=e,this.spawn(e,t,n),t.isBursting=!1}t.burstIndex++}if(!this.emitEnded&&(t.waitEmiting+=e*this.emissionOverTime.genValue(this.memory,t.time/this.duration),t.previousWorldPos!=null)){this.temp.set(n.elements[12],n.elements[13],n.elements[14]),t.travelDistance+=t.previousWorldPos.distanceTo(this.temp);let e=this.emissionOverDistance.genValue(this.memory,t.time/this.duration);if(t.travelDistance*e>0){let n=Math.floor(t.travelDistance*e);t.travelDistance-=n/e,t.waitEmiting+=n}}t.previousWorldPos===void 0&&(t.previousWorldPos=new I),t.previousWorldPos.set(n.elements[12],n.elements[13],n.elements[14]),t.time+=e}toJSON(e,t={}){if((e===void 0||typeof e==`string`)&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}}),e.materials[this.rendererSettings.material.uuid]=this.rendererSettings.material.toJSON(e),t.useUrlForImage&&this.texture?.source!==void 0){let t=this.texture.source;e.images[t.uuid]={uuid:t.uuid,url:this.texture.image.url}}let n;n=this.renderMode===X.Trail?{startLength:this.rendererEmitterSettings.startLength.toJSON(),followLocalOrigin:this.rendererEmitterSettings.followLocalOrigin}:this.renderMode===X.Mesh?{}:this.renderMode===X.StretchedBillBoard?{speedFactor:this.rendererEmitterSettings.speedFactor,lengthFactor:this.rendererEmitterSettings.lengthFactor}:{};let r=this.rendererSettings.instancingGeometry;return e.geometries&&!e.geometries[r.uuid]&&(e.geometries[r.uuid]=r.toJSON()),{version:`3.0`,autoDestroy:this.autoDestroy,looping:this.looping,prewarm:this.prewarm,duration:this.duration,shape:this.emitterShape.toJSON(),startLife:this.startLife.toJSON(),startSpeed:this.startSpeed.toJSON(),startRotation:this.startRotation.toJSON(),startSize:this.startSize.toJSON(),startColor:this.startColor.toJSON(),emissionOverTime:this.emissionOverTime.toJSON(),emissionOverDistance:this.emissionOverDistance.toJSON(),emissionBursts:this.emissionBursts.map(e=>({time:e.time,count:e.count.toJSON(),probability:e.probability,interval:e.interval,cycle:e.cycle})),onlyUsedByOther:this.onlyUsedByOther,instancingGeometry:this.rendererSettings.instancingGeometry.uuid,renderOrder:this.renderOrder,renderMode:this.renderMode,rendererEmitterSettings:n,material:this.rendererSettings.material.uuid,layers:this.layers.mask,startTileIndex:this.startTileIndex.toJSON(),uTileCount:this.uTileCount,vTileCount:this.vTileCount,blendTiles:this.blendTiles,softParticles:this.rendererSettings.softParticles,softFarFade:this.rendererSettings.softFarFade,softNearFade:this.rendererSettings.softNearFade,behaviors:this.behaviors.map(e=>e.toJSON()),worldSpace:this.worldSpace}}static fromJSON(t,n,r){let i=ri(t.shape,n),a;if(t.renderMode===X.Trail){let e=t.rendererEmitterSettings;a={startLength:e.startLength==null?new G(30):K(e.startLength),followLocalOrigin:e.followLocalOrigin}}else t.renderMode===X.Mesh?a={}:t.renderMode===X.StretchedBillBoard?(a=t.rendererEmitterSettings,t.speedFactor!=null&&(a.speedFactor=t.speedFactor)):a={};let o=new b;t.layers&&(o.mask=t.layers);let s=new e({autoDestroy:t.autoDestroy,looping:t.looping,prewarm:t.prewarm,duration:t.duration,shape:i,startLife:K(t.startLife),startSpeed:K(t.startSpeed),startRotation:er(t.startRotation),startSize:er(t.startSize),startColor:tn(t.startColor),emissionOverTime:K(t.emissionOverTime),emissionOverDistance:K(t.emissionOverDistance),emissionBursts:t.emissionBursts?.map(e=>({time:e.time,count:typeof e.count==`number`?new G(e.count):K(e.count),probability:e.probability??1,interval:e.interval??.1,cycle:e.cycle??1})),onlyUsedByOther:t.onlyUsedByOther,instancingGeometry:n.geometries[t.instancingGeometry],renderMode:t.renderMode,rendererEmitterSettings:a,renderOrder:t.renderOrder,layers:o,material:t.material?n.materials[t.material]:t.texture?new T({map:n.textures[t.texture],transparent:t.transparent??!0,blending:t.blending,side:2}):new T({color:0xffffff,transparent:!0,blending:2,side:2}),startTileIndex:typeof t.startTileIndex==`number`?new G(t.startTileIndex):K(t.startTileIndex),uTileCount:t.uTileCount,vTileCount:t.vTileCount,blendTiles:t.blendTiles,softParticles:t.softParticles,softFarFade:t.softFarFade,softNearFade:t.softNearFade,behaviors:[],worldSpace:t.worldSpace});return s.behaviors=t.behaviors.map(e=>{let t=ss(e,s);return t&&t.type===`EmitSubParticleSystem`&&(r[e.subParticleSystem]=t),t}).filter(e=>e!==null),s}addBehavior(e){this.behaviors.push(e)}getRendererSettings(){return this.rendererSettings}addEventListener(e,t){this.listeners[e]||(this.listeners[e]=[]),this.listeners[e].push(t)}removeAllEventListeners(e){this.listeners[e]&&(this.listeners[e]=[])}removeEventListener(e,t){if(this.listeners[e]){let n=this.listeners[e].indexOf(t);n!==-1&&this.listeners[e].splice(n,1)}}fire(e){this.listeners[e.type]&&this.listeners[e.type].forEach(t=>t(e))}clone(){let t=[];for(let e of this.emissionBursts){let n={};Object.assign(n,e),t.push(n)}let n=[],r;for(let e of this.behaviors)n.push(e.clone());r=this.renderMode===X.Trail?{startLength:this.rendererEmitterSettings.startLength.clone(),followLocalOrigin:this.rendererEmitterSettings.followLocalOrigin}:this.renderMode===X.StretchedBillBoard?{lengthFactor:this.rendererEmitterSettings.lengthFactor,speedFactor:this.rendererEmitterSettings.speedFactor}:{};let i=new b;return i.mask=this.layers.mask,new e({autoDestroy:this.autoDestroy,looping:this.looping,duration:this.duration,shape:this.emitterShape.clone(),startLife:this.startLife.clone(),startSpeed:this.startSpeed.clone(),startRotation:this.startRotation.clone(),startSize:this.startSize.clone(),startColor:this.startColor.clone(),emissionOverTime:this.emissionOverTime.clone(),emissionOverDistance:this.emissionOverDistance.clone(),emissionBursts:t,onlyUsedByOther:this.onlyUsedByOther,instancingGeometry:this.rendererSettings.instancingGeometry,renderMode:this.renderMode,renderOrder:this.renderOrder,rendererEmitterSettings:r,material:this.rendererSettings.material,startTileIndex:this.startTileIndex,uTileCount:this.uTileCount,vTileCount:this.vTileCount,blendTiles:this.blendTiles,softParticles:this.softParticles,softFarFade:this.softFarFade,softNearFade:this.softNearFade,behaviors:n,worldSpace:this.worldSpace,layers:i})}};function il(e,t){return{buffers:e,bytesPerInstance:e.reduce((e,t)=>e+t.stride*(t.half?2:4),0),...t}}var al=il([{stride:12,half:!1,attributes:[{name:`offset`,itemSize:3,offset:0},{name:`rotation`,itemSize:1,offset:3},{name:`size`,itemSize:3,offset:4},{name:`uvTile`,itemSize:1,offset:7},{name:`color`,itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,size:{buffer:0,offset:4},uvTile:{buffer:0,offset:7},color:{buffer:0,offset:8},velocity:null}),ol=il([{stride:16,half:!1,attributes:[...al.buffers[0].attributes,{name:`velocity`,itemSize:4,offset:12}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,size:{buffer:0,offset:4},uvTile:{buffer:0,offset:7},color:{buffer:0,offset:8},velocity:{buffer:0,offset:12}}),sl=il([{stride:16,half:!1,attributes:[{name:`offset`,itemSize:3,offset:0},{name:`uvTile`,itemSize:1,offset:3},{name:`rotation`,itemSize:4,offset:4},{name:`size`,itemSize:3,offset:8},{name:`color`,itemSize:4,offset:12}]}],{offset:{buffer:0,offset:0},uvTile:{buffer:0,offset:3},rotation:{buffer:0,offset:4},rotationSize:4,size:{buffer:0,offset:8},color:{buffer:0,offset:12},velocity:null}),cl=il([{stride:5,half:!1,attributes:[{name:`offset`,itemSize:3,offset:0},{name:`rotation`,itemSize:1,offset:3},{name:`uvTile`,itemSize:1,offset:4}]},{stride:8,half:!0,attributes:[{name:`color`,itemSize:4,offset:0},{name:`size`,itemSize:4,offset:4}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,uvTile:{buffer:0,offset:4},color:{buffer:1,offset:0},size:{buffer:1,offset:4},velocity:null}),ll=il([cl.buffers[0],{stride:12,half:!0,attributes:[...cl.buffers[1].attributes,{name:`velocity`,itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,uvTile:{buffer:0,offset:4},color:{buffer:1,offset:0},size:{buffer:1,offset:4},velocity:{buffer:1,offset:8}}),ul=il([{stride:4,half:!1,attributes:[{name:`offset`,itemSize:3,offset:0},{name:`uvTile`,itemSize:1,offset:3}]},{stride:12,half:!0,attributes:[{name:`rotation`,itemSize:4,offset:0},{name:`color`,itemSize:4,offset:4},{name:`size`,itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},uvTile:{buffer:0,offset:3},rotation:{buffer:1,offset:0},rotationSize:4,color:{buffer:1,offset:4},size:{buffer:1,offset:8},velocity:null});function dl(e,t={}){let n=t.halfFloat===!0&&typeof globalThis.Float16Array==`function`;switch(e){case X.Mesh:return n?ul:sl;case X.StretchedBillBoard:return n?ll:ol;case X.BillBoard:case X.HorizontalBillBoard:case X.VerticalBillBoard:return n?cl:al;default:throw Error(`render mode unavailable`)}}var eu={stride:17,position:0,previous:3,next:6,side:9,width:10,uv:11,color:13,attributes:[{name:`position`,itemSize:3,offset:0},{name:`previous`,itemSize:3,offset:3},{name:`next`,itemSize:3,offset:6},{name:`side`,itemSize:1,offset:9},{name:`width`,itemSize:1,offset:10},{name:`uv`,itemSize:2,offset:11},{name:`color`,itemSize:4,offset:13}]},tu=class extends cc{get instanceBuffer(){return this.instanceBuffers[0]}constructor(e){super(e),this.instanceBuffers=[],this.scratch_=null,this.repack_=null,this.vector_=new I,this.vector2_=new I,this.vector3_=new I,this.quaternion_=new F,this.quaternion2_=new F,this.quaternion3_=new F,this.rotationMat_=new ue,this.rotationMat2_=new ue,this.maxParticles=1e3,this.layout=dl(e.renderMode)}get fullLayout(){return dl(this.settings.renderMode)}buildExpandableBuffers(){this.instanceBuffers=this.layout.buffers.map(e=>{let t=this.maxParticles*e.stride,n=e.half?new globalThis.Float16Array(t):new Float32Array(t),r=new p(n,e.stride,1);r.setUsage(a);for(let t of e.attributes)this.geometry.setAttribute(t.name,new m(r,t.itemSize,t.offset));return r});let e=this.fullLayout;if(this.layout!==e){this.scratch_=new Float32Array(this.maxParticles*e.buffers[0].stride);let t=e.buffers[0].attributes,n=[];this.layout.buffers.forEach((e,r)=>{for(let i of e.attributes){let e=t.find(e=>e.name===i.name);n.push(r,i.offset,e.offset,Math.min(i.itemSize,e.itemSize))}}),this.repack_=new Int32Array(n)}else this.scratch_=null,this.repack_=null}setupBuffers(){this.geometry&&this.geometry.dispose(),this.geometry=new g,this.geometry.instanceCount=0,this.geometry.setIndex(this.settings.instancingGeometry.getIndex()),this.settings.instancingGeometry.hasAttribute(`normal`)&&this.geometry.setAttribute(`normal`,this.settings.instancingGeometry.getAttribute(`normal`)),this.geometry.setAttribute(`position`,this.settings.instancingGeometry.getAttribute(`position`)),this.settings.instancingGeometry.hasAttribute(`uv`)&&this.geometry.setAttribute(`uv`,this.settings.instancingGeometry.getAttribute(`uv`)),this.buildExpandableBuffers()}expandBuffers(e){for(;e>=this.maxParticles;)this.maxParticles*=2;this.setupBuffers()}update(){let e=this.collectVisibleSystems(),t=0;for(let n=0;n<e.length;n++)t+=e[n].particleNum;t>this.maxParticles&&this.expandBuffers(t);let n=this.fullLayout,r=n.buffers[0].stride,i=n.offset.offset,a=n.rotation.offset,o=n.size.offset,s=n.uvTile.offset,c=n.color.offset,l=n.velocity?n.velocity.offset:-1,u=this.settings.renderMode===X.Mesh,d=this.scratch_??this.instanceBuffers[0].array,f=0;for(let t=0;t<e.length;t++){let n=e[t],p=n.emitter;p.updateMatrixWorld&&(p.updateWorldMatrix(!0,!1),p.updateMatrixWorld(!0));let m=n.particles,h=n.particleNum,g=this.quaternion2_,_=this.vector2_,v=this.vector3_;n.emitter.matrixWorld.decompose(_,g,v),this.rotationMat_.setFromMatrix4(n.emitter.matrixWorld);let y=n.worldSpace,b=n.emitter.matrixWorld.elements,x=Math.abs(v.x),S=Math.abs(v.y),C=Math.abs(v.z),w=0,T=0;l>=0&&((w=n.rendererEmitterSettings.speedFactor)===0&&(w=.001),T=n.rendererEmitterSettings.lengthFactor);for(let e=0;e<h;e++,f++){let t=m[e],n=f*r;if(u){let e;if(y)e=t.rotation;else{let n;n=t.parentMatrix?this.quaternion3_.setFromRotationMatrix(t.parentMatrix):g,e=this.quaternion_,e.copy(n).multiply(t.rotation)}d[n+a]=e.x,d[n+a+1]=e.y,d[n+a+2]=e.z,d[n+a+3]=e.w}else d[n+a]=t.rotation;let p=t.position,h=t.size;if(y)d[n+i]=p.x,d[n+i+1]=p.y,d[n+i+2]=p.z,d[n+o]=h.x,d[n+o+1]=h.y,d[n+o+2]=h.z;else{let e=t.parentMatrix?t.parentMatrix.elements:b,r=p.x,a=p.y,s=p.z,c=1/(e[3]*r+e[7]*a+e[11]*s+e[15]);d[n+i]=(e[0]*r+e[4]*a+e[8]*s+e[12])*c,d[n+i+1]=(e[1]*r+e[5]*a+e[9]*s+e[13])*c,d[n+i+2]=(e[2]*r+e[6]*a+e[10]*s+e[14])*c,t.parentMatrix?(d[n+o]=h.x,d[n+o+1]=h.y,d[n+o+2]=h.z):(d[n+o]=h.x*x,d[n+o+1]=h.y*S,d[n+o+2]=h.z*C)}let _=t.color;if(d[n+c]=_.x,d[n+c+1]=_.y,d[n+c+2]=_.z,d[n+c+3]=_.w,d[n+s]=t.uvTile,l>=0){let e;y?e=t.velocity:(e=this.vector_,t.parentMatrix?(this.rotationMat2_.setFromMatrix4(t.parentMatrix),e.copy(t.velocity).applyMatrix3(this.rotationMat2_)):e.copy(t.velocity).applyMatrix3(this.rotationMat_)),d[n+l]=e.x*w,d[n+l+1]=e.y*w,d[n+l+2]=e.z*w,d[n+l+3]=T}}}if(this.geometry.instanceCount=f,this.repack_!==null&&this.repack(f,r),f>0)for(let e=0;e<this.instanceBuffers.length;e++){let t=this.instanceBuffers[e];t.clearUpdateRanges(),t.addUpdateRange(0,f*this.layout.buffers[e].stride),t.needsUpdate=!0}}repack(e,t){let n=this.scratch_,r=this.repack_,i=this.layout.buffers;for(let a=0;a<r.length;a+=4){let o=r[a],s=this.instanceBuffers[o].array,c=i[o].stride,l=r[a+1],u=r[a+2],d=r[a+3];for(let r=0;r<e;r++){let e=r*c+l,i=r*t+u;for(let t=0;t<d;t++)s[e+t]=n[i+t]}}}dispose(){this.geometry.dispose()}},nu=class extends cc{constructor(e){super(e),this.vector_=new I,this.vector2_=new I,this.vector3_=new I,this.quaternion_=new F,this.maxParticles=1e4}setupBuffers(){this.geometry&&this.geometry.dispose(),this.geometry=new i,this.geometry.setDrawRange(0,0);let e=this.maxParticles*2,t=e<=65536?new Uint16Array(this.maxParticles*6):new Uint32Array(this.maxParticles*6);this.indexBuffer=new u(t,1),this.indexBuffer.setUsage(a),this.geometry.setIndex(this.indexBuffer);let n=eu;this.vertexBuffer=new x(new Float32Array(e*n.stride),n.stride),this.vertexBuffer.setUsage(a);for(let e of n.attributes)this.geometry.setAttribute(e.name,new m(this.vertexBuffer,e.itemSize,e.offset))}expandBuffers(e){for(;e>=this.maxParticles;)this.maxParticles*=2;this.setupBuffers()}update(){let e=0,t=0,n=0,r=this.collectVisibleSystems();for(let e=0;e<r.length;e++){let t=r[e];for(let e=0;e<t.particleNum;e++)n+=t.particles[e].previous.length*2}n>this.maxParticles&&this.expandBuffers(n);let i=eu,a=i.stride,o=i.position,s=i.previous,c=i.next,l=i.side,u=i.width,d=i.uv,f=i.color,p=this.vertexBuffer.array,m=this.indexBuffer.array,h=this.settings.uTileCount,g=this.settings.vTileCount,_=1/h,v=1/g;for(let n=0;n<r.length;n++){let i=r[n],h=i.emitter;h.updateMatrixWorld&&(h.updateWorldMatrix(!0,!1),h.updateMatrixWorld(!0));let y=this.quaternion_,b=this.vector2_,x=this.vector3_;i.emitter.matrixWorld.decompose(b,y,x);let S=(Math.abs(x.x)+Math.abs(x.y)+Math.abs(x.z))/3,C=i.worldSpace,w=i.emitter.matrixWorld.elements,T=i.particles,E=i.particleNum;for(let n=0;n<E;n++){let r=T[n],i=r.uvTile%g,h=Math.floor(r.uvTile/g+.001),y=C?null:r.parentMatrix?r.parentMatrix.elements:w,b=C||r.parentMatrix?1:S,x=r.previous.length,E=r.previous.values(),D=E.next(),O=D.value,k=O,A;D.done||(D=E.next()),A=D.value===void 0?k:D.value;for(let n=0;n<x;n++,e+=2){let r=e*a,S=r+a;ru(p,r+o,S+o,k.position,y),ru(p,r+s,S+s,O.position,y),ru(p,r+c,S+c,A.position,y),p[r+l]=1,p[S+l]=-1;let C=k.size*b;p[r+u]=C,p[S+u]=C;let w=(n/x+i)*_;p[r+d]=w,p[r+d+1]=(g-h-1)*v,p[S+d]=w,p[S+d+1]=(g-h)*v;let T=k.color;if(p[r+f]=T.x,p[r+f+1]=T.y,p[r+f+2]=T.z,p[r+f+3]=T.w,p[S+f]=T.x,p[S+f+1]=T.y,p[S+f+2]=T.z,p[S+f+3]=T.w,n+1<x){let n=t*3;m[n]=e,m[n+1]=e+1,m[n+2]=e+2,m[n+3]=e+2,m[n+4]=e+1,m[n+5]=e+3,t+=2}O=k,k=A,D.done||(D=E.next(),D.value!==void 0&&(A=D.value))}}}this.vertexBuffer.clearUpdateRanges(),this.vertexBuffer.addUpdateRange(0,e*a),this.vertexBuffer.needsUpdate=!0,this.indexBuffer.clearUpdateRanges(),this.indexBuffer.addUpdateRange(0,t*3),this.indexBuffer.needsUpdate=!0,this.geometry.setDrawRange(0,t*3)}dispose(){this.geometry.dispose()}};function ru(e,t,n,r,i){let a=r.x,o=r.y,s=r.z;if(i!==null){let e=1/(i[3]*a+i[7]*o+i[11]*s+i[15]),t=(i[0]*a+i[4]*o+i[8]*s+i[12])*e,n=(i[1]*a+i[5]*o+i[9]*s+i[13])*e,r=(i[2]*a+i[6]*o+i[10]*s+i[14])*e;a=t,o=n,s=r}e[t]=a,e[t+1]=o,e[t+2]=s,e[n]=a,e[n+1]=o,e[n+2]=s}var iu=`

#include <common>
#include <color_pars_fragment>
#include <map_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
#include <alphatest_pars_fragment>

#include <tile_pars_fragment>
#include <soft_pars_fragment>

void main() {

    #include <clipping_planes_fragment>
    
    vec3 outgoingLight = vec3( 0.0 );
    vec4 diffuseColor = vColor;
    
    #include <logdepthbuf_fragment>
    
    #include <tile_fragment>
    #include <alphatest_fragment>

    outgoingLight = diffuseColor.rgb;
    
    #ifdef USE_COLOR_AS_ALPHA
    gl_FragColor = vec4( outgoingLight, diffuseColor.r );
    #else
    gl_FragColor = vec4( outgoingLight, diffuseColor.a );
    #endif
    
    #include <soft_fragment>
    #include <tonemapping_fragment>
}
`,au=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute float rotation;
attribute vec3 size;

void main() {
	
    vec2 alignedPosition = position.xy * size.xy;
    
    vec2 rotatedPosition;
    rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
    rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
#ifdef HORIZONTAL
    vec4 mvPosition = modelMatrix * vec4( offset, 1.0 );
    mvPosition.x += rotatedPosition.x;
    mvPosition.z -= rotatedPosition.y;
    mvPosition = viewMatrix * mvPosition;
#elif defined(VERTICAL)
    vec4 mvPosition = modelMatrix * vec4( offset, 1.0 );
    mvPosition.y += rotatedPosition.y;
    mvPosition = viewMatrix * mvPosition;
    mvPosition.x += rotatedPosition.x;
#else
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    mvPosition.xy += rotatedPosition;
#endif

	vColor = color;

	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>

	#include <clipping_planes_vertex>

	#include <tile_vertex>
	#include <soft_vertex>
}
`,ou=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute vec4 rotation;
attribute vec3 size;
// attribute vec4 color;

void main() {

    float x2 = rotation.x + rotation.x, y2 = rotation.y + rotation.y, z2 = rotation.z + rotation.z;
    float xx = rotation.x * x2, xy = rotation.x * y2, xz = rotation.x * z2;
    float yy = rotation.y * y2, yz = rotation.y * z2, zz = rotation.z * z2;
    float wx = rotation.w * x2, wy = rotation.w * y2, wz = rotation.w * z2;
    float sx = size.x, sy = size.y, sz = size.z;
    
    mat4 matrix = mat4(( 1.0 - ( yy + zz ) ) * sx, ( xy + wz ) * sx, ( xz - wy ) * sx, 0.0,  // 1. column
                      ( xy - wz ) * sy, ( 1.0 - ( xx + zz ) ) * sy, ( yz + wx ) * sy, 0.0,  // 2. column
                      ( xz + wy ) * sz, ( yz - wx ) * sz, ( 1.0 - ( xx + yy ) ) * sz, 0.0,  // 3. column
                      offset.x, offset.y, offset.z, 1.0);
    
    vec4 mvPosition = modelViewMatrix * (matrix * vec4( position, 1.0 ));

	vColor = color;

	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
    #include <tile_vertex>
    #include <soft_vertex>
}
`,su=`
#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>

attribute vec3 offset;
attribute vec4 rotation;
attribute vec3 size;
#include <tile_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

    #include <tile_vertex>
    float x2 = rotation.x + rotation.x, y2 = rotation.y + rotation.y, z2 = rotation.z + rotation.z;
    float xx = rotation.x * x2, xy = rotation.x * y2, xz = rotation.x * z2;
    float yy = rotation.y * y2, yz = rotation.y * z2, zz = rotation.z * z2;
    float wx = rotation.w * x2, wy = rotation.w * y2, wz = rotation.w * z2;
    float sx = size.x, sy = size.y, sz = size.z;

    mat4 particleMatrix = mat4(( 1.0 - ( yy + zz ) ) * sx, ( xy + wz ) * sx, ( xz - wy ) * sx, 0.0,  // 1. column
                      ( xy - wz ) * sy, ( 1.0 - ( xx + zz ) ) * sy, ( yz + wx ) * sy, 0.0,  // 2. column
                      ( xz + wy ) * sz, ( yz - wx ) * sz, ( 1.0 - ( xx + yy ) ) * sz, 0.0,  // 3. column
                      offset.x, offset.y, offset.z, 1.0);

#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>

#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>

	// replace defaultnormal_vertex
	vec3 transformedNormal = objectNormal;
    mat3 m = mat3( particleMatrix );
    transformedNormal /= vec3( dot( m[ 0 ], m[ 0 ] ), dot( m[ 1 ], m[ 1 ] ), dot( m[ 2 ], m[ 2 ] ) );
    transformedNormal = m * transformedNormal;
    transformedNormal = normalMatrix * transformedNormal;
    #ifdef FLIP_SIDED
        transformedNormal = - transformedNormal;
    #endif
    #ifdef USE_TANGENT
        vec3 transformedTangent = ( modelViewMatrix * vec4( objectTangent, 0.0 ) ).xyz;
        #ifdef FLIP_SIDED
        transformedTangent = - transformedTangent;
        #endif
    #endif

	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>

	// replace include <project_vertex>
  vec4 mvPosition = vec4( transformed, 1.0 );
  mvPosition = modelViewMatrix * (particleMatrix * mvPosition);
	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	
	vViewPosition = - mvPosition.xyz;
	
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
    vWorldPosition = worldPosition.xyz;
#endif
}
`,cu=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute float rotation;
attribute vec3 size;
attribute vec4 velocity;

uniform float speedFactor;

void main() {
    float lengthFactor = velocity.w;
    float avgSize = (size.x + size.y) * 0.5;
#ifdef USE_SKEW
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    vec3 viewVelocity = normalMatrix * velocity.xyz;

    vec3 scaledPos = vec3(position.xy * size.xy, position.z);
    float vlength = length(viewVelocity);
    vec3 projVelocity =  dot(scaledPos, viewVelocity) * viewVelocity / vlength;
    mvPosition.xyz += scaledPos + projVelocity * (speedFactor / avgSize + lengthFactor / vlength);
#else
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    vec3 viewVelocity = normalMatrix * velocity.xyz;
    float vlength = length(viewVelocity); 
    mvPosition.xyz += position.y * normalize(cross(mvPosition.xyz, viewVelocity)) * avgSize; // switch the cross to  match unity implementation
    mvPosition.xyz -= (position.x + 0.5) * viewVelocity * (1.0 + lengthFactor / vlength) * avgSize; // minus position.x to match unity implementation
#endif
	vColor = color;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <tile_vertex>
	#include <soft_vertex>
}
`;function lu(e){return e===0?`uv`:`uv${e}`}var uu=class extends w{constructor(e){super(e)}onBeforeCompile(e,t){super.onBeforeCompile(e,t),e.vertexShader=su}},du=class extends r{constructor(e){super(e)}onBeforeCompile(e,t){super.onBeforeCompile(e,t),e.vertexShader=su}},ed=class extends tu{constructor(e){super(e),this.setupBuffers(),this.rebuildMaterial()}rebuildMaterial(){this.layers.mask=this.settings.layers.mask;let e={},n={};this.settings.material.type!==`MeshStandardMaterial`&&this.settings.material.type!==`MeshPhysicalMaterial`&&(e.map=new t(this.settings.material.map)),this.settings.material.alphaTest&&(n.USE_ALPHATEST=``,e.alphaTest=new t(this.settings.material.alphaTest)),n.USE_UV=``;let r=this.settings.uTileCount,i=this.settings.vTileCount,a;if((r>1||i>1)&&(n.UV_TILE=``,e.tileCount=new t(new le(r,i))),this.settings.material.defines&&this.settings.material.defines.USE_COLOR_AS_ALPHA!==void 0&&(n.USE_COLOR_AS_ALPHA=``),this.settings.material.normalMap&&(n.USE_NORMALMAP=``,n.NORMALMAP_UV=lu(this.settings.material.normalMap.channel),e.normalMapTransform=new t(new ue().copy(this.settings.material.normalMap.matrix))),this.settings.material.map&&(n.USE_MAP=``,this.settings.blendTiles&&(n.TILE_BLEND=``),n.MAP_UV=lu(this.settings.material.map.channel),e.mapTransform=new t(new ue().copy(this.settings.material.map.matrix))),n.USE_COLOR_ALPHA=``,this.settings.softParticles){n.SOFT_PARTICLES=``;let r=this.settings.softNearFade,i=1/(this.settings.softFarFade-this.settings.softNearFade);e.softParams=new t(new le(r,i)),e.depthTexture=new t(null);let o=e.projParams=new t(new H);a=(e,t,n)=>{o.value.set(n.near,n.far,0,0)}}let o=!1;if(this.settings.renderMode===X.BillBoard||this.settings.renderMode===X.VerticalBillBoard||this.settings.renderMode===X.HorizontalBillBoard||this.settings.renderMode===X.Mesh){let t,r;this.settings.renderMode===X.Mesh?this.settings.material.type===`MeshStandardMaterial`||this.settings.material.type===`MeshPhysicalMaterial`?(n.USE_COLOR=``,t=su,r=iu,o=!0):(t=ou,r=iu):(t=au,r=iu),this.settings.renderMode===X.VerticalBillBoard?n.VERTICAL=``:this.settings.renderMode===X.HorizontalBillBoard&&(n.HORIZONTAL=``);let i=!1;this.settings.renderMode===X.Mesh&&(this.settings.material.type===`MeshStandardMaterial`?(this.material=new uu({}),this.material.copy(this.settings.material),this.material.uniforms=e,this.material.defines=n,i=!0):this.settings.material.type===`MeshPhysicalMaterial`&&(this.material=new du({}),this.material.copy(this.settings.material),this.material.uniforms=e,this.material.defines=n,i=!0)),i||(this.material=new _({uniforms:e,defines:n,vertexShader:t,fragmentShader:r,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,blending:this.settings.material.blending,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha,side:this.settings.material.side,alphaTest:this.settings.material.alphaTest,depthTest:this.settings.material.depthTest,lights:o}))}else if(this.settings.renderMode===X.StretchedBillBoard)e.speedFactor=new t(1),this.material=new _({uniforms:e,defines:n,vertexShader:cu,fragmentShader:iu,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,blending:this.settings.material.blending,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha,side:this.settings.material.side,alphaTest:this.settings.material.alphaTest,depthTest:this.settings.material.depthTest});else throw Error(`render mode unavailable`);this.material&&a&&(this.material.onBeforeRender=a)}},td=`

#include <common>
#include <tile_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

uniform sampler2D alphaMap;
uniform float useAlphaMap;
uniform float visibility;
uniform float alphaTest;

varying vec4 vColor;
    
void main() {
    #include <clipping_planes_fragment>
    #include <logdepthbuf_fragment>

    vec4 diffuseColor = vColor;
    
    #ifdef USE_MAP
    #include <tile_fragment>
    #ifndef USE_COLOR_AS_ALPHA
    #endif
    #endif
    if( useAlphaMap == 1. ) diffuseColor.a *= texture2D( alphaMap, vUv).a;
    if( diffuseColor.a < alphaTest ) discard;
    gl_FragColor = diffuseColor;

    #include <fog_fragment>
    #include <tonemapping_fragment>
}`,nd=`
#include <common>
#include <tile_pars_vertex>
#include <color_pars_vertex>
#include <clipping_planes_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <fog_pars_vertex>

attribute vec3 previous;
attribute vec3 next;
attribute float side;
attribute float width;

uniform vec2 resolution;
uniform float lineWidth;
uniform float sizeAttenuation;
    
vec2 fix(vec4 i, float aspect) {
    vec2 res = i.xy / i.w;
    res.x *= aspect;
    return res;
}
    
void main() {

    #include <tile_vertex>
    
    float aspect = resolution.x / resolution.y;

    vColor = color;

    mat4 m = projectionMatrix * modelViewMatrix;
    vec4 finalPosition = m * vec4( position, 1.0 );
    vec4 prevPos = m * vec4( previous, 1.0 );
    vec4 nextPos = m * vec4( next, 1.0 );

    vec2 currentP = fix( finalPosition, aspect );
    vec2 prevP = fix( prevPos, aspect );
    vec2 nextP = fix( nextPos, aspect );

    float w = lineWidth * width;

    vec2 dir;
    if( nextP == currentP ) dir = normalize( currentP - prevP );
    else if( prevP == currentP ) dir = normalize( nextP - currentP );
    else {
        vec2 dir1 = normalize( currentP - prevP );
        vec2 dir2 = normalize( nextP - currentP );
        dir = normalize( dir1 + dir2 );

        vec2 perp = vec2( -dir1.y, dir1.x );
        vec2 miter = vec2( -dir.y, dir.x );
        //w = clamp( w / dot( miter, perp ), 0., 4., * lineWidth * width );

    }

    //vec2 normal = ( cross( vec3( dir, 0. ) vec3( 0., 0., 1. ) ) ).xy;
    vec4 normal = vec4( -dir.y, dir.x, 0., 1. );
    normal.xy *= .5 * w;
    normal *= projectionMatrix;
    if( sizeAttenuation == 0. ) {
        normal.xy *= finalPosition.w;
        normal.xy /= ( vec4( resolution, 0., 1. ) * projectionMatrix ).xy;
    }

    finalPosition.xy += normal.xy * side;

    gl_Position = finalPosition;

    vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,rd=class extends nu{constructor(e){super(e),this.setupBuffers(),this.rebuildMaterial()}rebuildMaterial(){this.layers.mask=this.settings.layers.mask;let e={lineWidth:{value:1},map:{value:null},useMap:{value:0},alphaMap:{value:null},useAlphaMap:{value:0},resolution:{value:new le(1,1)},sizeAttenuation:{value:1},visibility:{value:1},alphaTest:{value:0}},n={};if(n.USE_UV=``,n.USE_COLOR_ALPHA=``,this.settings.material.map&&(n.USE_MAP=``,n.MAP_UV=lu(this.settings.material.map.channel),e.map=new t(this.settings.material.map),e.mapTransform=new t(new ue().copy(this.settings.material.map.matrix))),this.settings.material.defines&&this.settings.material.defines.USE_COLOR_AS_ALPHA!==void 0&&(n.USE_COLOR_AS_ALPHA=``),this.settings.renderMode===X.Trail)this.material=new _({uniforms:e,defines:n,vertexShader:nd,fragmentShader:td,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,side:this.settings.material.side,blending:this.settings.material.blending||2,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha});else throw Error(`render mode unavailable`)}},id=class e extends v{constructor(){super(),this.batches=[],this.systemToBatchIndex=new Map,this.type=`BatchedRenderer`,this.depthTexture=null}static equals(e,t){return e.material.side===t.material.side&&e.material.blending===t.material.blending&&e.material.blendSrc===t.material.blendSrc&&e.material.blendDst===t.material.blendDst&&e.material.blendEquation===t.material.blendEquation&&e.material.premultipliedAlpha===t.material.premultipliedAlpha&&e.material.transparent===t.material.transparent&&e.material.depthTest===t.material.depthTest&&e.material.type===t.material.type&&e.material.alphaTest===t.material.alphaTest&&e.material.map===t.material.map&&e.renderMode===t.renderMode&&e.blendTiles===t.blendTiles&&e.softParticles===t.softParticles&&e.softFarFade===t.softFarFade&&e.softNearFade===t.softNearFade&&e.uTileCount===t.uTileCount&&e.vTileCount===t.vTileCount&&e.instancingGeometry===t.instancingGeometry&&e.renderOrder===t.renderOrder&&e.layers.mask===t.layers.mask}addSystem(t){t._renderer=this;let n=t.getRendererSettings();for(let r=0;r<this.batches.length;r++)if(e.equals(this.batches[r].settings,n)){this.batches[r].addSystem(t),this.systemToBatchIndex.set(t,r);return}let r=this.createBatch(n);this.depthTexture&&r.applyDepthTexture(this.depthTexture),r.addSystem(t),this.batches.push(r),this.systemToBatchIndex.set(t,this.batches.length-1),this.add(r)}deleteSystem(e){let t=this.systemToBatchIndex.get(e);t!=null&&(this.batches[t].removeSystem(e),this.systemToBatchIndex.delete(e))}setDepthTexture(e){this.depthTexture=e;for(let t of this.batches)t.applyDepthTexture(e)}updateSystem(e){this.deleteSystem(e),this.addSystem(e)}update(e){this.systemToBatchIndex.forEach((t,n)=>{n.update(e)});for(let e=0;e<this.batches.length;e++)this.batches[e].update()}},ad=class extends id{constructor(){super()}createBatch(e){switch(e.renderMode){case X.Trail:return new rd(e);case X.Mesh:case X.BillBoard:case X.VerticalBillBoard:case X.HorizontalBillBoard:case X.StretchedBillBoard:return new ed(e)}throw Error(`render mode unavailable`)}};(function(){let e=E;e&&(e.tile_pars_vertex=ac,e.tile_vertex=oc,e.tile_pars_fragment=ic,e.tile_fragment=rc,e.soft_pars_vertex=tc,e.soft_vertex=nc,e.soft_pars_fragment=ec,e.soft_fragment=ds)})(),function(e){if(!cs.find(t=>t.id===e.id)){e.initialize();for(let t of e.emitterShapes)ni[t.type]||(ni[t.type]=t);for(let t of e.behaviors)os[t.type]||(os[t.type]=t)}}(us),console.log(`%c Particle system powered by three.quarks. https://quarks.art/`,`font-size: 14px; font-weight: bold;`);var od=1024,sd={GLOW_ORB:0,STAR_4:1,STAR_8:2,FLAME_WISP:3,SPARK_STREAK:4,CRESCENT_ARC:5,PRISM_SHARD:6,SMOKE_DAB:7,SHOCK_RING:8,CLOCK_GEAR:9,LIGHTNING_BOLT:10,CONFETTI_DIAMOND:11,BEAM_CORE:12,FIREFLY_BOKEH:13,KALEIDOSCOPE_HEX:14,STARLIGHT_MOTE:15};function cd(e){let t=e*0x9e3779b1>>>0||1;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,t|1);return(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}function Z(e,t){let n=Math.max(0,Math.min(255,Math.round(e*255)));return`rgba(${n},${n},${n},${Math.max(0,Math.min(1,t)).toFixed(4)})`}function ld(e,t){if(typeof document>`u`)return null;try{let n=document.createElement(`canvas`);n.width=e,n.height=t;let r=n.getContext(`2d`);return r?{canvas:n,ctx:r}:null}catch{return null}}function ud(){let t=new Uint8Array(16);t.fill(255);let r=new n(t,2,2,e);return r.colorSpace=``,r.minFilter=S,r.magFilter=S,r.wrapS=s,r.wrapT=s,r.needsUpdate=!0,r}function dd(e){let t=new y(e);return t.colorSpace=``,t.minFilter=h,t.magFilter=S,t.generateMipmaps=!0,t.anisotropy=4,t.wrapS=s,t.wrapT=s,t.needsUpdate=!0,t}function Q(e,t,n,r,i){let a=e.createRadialGradient(t,n,0,t,n,r);for(let[e,t,n]of i)a.addColorStop(e,Z(t,n));e.fillStyle=a,e.beginPath(),e.arc(t,n,r,0,Math.PI*2),e.fill()}function $(e,t,n,r,i,a){e.save(),e.rotate(t);let o=e.createLinearGradient(0,0,n,0);o.addColorStop(0,Z(i,a)),o.addColorStop(.28,Z(i,a*.72)),o.addColorStop(.68,Z(i*.9,a*.24)),o.addColorStop(1,Z(i*.8,0)),e.fillStyle=o,e.beginPath(),e.moveTo(0,-r),e.quadraticCurveTo(n*.35,-r*.32,n,0),e.quadraticCurveTo(n*.35,r*.32,0,r),e.closePath(),e.fill(),e.restore()}var ef=[function(e){let t=cd(101);Q(e,0,0,120,[[0,1,1],[.14,1,.96],[.3,.98,.64],[.52,.9,.26],[.74,.82,.08],[.9,.72,.015],[1,.65,0]]),e.save(),e.globalCompositeOperation=`lighter`;for(let n=0;n<12;n++){let r=n/12*Math.PI*2+t()*.4,i=16+t()*28,a=26+t()*24;Q(e,Math.cos(r)*i,Math.sin(r)*i,a,[[0,.96,.08],[.55,.9,.03],[1,.85,0]])}Q(e,0,0,40,[[0,1,1],[.35,1,.88],[.72,1,.24],[1,1,0]]),e.restore()},function(e){Q(e,0,0,96,[[0,1,.95],[.2,.98,.56],[.48,.88,.18],[.82,.75,.03],[1,.7,0]]),e.save(),e.globalCompositeOperation=`lighter`;for(let t=0;t<4;t++){let n=t*Math.PI/2;$(e,n,118,17,.88,.45),$(e,n,118,7.5,1,.95),$(e,n,110,2.8,1,1)}for(let t=0;t<4;t++){let n=t*Math.PI/2+Math.PI/4;$(e,n,50,5.2,.95,.58),$(e,n,46,2,1,.85)}Q(e,0,0,26,[[0,1,1],[.4,1,.92],[.78,1,.28],[1,1,0]]),e.restore()},function(e){Q(e,0,0,102,[[0,1,.92],[.22,.96,.48],[.54,.86,.14],[.86,.75,.02],[1,.7,0]]),e.save(),e.globalCompositeOperation=`lighter`;for(let t=0;t<4;t++){let n=t*Math.PI/2;$(e,n,118,13,.9,.48),$(e,n,118,5.5,1,.98),$(e,n,112,2.2,1,1)}for(let t=0;t<4;t++){let n=t*Math.PI/2+Math.PI/4;$(e,n,86,9.5,.9,.44),$(e,n,84,4,1,.9)}e.strokeStyle=Z(1,.72),e.lineWidth=2.4,e.beginPath(),e.arc(0,0,32,0,Math.PI*2),e.stroke(),e.strokeStyle=Z(.95,.35),e.lineWidth=5.5,e.beginPath(),e.arc(0,0,32,0,Math.PI*2),e.stroke();for(let t=0;t<8;t++)$(e,t*Math.PI/4+Math.PI/8,44,2.2,.9,.38);Q(e,0,0,22,[[0,1,1],[.45,1,.92],[.85,1,.25],[1,1,0]]),e.restore()},function(e){let t=cd(303);Q(e,0,26,98,[[0,.98,.68],[.42,.88,.26],[.78,.76,.05],[1,.65,0]]);let n=(t,n,r,i)=>{e.beginPath(),e.moveTo(0,88*n+i),e.bezierCurveTo(56*t,86*n+i,62*t,26*n+i,28*t,-26*n+i),e.bezierCurveTo(8*t,-56*n+i,-8*t+r*16,-86*n+i,r*14,-114*n+i),e.bezierCurveTo(-26*t+r*6,-82*n+i,-54*t,-26*n+i,-56*t,34*n+i),e.bezierCurveTo(-58*t,76*n+i,-28*t,88*n+i,0,88*n+i),e.closePath()},r=e.createLinearGradient(0,-114,0,92);r.addColorStop(0,Z(.88,0)),r.addColorStop(.16,Z(.92,.36)),r.addColorStop(.55,Z(.98,.72)),r.addColorStop(.88,Z(.94,.34)),r.addColorStop(1,Z(.85,0)),e.fillStyle=r,n(1.12,1.02,1,2),e.fill();let i=e.createLinearGradient(0,-108,0,86);i.addColorStop(0,Z(.92,.12)),i.addColorStop(.28,Z(.96,.62)),i.addColorStop(.7,Z(1,.9)),i.addColorStop(.94,Z(.96,.42)),i.addColorStop(1,Z(.88,0)),e.fillStyle=i,n(.86,.96,.85,6),e.fill(),e.save(),e.globalCompositeOperation=`lighter`,e.lineCap=`round`;for(let n=0;n<18;n++){let r=n/17*2-1,i=r*(6+t()*28),a=62-Math.abs(r)*20+(t()-.5)*14,o=i*.92+(t()-.5)*10,s=a-46-t()*34,c=r*4+9*(1-Math.abs(r))+(t()-.5)*10,l=-38-t()*64,u=e.createLinearGradient(i,a,c,l);u.addColorStop(0,Z(.96,.04)),u.addColorStop(.35,Z(1,.22+t()*.16)),u.addColorStop(.78,Z(.95,.12)),u.addColorStop(1,Z(.9,0)),e.strokeStyle=u,e.lineWidth=3+t()*5.2,e.beginPath(),e.moveTo(i,a),e.quadraticCurveTo(o,s,c,l),e.stroke()}let a=e.createLinearGradient(0,-48,0,74);a.addColorStop(0,Z(1,.18)),a.addColorStop(.35,Z(1,.94)),a.addColorStop(.76,Z(1,1)),a.addColorStop(1,Z(1,0)),e.fillStyle=a,n(.42,.62,.45,18),e.fill(),Q(e,0,38,32,[[0,1,1],[.5,1,.62],[1,1,0]]),e.restore()},function(e){let t=cd(404);Q(e,-84,0,42,[[0,1,1],[.25,1,.82],[.55,.92,.26],[1,.8,0]]),e.save(),e.globalCompositeOperation=`lighter`;let n=e.createLinearGradient(-114,0,118,0);n.addColorStop(0,Z(1,0)),n.addColorStop(.12,Z(1,.72)),n.addColorStop(.32,Z(.95,.44)),n.addColorStop(.7,Z(.85,.14)),n.addColorStop(1,Z(.75,0)),e.fillStyle=n,e.beginPath(),e.moveTo(-114,0),e.quadraticCurveTo(-88,-28,-42,-20),e.quadraticCurveTo(38,-11,118,0),e.quadraticCurveTo(38,11,-42,20),e.quadraticCurveTo(-88,28,-114,0),e.closePath(),e.fill();let r=e.createLinearGradient(-108,0,112,0);r.addColorStop(0,Z(1,0)),r.addColorStop(.09,Z(1,1)),r.addColorStop(.24,Z(1,.98)),r.addColorStop(.58,Z(.96,.56)),r.addColorStop(.88,Z(.88,.12)),r.addColorStop(1,Z(.8,0)),e.fillStyle=r,e.beginPath(),e.moveTo(-108,0),e.quadraticCurveTo(-86,-11,-54,-7.5),e.quadraticCurveTo(26,-3.5,112,0),e.quadraticCurveTo(26,3.5,-54,7.5),e.quadraticCurveTo(-86,11,-108,0),e.closePath(),e.fill(),e.lineCap=`round`;for(let n=0;n<10;n++){let n=(t()-.5)*14,r=-76+t()*34,i=40+t()*72,a=n*(.4+t()*.8),o=e.createLinearGradient(r,n,i,a);o.addColorStop(0,Z(1,.36)),o.addColorStop(.6,Z(.9,.14)),o.addColorStop(1,Z(.8,0)),e.strokeStyle=o,e.lineWidth=1.6+t()*2.2,e.beginPath(),e.moveTo(r,n),e.quadraticCurveTo((r+i)*.5,(n+a)*.5+(t()-.5)*6,i,a),e.stroke()}e.restore()},function(e){let t=(t,n,r)=>{let i=r,a=Math.max(-.98,Math.min(.98,(t*t+i*i-n*n)/(2*t*i))),o=Math.acos(a),s=-t*a,c=t*Math.sin(o),l=Math.atan2(c,s+i);e.beginPath(),e.arc(0,0,t,-Math.PI+o,Math.PI-o,!1),e.arc(-i,0,n,l,-l,!0),e.closePath()};e.save(),e.translate(-8,0);let n=e.createRadialGradient(22,0,30,12,0,114);n.addColorStop(0,Z(.85,0)),n.addColorStop(.55,Z(.92,.24)),n.addColorStop(.78,Z(1,.36)),n.addColorStop(.94,Z(.88,.08)),n.addColorStop(1,Z(.8,0)),e.fillStyle=n,e.beginPath(),e.arc(0,0,114,-Math.PI*.72,Math.PI*.72),e.arc(-34,0,86,Math.PI*.58,-Math.PI*.58,!0),e.closePath(),e.fill();let r=e.createLinearGradient(-32,0,104,0);r.addColorStop(0,Z(.82,.16)),r.addColorStop(.45,Z(.94,.68)),r.addColorStop(.82,Z(1,.96)),r.addColorStop(1,Z(1,1)),e.fillStyle=r,t(102,92,34),e.fill(),e.globalCompositeOperation=`lighter`,e.lineCap=`round`;let i=e.createLinearGradient(0,-96,0,96);i.addColorStop(0,Z(1,0)),i.addColorStop(.18,Z(1,.85)),i.addColorStop(.5,Z(1,1)),i.addColorStop(.82,Z(1,.85)),i.addColorStop(1,Z(1,0)),e.strokeStyle=i,e.lineWidth=6.5,e.beginPath(),e.arc(0,0,99,-Math.PI*.6,Math.PI*.6),e.stroke(),e.strokeStyle=Z(.98,.42),e.lineWidth=3,e.beginPath(),e.arc(-8,0,92,-Math.PI*.46,Math.PI*.46),e.stroke(),e.restore()},function(e){Q(e,0,0,98,[[0,.95,.34],[.5,.88,.12],[1,.8,0]]);let t=[6,-112],n=[56,-34],r=[42,46],i=[-10,114],a=[-54,30],o=[-46,-44],s=[2,-26],c=[-4,34],l=(t,n,r)=>{e.fillStyle=Z(n,r),e.beginPath(),e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length;n++)e.lineTo(t[n][0],t[n][1]);e.closePath(),e.fill()};l([t,n,s],.96,.92),l([t,s,o],.72,.86),l([n,r,c,s],.86,.9),l([o,s,c,a],.56,.82),l([r,i,c],.78,.88),l([a,c,i],.46,.78),e.save(),e.globalCompositeOperation=`lighter`,e.lineJoin=`miter`,e.strokeStyle=Z(1,.94),e.lineWidth=3.2,e.beginPath(),e.moveTo(t[0],t[1]),e.lineTo(n[0],n[1]),e.lineTo(r[0],r[1]),e.lineTo(i[0],i[1]),e.lineTo(a[0],a[1]),e.lineTo(o[0],o[1]),e.closePath(),e.stroke(),e.strokeStyle=Z(1,.85),e.lineWidth=2.6;let u=[[t,s],[s,c],[c,i],[n,s],[o,s],[r,c],[a,c]];for(let[t,n]of u)e.beginPath(),e.moveTo(t[0],t[1]),e.lineTo(n[0],n[1]),e.stroke();for(let[r,i,a]of[[t[0],t[1]+6,18],[s[0],s[1],22],[n[0]-4,n[1],14]])Q(e,r,i,a,[[0,1,.95],[.45,1,.35],[1,1,0]]);e.restore()},function(e){let t=cd(707);for(let n=0;n<14;n++){let r=n/14*Math.PI*2+t()*.4,i=12+t()*38,a=42+t()*32,o=Math.cos(r)*i,s=Math.sin(r)*i,c=.78+t()*.2,l=.16+t()*.14;Q(e,o,s,a,[[0,c,l],[.48,c*.95,l*.65],[.82,c*.88,l*.16],[1,c*.8,0]])}e.save(),e.lineCap=`round`;for(let n=0;n<24;n++){let r=n/24,i=14+r*66,a=r*Math.PI*5.2+t()*.5,o=.55+t()*.65,s=1-r*.75;e.strokeStyle=Z(.86+t()*.14,(.14+t()*.14)*s),e.lineWidth=7+(1-r)*10+t()*4,e.beginPath(),e.arc((t()-.5)*10,(t()-.5)*10,i,a,a+o),e.stroke()}e.globalCompositeOperation=`destination-in`,Q(e,0,0,118,[[0,1,1],[.52,1,.92],[.78,1,.42],[.94,1,.06],[1,1,0]]),e.restore()},function(e){let t=cd(808),n=e.createRadialGradient(0,0,56,0,0,118);n.addColorStop(0,Z(.8,0)),n.addColorStop(.32,Z(.9,.16)),n.addColorStop(.6,Z(1,.88)),n.addColorStop(.7,Z(1,1)),n.addColorStop(.82,Z(.95,.34)),n.addColorStop(.95,Z(.85,.04)),n.addColorStop(1,Z(.8,0)),e.fillStyle=n,e.beginPath(),e.arc(0,0,118,0,Math.PI*2),e.fill(),e.save(),e.globalCompositeOperation=`lighter`;let r=e.createRadialGradient(0,0,34,0,0,74);r.addColorStop(0,Z(.85,0)),r.addColorStop(.45,Z(.95,.14)),r.addColorStop(.68,Z(1,.56)),r.addColorStop(.82,Z(.95,.18)),r.addColorStop(1,Z(.85,0)),e.fillStyle=r,e.beginPath(),e.arc(0,0,74,0,Math.PI*2),e.fill(),e.lineCap=`round`;for(let n=0;n<28;n++){let r=n/28*Math.PI*2+(t()-.5)*.14,i=.14+t()*.24,a=90+(t()-.5)*14;e.strokeStyle=Z(1,.28+t()*.34),e.lineWidth=2+t()*3.8,e.beginPath(),e.arc(0,0,a,r,r+i),e.stroke()}e.restore()},function(e){Q(e,0,0,118,[[0,.9,.18],[.72,.85,.14],[1,.8,0]]);let t=e.createRadialGradient(-18,-22,8,0,0,112);t.addColorStop(0,Z(1,.98)),t.addColorStop(.55,Z(.9,.96)),t.addColorStop(.88,Z(.76,.94)),t.addColorStop(1,Z(.95,.95)),e.save(),e.beginPath();for(let t=0;t<8;t++){let n=t/8*Math.PI*2,r=Math.PI*2/8,i=n-r*.24,a=n-r*.15,o=n+r*.15,s=n+r*.24,c=Math.cos(i)*85,l=Math.sin(i)*85;t===0?e.moveTo(c,l):e.lineTo(c,l),e.lineTo(Math.cos(a)*112,Math.sin(a)*112),e.lineTo(Math.cos(o)*112,Math.sin(o)*112),e.lineTo(Math.cos(s)*85,Math.sin(s)*85)}e.closePath();for(let t=0;t<4;t++){let n=t*Math.PI/2+.22,r=(t+1)*Math.PI/2-.22;e.moveTo(Math.cos(n)*64,Math.sin(n)*64),e.arc(0,0,64,n,r,!1),e.lineTo(Math.cos(r)*30,Math.sin(r)*30),e.arc(0,0,30,r,n,!0),e.closePath()}e.moveTo(10,0),e.arc(0,0,10,0,Math.PI*2,!0),e.fillStyle=t,e.fill(`evenodd`),e.strokeStyle=Z(1,.86),e.lineWidth=2.6,e.beginPath(),e.arc(0,0,74,0,Math.PI*2),e.stroke(),e.strokeStyle=Z(1,.9),e.lineWidth=2.4,e.beginPath(),e.arc(0,0,30,0,Math.PI*2),e.stroke(),e.globalCompositeOperation=`lighter`;for(let t=0;t<4;t++)$(e,t*Math.PI/2,26,4.5,1,.72);e.restore()},function(e){let t=[[-116,4],[-98,-2],[-84,8],[-70,-14],[-58,-8],[-42,-26],[-29,-6],[-18,12],[-4,4],[9,22],[22,-4],[35,-18],[48,-11],[64,14],[79,5],[94,-9],[106,-3],[116,1]],n=[[[-42,-26],[-30,-48],[-16,-54],[-2,-74],[12,-84]],[[-30,-48],[-44,-66],[-38,-82]],[[9,22],[20,44],[38,52],[50,74],[64,84]],[[20,44],[6,62],[-6,78]],[[35,-18],[52,-40],[66,-42],[82,-62]],[[-70,-14],[-58,-36],[-64,-52]],[[-18,12],[-34,34],[-26,52],[-40,68]],[[64,14],[80,36],[96,42]]],r=t=>{e.beginPath(),e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length;n++)e.lineTo(t[n][0],t[n][1])};e.save(),e.lineCap=`round`,e.lineJoin=`miter`;let i=e.createLinearGradient(-118,0,118,0);i.addColorStop(0,Z(.85,0)),i.addColorStop(.08,Z(.95,.28)),i.addColorStop(.5,Z(1,.42)),i.addColorStop(.92,Z(.95,.28)),i.addColorStop(1,Z(.85,0)),e.strokeStyle=i,e.lineWidth=26,r(t),e.stroke(),e.globalCompositeOperation=`lighter`,e.strokeStyle=i,e.lineWidth=10,r(t),e.stroke();for(let t of n){let n=t[t.length-1],i=e.createLinearGradient(t[0][0],t[0][1],n[0],n[1]);i.addColorStop(0,Z(1,.78)),i.addColorStop(.55,Z(.92,.34)),i.addColorStop(1,Z(.85,0)),e.strokeStyle=i,e.lineWidth=6.5,r(t),e.stroke(),e.strokeStyle=i,e.lineWidth=2,r(t),e.stroke()}let a=e.createLinearGradient(-116,0,116,0);a.addColorStop(0,Z(1,0)),a.addColorStop(.06,Z(1,1)),a.addColorStop(.94,Z(1,1)),a.addColorStop(1,Z(1,0)),e.strokeStyle=a,e.lineWidth=3.2,r(t),e.stroke();for(let[t,n]of[[-42,-26],[-18,12],[9,22],[35,-18],[64,14]])Q(e,t,n,15,[[0,1,.82],[.45,.96,.28],[1,.9,0]]);e.restore()},function(e){let t=cd(1111),n=(t,n)=>{e.beginPath(),e.moveTo(0,-104*n),e.quadraticCurveTo(46*t,-42*n,76*t,0),e.quadraticCurveTo(44*t,46*n,0,104*n),e.quadraticCurveTo(-44*t,46*n,-76*t,0),e.quadraticCurveTo(-46*t,-42*n,0,-104*n),e.closePath()},r=e.createLinearGradient(-72,-88,72,88);r.addColorStop(0,Z(.92,.98)),r.addColorStop(.32,Z(.76,.98)),r.addColorStop(.5,Z(1,1)),r.addColorStop(.68,Z(.78,.98)),r.addColorStop(1,Z(.64,.96)),e.fillStyle=r,n(1,1),e.fill(),e.save(),n(.96,.96),e.clip(),e.lineCap=`round`;for(let n=0;n<16;n++){let r=-90+n*12+(t()-.5)*6;e.strokeStyle=Z(.85+t()*.15,.14),e.lineWidth=3+t()*4,e.beginPath(),e.moveTo(-80,r-24),e.lineTo(80,r+24),e.stroke()}e.restore(),e.strokeStyle=Z(1,.96),e.lineWidth=5,n(.9,.9),e.stroke(),e.strokeStyle=Z(1,.72),e.lineWidth=2.6,e.beginPath(),e.moveTo(0,-90),e.lineTo(0,90),e.stroke()},function(e){let t=cd(1212);e.save(),e.scale(1,.62),Q(e,0,0,116,[[0,1,.95],[.24,.98,.65],[.52,.92,.26],[.82,.84,.06],[1,.75,0]]),e.restore(),e.save(),e.globalCompositeOperation=`lighter`;let n=(t,n,r)=>{let i=e.createLinearGradient(-t,0,t,0);i.addColorStop(0,Z(1,0)),i.addColorStop(.16,Z(1,r*.88)),i.addColorStop(.5,Z(1,r)),i.addColorStop(.84,Z(1,r*.88)),i.addColorStop(1,Z(1,0)),e.fillStyle=i,e.beginPath(),e.moveTo(-t,0),e.quadraticCurveTo(0,-n,t,0),e.quadraticCurveTo(0,n,-t,0),e.closePath(),e.fill()};n(118,28,.78),n(116,13,.98),n(112,5.5,1),e.lineCap=`round`;for(let n=0;n<10;n++){let n=(t()-.5)*18,r=-98+t()*34,i=36+t()*62,a=e.createLinearGradient(r,n,i,n);a.addColorStop(0,Z(1,0)),a.addColorStop(.3,Z(1,.26)),a.addColorStop(.7,Z(1,.26)),a.addColorStop(1,Z(1,0)),e.strokeStyle=a,e.lineWidth=1.6+t()*2,e.beginPath(),e.moveTo(r,n),e.quadraticCurveTo((r+i)*.5,n+(t()-.5)*3,i,n),e.stroke()}e.restore()},function(e){Q(e,0,0,118,[[0,1,.92],[.24,.98,.72],[.44,.92,.42],[.58,.98,.62],[.66,1,.74],[.74,.9,.28],[.88,.8,.06],[1,.7,0]]),e.save(),e.globalCompositeOperation=`lighter`,e.strokeStyle=Z(1,.55),e.lineWidth=3.2,e.beginPath(),e.arc(0,0,74,0,Math.PI*2),e.stroke(),e.translate(-14,-14);for(let t=0;t<4;t++)$(e,t*Math.PI/2,34,4.2,1,.9);Q(e,0,0,14,[[0,1,1],[.5,1,.65],[1,1,0]]),e.restore()},function(e){Q(e,0,0,116,[[0,.95,.48],[.36,.9,.26],[.68,.95,.22],[.9,.85,.06],[1,.8,0]]);let t=(e,t)=>Array.from({length:8},(n,r)=>{let i=r/8*Math.PI*2+t;return[Math.cos(i)*e,Math.sin(i)*e]}),n=t(104,Math.PI/8),r=t(64,0);for(let t=0;t<8;t++){let i=(t+1)%8;e.fillStyle=Z(t%2==0?.92:.68,t%2==0?.48:.3),e.beginPath(),e.moveTo(n[t][0],n[t][1]),e.lineTo(n[i][0],n[i][1]),e.lineTo(r[i][0],r[i][1]),e.lineTo(r[t][0],r[t][1]),e.closePath(),e.fill()}e.save(),e.globalCompositeOperation=`lighter`,e.lineJoin=`miter`;let i=t=>{e.beginPath(),e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length;n++)e.lineTo(t[n][0],t[n][1]);e.closePath()};e.strokeStyle=Z(1,.94),e.lineWidth=4.2,i(n),e.stroke(),e.strokeStyle=Z(1,.82),e.lineWidth=3,i(r),e.stroke(),e.strokeStyle=Z(.98,.62),e.lineWidth=2;for(let t=0;t<8;t++){let i=(t+1)%8;e.beginPath(),e.moveTo(n[t][0],n[t][1]),e.lineTo(r[t][0],r[t][1]),e.lineTo(n[i][0],n[i][1]),e.stroke(),e.beginPath(),e.moveTo(r[t][0],r[t][1]),e.lineTo(r[t][0]*.36,r[t][1]*.36),e.stroke(),Q(e,n[t][0],n[t][1],12,[[0,1,.9],[.5,1,.32],[1,1,0]])}Q(e,0,0,32,[[0,1,.95],[.45,.96,.42],[1,.9,0]]),e.restore()},function(e){let t=cd(1515),n=e=>{let t=-.55+e*Math.PI*1.48,n=46+e*44;return[-6+Math.cos(t)*n,4+Math.sin(t)*n,t]};e.save(),e.lineCap=`round`;for(let t=0;t<36;t++){let r=t/36,i=(t+1)/36,[a,o]=n(r),[s,c]=n(i),l=(1-r)**1.45;e.strokeStyle=Z(.95,.36*l),e.lineWidth=22*l+1.2,e.beginPath(),e.moveTo(a,o),e.lineTo(s,c),e.stroke()}e.globalCompositeOperation=`lighter`;for(let r=0;r<24;r++){let i=r/23,[a,o,s]=n(i),c=-Math.sin(s),l=Math.cos(s),u=Math.cos(s),d=Math.sin(s),f=(t()-.5)*9*(1-i*.4),p=a+u*f,m=o+d*f,h=(1-i)**1.2,g=h*(14+t()*9);e.strokeStyle=Z(.98,h*(.48+t()*.34)),e.lineWidth=h*(5.2+t()*3.2)+.8,e.beginPath(),e.moveTo(p-c*g*.5,m-l*g*.5),e.lineTo(p+c*g*.5,m+l*g*.5),e.stroke(),r%3==1&&i>.15&&Q(e,p+u*(t()-.5)*14,m+d*(t()-.5)*14,6+h*6,[[0,1,.72*h],[.5,.92,.22*h],[1,.85,0]])}let[r,i]=n(0);Q(e,r,i,46,[[0,1,1],[.24,1,.9],[.56,.94,.34],[1,.85,0]]),e.translate(r,i);for(let t=0;t<4;t++)$(e,t*Math.PI/2+.22,44,4.8,1,.95);e.restore()}];function tf(){let e=ld(od,od);if(!e)return ud();let{canvas:t,ctx:n}=e;n.clearRect(0,0,od,od);for(let e=0;e<ef.length;e++){let t=e%4,r=Math.floor(e/4),i=t*256,a=r*256;n.save(),n.beginPath(),n.rect(i,a,256,256),n.clip(),n.translate(i+128,a+128),ef[e](n),n.restore()}return dd(t)}function nf(){let e=ld(256,64);if(!e)return ud();let{canvas:t,ctx:n}=e,r=cd(4096);n.clearRect(0,0,256,64);let i=n.createLinearGradient(0,0,0,64);i.addColorStop(0,Z(.75,0)),i.addColorStop(.14,Z(.86,.14)),i.addColorStop(.32,Z(.95,.56)),i.addColorStop(.45,Z(1,.96)),i.addColorStop(.5,Z(1,1)),i.addColorStop(.55,Z(1,.96)),i.addColorStop(.68,Z(.95,.56)),i.addColorStop(.86,Z(.86,.14)),i.addColorStop(1,Z(.75,0)),n.fillStyle=i,n.fillRect(0,0,256,64),n.save(),n.globalCompositeOperation=`lighter`,n.lineCap=`round`;for(let e=0;e<24;e++){let e=32+(r()-.5)*26.88,t=r()*140.8,i=36+r()*110,a=Math.min(252,t+i),o=Math.abs(e-32)/16,s=(.14+r()*.16)*Math.max(.2,1-o*.7),c=n.createLinearGradient(t,e,a,e);c.addColorStop(0,Z(.95,0)),c.addColorStop(.3,Z(1,s)),c.addColorStop(.75,Z(1,s*.9)),c.addColorStop(1,Z(.95,0)),n.strokeStyle=c,n.lineWidth=1.4+r()*2.6,n.beginPath(),n.moveTo(t,e),n.quadraticCurveTo((t+a)*.5,e+(r()-.5)*2.4,a,e),n.stroke()}let a=n.createLinearGradient(208,0,254,0);a.addColorStop(0,Z(1,0)),a.addColorStop(.6,Z(1,.42)),a.addColorStop(1,Z(1,0)),n.fillStyle=a,n.fillRect(208,24.32,46,15.36),n.globalCompositeOperation=`destination-in`;let o=n.createLinearGradient(0,0,256,0);return o.addColorStop(0,Z(1,0)),o.addColorStop(.14,Z(1,.78)),o.addColorStop(.3,Z(1,1)),o.addColorStop(.92,Z(1,1)),o.addColorStop(.98,Z(1,.55)),o.addColorStop(1,Z(1,0)),n.fillStyle=o,n.fillRect(0,0,256,64),n.restore(),dd(t)}function rf(){let e=[],t=[],n=[],r=[],a=(r,i,a,o,s,c,l,u)=>{let d=Math.hypot(o,s,c),f=d>1e-6?1/d:0,p=e.length/3;return e.push(r,i,a),t.push(d>1e-6?o*f:0,d>1e-6?s*f:1,d>1e-6?c*f:0),n.push(l,u),p};return{pos:e,norm:t,uv:n,idx:r,addVert:a,addTri:(e,t,n)=>{r.push(e,t,n)},addFlatTri:(e,t,n,i,o,s,c,l,u,d,f,p,m,h,g)=>{let _=i-e,v=o-t,y=s-n,b=c-e,x=l-t,S=u-n,C=v*S-y*x,w=y*b-_*S,T=_*x-v*b,E=a(e,t,n,C,w,T,d,f),D=a(i,o,s,C,w,T,p,m),O=a(c,l,u,C,w,T,h,g);r.push(E,D,O)},addFlatQuad:(e,t,n,i,o,s,c,l,u,d,f,p)=>{let m=i-e,h=o-t,g=s-n,_=c-e,v=l-t,y=u-n,b=h*y-g*v,x=g*_-m*y,S=m*v-h*_,C=a(e,t,n,b,x,S,0,0),w=a(i,o,s,b,x,S,1,0),T=a(c,l,u,b,x,S,1,1),E=a(d,f,p,b,x,S,0,1);r.push(C,w,T,C,T,E)},build:()=>{let a=new i;return a.setAttribute(`position`,new d(e,3)),a.setAttribute(`normal`,new d(t,3)),a.setAttribute(`uv`,new d(n,2)),a.setIndex(r),a.computeBoundingBox(),a.computeBoundingSphere(),a}}}function af(){let e=rf(),t=Math.PI*.66,n=.48,r=-.1,i=[];for(let a=0;a<=18;a++){let o=a/18,s=-t+t*2*o,c=Math.cos(s),l=Math.sin(s),u=Math.sin(o*Math.PI)**.78,d=.22*u,f=.052*u,p=n,m=n-d*.42,h=n-d,g=r+c*p,_=l*p,v=r+c*m,y=l*m,b=r+c*h,x=l*h,S=e.addVert(g,_,0,c,l,0,o,1),C=e.addVert(v,y,f,c*.25,l*.25,1,o,.5),w=e.addVert(b,x,0,-c,-l,0,o,0),T=e.addVert(v,y,-f,c*.25,l*.25,-1,o,.5);i.push([S,C,w,T])}for(let t=0;t<18;t++){let n=i[t],r=i[t+1];for(let t=0;t<4;t++){let i=(t+1)%4;e.addTri(n[t],r[t],r[i]),e.addTri(n[t],r[i],n[i])}}return e.build()}function of(e,t,n,r){let i=r.length,a=[];for(let o=0;o<=n;o++){let s=o/n,c=s*Math.PI*2,l=Math.cos(c),u=Math.sin(c),d=[];for(let n=0;n<i;n++){let[a,o,c,f]=r[n],p=t+a;d.push(e.addVert(l*p,u*p,o,l*c,u*c,f,s,n/i))}a.push(d)}for(let t=0;t<n;t++){let n=a[t],r=a[t+1];for(let t=0;t<i;t++){let a=(t+1)%i;e.addTri(n[t],r[t],r[a]),e.addTri(n[t],r[a],n[a])}}}function sf(){let e=rf(),t=.042,n=.036;of(e,.44,32,[[t,0,1,0],[t*.55,n,.5,.86],[-.042*.55,n,-.5,.86],[-.042,0,-1,0],[-.042*.55,-.036,-.5,-.86],[t*.55,-.036,.5,-.86]]);let r=.47024,i=.53,a=.034;for(let t=0;t<4;t++){let n=t*Math.PI/2,o=Math.cos(n),s=Math.sin(n),c=-s,l=o,u=o*i,d=s*i,f=o*r,p=s*r,m=[f+c*a,p+l*a,0],h=[f-c*a,p-l*a,0],g=[f,p,.028],_=[f,p,-.028];e.addFlatTri(m[0],m[1],m[2],g[0],g[1],g[2],u,d,0,0,0,.5,0,.5,1),e.addFlatTri(g[0],g[1],g[2],h[0],h[1],h[2],u,d,0,.5,0,1,0,.5,1),e.addFlatTri(h[0],h[1],h[2],_[0],_[1],_[2],u,d,0,1,0,.5,0,.5,1),e.addFlatTri(_[0],_[1],_[2],m[0],m[1],m[2],u,d,0,.5,0,0,0,.5,1)}return e.build()}function cf(e,t,n,r,i,a,o){let s=Math.cos(t),c=Math.sin(t),l=-c,u=s,d=[s*n-l*i,c*n-u*i,o],f=[s*n+l*i,c*n+u*i,o],p=[s*r+l*a,c*r+u*a,o],m=[s*r-l*a,c*r-u*a,o],h=[d[0],d[1],-o],g=[f[0],f[1],-o],_=[p[0],p[1],-o],v=[m[0],m[1],-o];e.addFlatQuad(...d,...m,...p,...f),e.addFlatQuad(...g,..._,...v,...h),e.addFlatQuad(...h,...v,...m,...d),e.addFlatQuad(...f,...p,..._,...g),e.addFlatQuad(...m,...v,..._,...p)}function lf(){let e=rf(),t=.044;of(e,.34,24,[[.05,t,.7,.7],[-.05,t,-.7,.7],[-.05,-.044,-.7,-.7],[.05,-.044,.7,-.7]]);for(let n=0;n<8;n++)cf(e,n/8*Math.PI*2,.375,.5,.068,.042,t*.96);for(let n=0;n<4;n++)cf(e,n*Math.PI/2,.11,.31,.036,.028,t*.74);let n=t*1.38;return of(e,.1,16,[[.045,n,.7,.7],[-.045,n,-.7,.7],[-.045,-.06071999999999999,-.7,-.7],[.045,-.06071999999999999,.7,-.7]]),e.build()}function uf(){let e=rf(),t=[.02,.51,0],n=[-.03,-.49,0],r=[[.27,.06,.02],[.14,.12,.13],[-.16,.09,.12],[-.26,-.04,.01],[-.13,-.1,-.12],[.15,-.08,-.13]],i=r.length;for(let a=0;a<i;a++){let o=r[a],s=r[(a+1)%i],c=a/i,l=(a+1)/i;e.addFlatTri(t[0],t[1],t[2],o[0],o[1],o[2],s[0],s[1],s[2],.5,1,c,.5,l,.5),e.addFlatTri(n[0],n[1],n[2],s[0],s[1],s[2],o[0],o[1],o[2],.5,0,l,.5,c,.5)}return e.build()}function df(){let e=rf();return of(e,.455,32,[[.052,0,1,0],[.012,.048,.25,.96],[-.048,.022,-.88,.46],[-.056,-.022,-.88,-.46],[.012,-.048,.25,-.96]]),e.build()}function ep(){let e=tf(),t=nf(),n=new T({map:e,transparent:!0,blending:2,depthWrite:!1,side:2}),r=new T({map:e,transparent:!0,blending:1,depthWrite:!1,side:2}),i=new T({map:t,transparent:!0,blending:2,depthWrite:!1,side:2}),a=new T({color:0xffffff,transparent:!0,blending:2,depthWrite:!1,side:2}),o=new T({color:0xffffff,transparent:!0,blending:1,depthWrite:!0,side:2}),s=af(),c=sf(),l=lf(),u=uf(),d=df(),f=!1;return{atlas:e,trailTex:t,matAdd:n,matAlpha:r,matTrailAdd:i,matMeshAdd:a,matMeshSolid:o,geoCrescentBlade:s,geoAstrolabeRing:c,geoClockGear:l,geoMirrorPrism:u,geoSonicRing:d,dispose(){f||(f=!0,n.dispose(),r.dispose(),i.dispose(),a.dispose(),o.dispose(),e.dispose(),t.dispose(),s.dispose(),c.dispose(),l.dispose(),u.dispose(),d.dispose())}}}var tp=.05,np=.1,rp=new f(0,0,1),ip=new f,ap=new l;function op(e){return!Number.isFinite(e)||e<.05?tp:e}function sp(e){return new G(op(e))}function cp(e,t){let n=op(e);return new nn(n,Math.max(n,op(t)))}function lp(e,t,n){return new I(e,t,n)}function up(e,t,n,r=1){return new H(e,t,n,r)}function dp(e,t=1){return new I(e[0]*t,e[1]*t,e[2]*t)}function em(e,t=1,n=1){return new H(e[0]*t,e[1]*t,e[2]*t,n)}function tm(e,t){return new lt(e.map(([e,t])=>[e instanceof I?e:new I(e[0],e[1],e[2]),t]),t.map(([e,t])=>[e,t]))}function nm(e,t,n=ap){ip.set(t[0]-e[0],t[1]-e[1],t[2]-e[2]);let r=ip.lengthSq();return r<1e-12?n.identity():(ip.multiplyScalar(1/Math.sqrt(r)),n.setFromUnitVectors(rp,ip))}function rm(e){let t={...e,autoDestroy:!1,softParticles:!1};if(t.renderMode===X.StretchedBillBoard){if(t.startSpeed===void 0)t.startSpeed=new G(tp);else if(t.startSpeed instanceof G&&t.startSpeed.value<.05)t.startSpeed=new G(tp);else if(t.startSpeed instanceof nn&&(t.startSpeed.a<.05||t.startSpeed.b<.05)){let e=op(t.startSpeed.a);t.startSpeed=new nn(e,Math.max(e,op(t.startSpeed.b)))}}return t}function im(e){e.stop(),e.emissionState.travelDistance=0,e.emissionState.previousWorldPos=void 0;for(let t=0;t<e.particles.length;t++)e.particles[t].reset()}function am(e,t,n,r){e.emitter.position.set(t[0],t[1],t[2]),n===void 0?e.emitter.quaternion.identity():e.emitter.quaternion.copy(n),r===void 0?e.emitter.scale.set(1,1,1):e.emitter.scale.setScalar(r),e.emitter.updateMatrixWorld(!0)}function om(e){return e.particleNum>0?!1:e.paused?!0:!e.looping&&e.emissionState.time>=e.duration}function sm(e){if(e){if(Array.isArray(e))for(let t of e)t.dispose();else e.dispose()}}function cm(e){let t=ep(),n=new ad;e.add(n);let r=[],i=[],a=[],o=!1,s=()=>{for(let e=0;e<n.batches.length;e++)n.batches[e].update()},c=t=>{let i=new rl(rm(t));return e.add(i.emitter),i.emitter.updateMatrixWorld(!0),n.addSystem(i),im(i),r.push(i),i};return{atlas:t,scene:e,batchRenderer:n,register:c,createPool:(e,n)=>{let r=Math.max(1,Math.floor(e)),a=[],l=new Int32Array(r),u=0,d=0;for(let e=0;e<r;e++)a.push(c(n(t)));let f=()=>{u=0,d=0,l.fill(0);for(let e=0;e<a.length;e++)im(a[e])};return i.push(f),{size:r,systems:a,spawn(e,t,n){if(o)return a[0];let i=-1;for(let e=0;e<r;e++){let t=(u+e)%r;if(om(a[t])){i=t;break}}if(i<0){i=0;let e=l[0];for(let t=1;t<r;t++)l[t]<e&&(e=l[t],i=t)}let s=a[i];return l[i]=++d,u=(i+1)%r,s.emissionState.travelDistance=0,s.emissionState.previousWorldPos=void 0,am(s,e,t,n),s.restart(),s.play(),s},orientAlong(e,t){return nm(e,t)},stopAll(){f(),o||s()}}},createMoverPool:(e,n)=>{let r=Math.max(1,Math.floor(e)),l=[],u=[],d=0;for(let e=0;e<r;e++){let e=n(t),r=c({...e,worldSpace:e.worldSpace??!0,looping:e.looping??!0,autoDestroy:!1});u.push(r),l.push({ps:r,state:`idle`,generation:0,stamp:0})}a.push(l);let f=()=>{d=0;for(let e=0;e<l.length;e++){let t=l[e];t.state=`idle`,t.generation++,t.stamp=0,im(t.ps)}};return i.push(f),{size:r,systems:u,acquire(e,t,n){if(o)return{system:l[0].ps,get active(){return!1},move(){},release(){}};let r=l.findIndex(e=>e.state===`idle`);if(r<0){let e=1/0,t=1/0;for(let n=0;n<l.length;n++){let i=l[n];i.state===`fading`&&(i.ps.particleNum<e||i.ps.particleNum===e&&i.stamp<t)&&(e=i.ps.particleNum,t=i.stamp,r=n)}}if(r<0){r=0;let e=l[0].stamp;for(let t=1;t<l.length;t++)l[t].stamp<e&&(e=l[t].stamp,r=t)}let i=l[r];i.state=`active`,i.generation++,i.stamp=++d;let a=i.generation,s=i.ps;return im(s),am(s,e,t,n),s.restart(),s.play(),{system:s,get active(){return!o&&i.state===`active`&&i.generation===a},move(e,t,n){o||i.state!==`active`||i.generation!==a||(s.emitter.position.set(e[0],e[1],e[2]),t!==void 0&&s.emitter.quaternion.copy(t),n!==void 0&&s.emitter.scale.setScalar(n),s.emitter.updateMatrixWorld(!0))},release(){if(!(o||i.state!==`active`||i.generation!==a)){if(i.state=`fading`,i.generation++,s.endEmit(),s.renderMode===X.Trail&&s.rendererEmitterSettings.followLocalOrigin)for(let e=0;e<s.particleNum;e++){let t=s.particles[e];t.age<=t.life&&(t.age=t.life+1e-4)}s.particleNum===0&&(i.state=`idle`,im(s))}}}},orientAlong(e,t){return nm(e,t)},stopAll(){f(),o||s()}}},update:e=>{if(o||!Number.isFinite(e)||e<=0)return;let t=Math.min(e,np);n.update(t);for(let e=0;e<a.length;e++){let t=a[e];for(let e=0;e<t.length;e++){let n=t[e];n.state===`fading`&&n.ps.particleNum===0&&(n.state=`idle`,im(n.ps))}}},clear:()=>{if(!o){for(let e=0;e<i.length;e++)i[e]();for(let e=0;e<r.length;e++)im(r[e]);s()}},dispose:()=>{if(o)return;o=!0;for(let e=0;e<r.length;e++){let t=r[e];t.stop(),t.dispose(),t.emitter.parent&&t.emitter.parent.remove(t.emitter)}r.length=0,i.length=0,a.length=0;let s=[...n.batches];for(let e=0;e<s.length;e++){let t=s[e];t.dispose(),sm(t.material),sm(t.settings.material),n.remove(t)}n.batches.length=0,n.systemToBatchIndex.clear(),e.remove(n),t.dispose()},get stats(){let e=0;for(let t=0;t<r.length;t++)e+=r[t].particleNum;return{systems:r.length,particles:e,batches:n.batches.length}}}}export{at as A,cn as C,di as D,ts as E,ci as F,li as I,ur as L,ra as M,oi as N,an as O,ai as P,ia as R,U as S,nn as T,ot as _,nm as a,G as b,sp as c,X as d,oa as f,ii as g,nr as h,tm as i,on as j,lr as k,cp as l,et as m,dp as n,lp as o,sn as p,em as r,up as s,cm as t,sd as u,tr as v,dr as w,cr as x,en as y,aa as z};