// 描画エンジン。1フレームは (レシピ, フレーム番号) だけで決まるので、
// どのコマから描いても、書き出しても、同じ絵になる。
// レイヤーは3種類: solid=立体のかたまり(煙・爆煙) / fluid=溶け合う流体(火・水) / sharp=鋭い図形(閃光・線)
const FXCore = (() => {
  const NOISE = `
  float hh(ivec2 i){uvec2 q=uvec2(i+ivec2(40000))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y^uint(int(uSeed)+7)*2798796415u)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n>>8)/16777216.;}
  float g1(ivec2 i,vec2 f,float per){if(per>0.){int m=int(per);i.y=((i.y%m)+m)%m;}float a=hh(i)*6.28318;return dot(vec2(cos(a),sin(a)),f);}
  float gn(vec2 p,float per){vec2 fl=floor(p),f=p-fl;ivec2 i=ivec2(fl);vec2 u=f*f*f*(f*(f*6.-15.)+10.);
    float a=g1(i,f,per),b=g1(i+ivec2(1,0),f-vec2(1,0),per),c=g1(i+ivec2(0,1),f-vec2(0,1),per),d=g1(i+ivec2(1,1),f-vec2(1,1),per);
    return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*.72+.5;}
  float fbm(vec2 p,float per){return gn(p,per)*.6+gn(p*2.+17.,per*2.)*.27+gn(p*4.+31.,per*4.)*.13;}`;
  const HEAD = `#version 300 es
  precision highp float;precision highp int;uniform float uSeed;`;
  const VS_INST = `#version 300 es
  layout(location=0) in vec2 c;layout(location=1) in vec4 a;layout(location=2) in vec4 b;layout(location=3) in float s;
  uniform float uAsp;out vec2 q,vn;flat out vec4 vb;flat out float vs,vr;
  void main(){vec2 k=c*1.35;q=k;float co=cos(b.x),si=sin(b.x);mat2 R=mat2(co,si,-si,co);vn=R*k;vb=b;vs=s;vr=min(a.z,a.w);
    vec2 p=a.xy+R*(k*a.zw);gl_Position=vec4(p/vec2(uAsp,1),0,1);}`;
  const FS_SOLID = HEAD + NOISE + `
  uniform float uRough;in vec2 q,vn;flat in vec4 vb;flat in float vs,vr;out vec4 o;
  void main(){float w=(gn(q*1.5+vs*37.,0.)-.5)*uRough*.7+(gn(q*3.4+vs*11.,0.)-.5)*uRough*.18;float d=length(q)+w;if(d>1.)discard;
    float h=sqrt(1.-d*d);vec3 n=normalize(vec3(vn,h+.05));gl_FragDepth=clamp(.5-(vb.y+h*vr*.22)*.3,0.,1.);o=vec4(n.xy*.5+.5,vb.z,vb.w);}`;
  const FS_FLUID = `#version 300 es
  precision highp float;in vec2 q,vn;flat in vec4 vb;flat in float vs,vr;out vec4 o;
  void main(){float d=dot(q,q)/1.8;if(d>1.)discard;float k=(1.-d)*(1.-d)*vb.z;o=vec4(k,k*vb.w,0,0);}`;
  const VS_FULL = `#version 300 es
  layout(location=0) in vec2 c;out vec2 uv;void main(){uv=c*.5+.5;gl_Position=vec4(c,0,1);}`;
  const FS_CSOLID = HEAD + NOISE + `
  in vec2 uv;out vec4 o;uniform sampler2D uG;uniform float uAsp,uT,uRough,uLine,uMode;uniform vec3 uPal[8];uniform vec2 uRes,uLc;
  vec2 W(vec2 p){float r=.012+uRough*.045;return p+r*vec2(gn(p*5.+uT*1.3,0.)-.5,gn(p*5.+40.-uT*1.1,0.)-.5)*1.6;}
  vec4 S(vec2 p){return texture(uG,W(p)/vec2(uAsp,1)*.5+.5);}
  float cov(vec2 p,vec4 g){if(g.a>.985)return 0.;if(g.a<.003)return 1.;float n=fbm(p*vec2(3.2,3.8)-vec2(0,uT*1.6),0.);return smoothstep(-.012,.012,n-mix(.1,.93,g.a))*(1.-step(.985,g.a));}
  void main(){vec2 p=(uv*2.-1.)*vec2(uAsp,1);vec4 g=S(p);float a=cov(p,g);if(a<.02){o=vec4(0);return;}
    vec2 n=g.xy*2.-1.;float nz=sqrt(max(0.,1.-dot(n,n)));
    float l=dot(vec3(n,nz),normalize(vec3(-.45,.72,.35)))+(fbm(p*6.,0.)-.5)*.4*uRough;
    vec2 to=uLc-p;float li=dot(n,normalize(to+1e-4));
    vec3 c;float m=1.;
    if(uMode<.5){ // 爆煙: 熱いうちは火の色、冷えると煙の色
      float v=g.b*1.1+l*.13-li*.05+(fbm(p*3.4+9.,0.)-.5)*.55;
      if(v>1.12)c=uPal[0];else if(v>.86)c=uPal[1];else if(v>.62)c=uPal[2];else if(v>.42)c=uPal[3];
      else c=l>.5?uPal[5]:l>.02?uPal[6]:uPal[7];
    }else c=l>.86?uPal[0]:l>.36?uPal[1]:l>-.12?uPal[2]:uPal[3];
    if(uLine>0.){float w=(.0025+uLine*.013)*(.45+1.1*gn(p*4.+3.,0.));float mn=1.;
      for(int i=0;i<6;i++){float t=float(i)*1.0472;vec2 q=p+w*vec2(cos(t),sin(t));mn=min(mn,cov(q,S(q)));}
      c=mix(uPal[4],c,mn);}
    o=vec4(c*a,a);}`;
  const FS_CFLUID = HEAD + NOISE + `
  in vec2 uv;out vec4 o;uniform sampler2D uG;uniform float uAsp,uT,uRough,uLine,uMode,uPer,uErode,uTh;uniform vec3 uPal[8];
  vec2 W(vec2 p){if(uMode<.5){float s=uT*uPer;float r=(.05+uRough*.22)*smoothstep(-.95,.3,p.y);
      return p+r*vec2(gn(vec2(p.x*2.6,p.y*2.-s),uPer)-.5+(gn(vec2(p.x*6.,p.y*4.-s*2.),uPer*2.)-.5)*.45,(gn(vec2(p.x*3.+50.,p.y*2.-s),uPer)-.5)*.8);}
    float r=.02+uRough*.09;return p+r*vec2(fbm(p*3.+uT*2.,0.)-.5,fbm(p*3.+60.-uT*2.,0.)-.5)*1.5;}
  float D(vec2 p){vec4 g=texture(uG,W(p)/vec2(uAsp,1)*.5+.5);float life=g.g/max(g.r,1e-3);
    float n=uMode<.5?(fbm(vec2(p.x*5.2,p.y*2.-uT*uPer),uPer)-.24)*1.75:fbm(p*vec2(4.,4.)-uT*1.5,0.);
    return g.r-(life*n*(.75+uErode*2.1))*min(1.,g.r*1.6)-uErode*.12*n;}
  void main(){vec2 p=(uv*2.-1.)*vec2(uAsp,1);if(texture(uG,W(p)/vec2(uAsp,1)*.5+.5).r<.02){o=vec4(0);return;}float d=D(p),T=uTh;float lw=uLine*.09;
    float a=smoothstep(-.012,.012,d-T+lw);if(a<.02){o=vec4(0);return;}vec3 c;
    if(uMode<1.5){float j=(gn(p*7.+uT*float(uMode>.5)*4.,0.)-.5)*.16;
      c=d>T+1.05+j?uPal[0]:d>T+.55+j?uPal[1]:d>T+.2+j?uPal[2]:uPal[3];}
    else{float e=.022;vec2 g=vec2(D(p+vec2(e,0))-D(p-vec2(e,0)),D(p+vec2(0,e))-D(p-vec2(0,e)))/(2.*e);
      float gl=length(g),dist=(d-T)/max(gl,.6);float l=dot(-g/max(gl,.001),normalize(vec2(-.55,.8)));
      float b=fbm(vec2(p.x*5.,p.y*2.6+uT*2.),0.);
      c=uPal[2];if(l<-.15+(b-.5)*1.4&&dist>.012)c=uPal[3];
      if(b>.58&&dist>.02)c=uPal[1];
      if(dist<.011+.016*b)c=uPal[l>-.35?0:1];
      if(l>.62&&dist>.028&&dist<.05+.02*b)c=uPal[0];}
    if(uLine>0.)c=mix(uPal[4],c,smoothstep(-.012,.012,d-T));
    o=vec4(c*a,a);}`;
  // 場面転換: 場所ごとの「何番目に覆われるか」s を、入りの進み uA と抜けの進み uB で切り取る
  const FS_WIPE = HEAD + NOISE + `
  in vec2 uv;out vec4 o;uniform vec2 uWay;uniform float uAsp,uT,uA,uB,uAmp,uF,uBand,uAng,uPh,uLook,uKey,uDens,uLine,uDuo;uniform vec3 uPal[8];
  vec3 fld(vec2 p,float k){ // s, 横方向の座標, 横方向の周期
    float F=uF;
    if(k<3.5){vec2 u=k<.5?vec2(1,0):k<1.5?vec2(0,1):k<2.5?vec2(0,-1):vec2(.78,.62);float c=cos(uAng),d=sin(uAng);u=vec2(u.x*c-u.y*d,u.x*d+u.y*c);
      return vec3(.5+.5*dot(p,u)/(abs(u.x)*uAsp+abs(u.y)),dot(p,vec2(-u.y,u.x))*F,0);}
    float r=length(p)/length(vec2(uAsp,1)),a=atan(p.y,p.x),N=floor(F*3.);
    if(k<5.5)return vec3(k<4.5?r:1.-r,(a/6.28318+.5)*N,N);
    if(k<6.5)return vec3(1.-abs(p.x)/uAsp,p.y*F,0);
    if(k<7.5)return vec3(.45*r+.55*abs(fract(a/6.28318*3.+r*1.1+uPh)*2.-1.),r*F*2.,0);
    if(k<8.5)return vec3(.5+.5*clamp(.6*sin(p.x*3.1+1.3*sin(p.y*2.3)+uPh*6.)+.6*sin(p.y*3.7+1.1*sin(p.x*1.9)+uPh*10.),-1.,1.),(p.x*.6+p.y)*F,0);
    float s=.5+.5*p.x/uAsp;return vec3(mod(floor((p.y*.5+.5)*4.999),2.)>.5?s:1.-s,p.y*F,0);}
  float zz(float v,float per,float k){float i=floor(v),f=v-i,j=i+1.;if(per>0.){i=mod(i,per);j=mod(j,per);}return mix(hh(ivec2(int(i),int(k))),hh(ivec2(int(j),int(k))),f);}
  float dis(vec3 q,vec2 p,float z){ // 縁の形。必ず -1〜1 に収める(隙間なく覆うため)
    float n;
    if(uLook<.5){n=fbm(vec2(q.x*2.4-uT*7.+z,q.y),q.z);n=(n-.5)*3.2-.35*(gn(vec2(q.x*7.-uT*16.,q.y*2.),q.z*2.)-.5);}
    else if(uLook<1.5)n=(gn(vec2(uT*3.+z,q.y*.5*(q.z>0.?2.:1.)),q.z)-.5)*2.6+(gn(vec2(q.x*4.-uT*4.,q.y*2.),q.z*2.)-.5)*.9;
    else if(uLook<2.5){float a=gn(vec2(z+uT*.8,q.y),q.z);n=(gn(p*1.7+z,0.)-.5)*1.6-smoothstep(.52,.72,a)*1.1+.35;}
    else if(uLook<3.5)n=(zz(q.y*(q.z>0.?1.:1.2),q.z,uKey+z)-.5)*1.5+(zz(q.y*3.,q.z*3.,uKey*3.+z+50.)-.5)*.8;
    else if(uLook<4.5){float j=floor(q.y),f=q.y-j;if(q.z>0.)j=mod(j,q.z);n=hh(ivec2(int(j),int(z)))*1.3-1.+pow(abs(f-.5)*2.,.8)*.9;}
    else n=(gn(p*3.2+uT*1.5+z,0.)-.5)*2.4;
    return clamp(n,-1.,1.);}
  bool e0(float k){return k>3.5&&k<8.5&&(k<5.5||k>6.5);}
  void main(){vec2 p=(uv*2.-1.)*vec2(uAsp,1);vec3 q=fld(p,uWay.x),r=fld(p,uWay.y);q.x=clamp(q.x,0.,1.);r.x=clamp(r.x,0.,1.);if(uLook<3.5)r.x=mix(r.x,clamp((fbm(p*1.5+uPh,0.)-.3)*2.5,0.,1.),.27); // 抜けは一方向に退くだけでなく、あちこちに穴が開く
    bool rad=e0(uWay.x)||e0(uWay.y);
    float d1=uA-q.x-uAmp*dis(q,p,3.),d2=r.x-uB+uAmp*dis(r,p,9.),d=min(d1,d2);vec3 e=d1<d2?q:r;
    float dr=0.; // 縁から離れて飛ぶ滴や火の粉
    if((uLook<2.5)&&d<.02){float G=5.5+uF*.5;vec2 c=floor(p*G);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=c+vec2(x,y);ivec2 ii=ivec2(i);float h=hh(ii+300),R=(.08+.34*h*h)/G;if(hh(ii+900)>.25+uDens*.6)continue;vec2 m=(i+.25+.5*vec2(hh(ii+500),hh(ii+700)))/G;
      float a=uA-clamp(fld(m,uWay.x).x,0.,1.)+uAmp+.12*h,b=clamp(fld(m,uWay.y).x,0.,1.)-uB+uAmp+.12*h;R*=smoothstep(0.,.08,min(a,b));vec2 v=p-m;if(uLook<.5)v.y*=.6;dr=max(dr,smoothstep(R,R*.8,length(v))*step(.0005,R));}}
    vec3 sm=uPal[6];float sa=0.; // 煙: 丸い塊を重ね、いちばん手前の塊に三日月形の影をつける
    if(uLook>4.5){float G=uF*.42,top=-1.;vec2 o2=vec2(0,(uT-.42)*.35),v=(p-o2),c=floor(v*G);float wob=(gn(v*G*1.7,0.)-.5)*.26;
      for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=c+vec2(x,y);ivec2 ii=ivec2(i);float h=hh(ii+300);vec2 m=(i+.15+.7*vec2(hh(ii+500),hh(ii+700)))/G;
        float a=uA+.34-clamp(fld(m+o2,uWay.x).x,0.,1.),b=clamp(fld(m+o2,uWay.y).x,0.,1.)-uB+.34+.14*(h-.5),R=(.56+.44*h)/G*smoothstep(0.,.24,a)*smoothstep(0.,.3,b);if(R<.004)continue;
        vec2 e2=(v-m)/R;float l=length(e2)*(1.+wob),aa=2.*fwidth(v.x)/R;if(l>1.+aa)continue;sa=max(sa,1.-smoothstep(1.-aa,1.,l));float pr=hh(ii+1100);if(pr<top||l>1.)continue;top=pr;
        sm=l>1.-uLine*.05/(R*G)?uPal[4]:length(e2-vec2(-.24,.32))*(1.+wob)<.88?uPal[5]:length(e2-vec2(-.09,.13))*(1.+wob)<.94?uPal[6]:uPal[7];}}
    float w=min(fwidth(d),.012)+1e-5,al=max(smoothstep(0.,w,d),max(dr,sa));if(al<.01){o=vec4(0);return;}
    float B=uBand*.06,L=uLine*.03,x=max(d,0.)-L,n=fbm(p*1.35+uT*.6,0.);vec3 k;
    if(uLook<.5){vec2 g=p*1.5+uPh;g+=1.3*vec2(gn(p*1.3+uT*3.,0.),gn(p*1.3-uT*3.+7.,0.));float f=rad?fbm(g,0.):fbm(vec2(e.x*2.2-uT*7.,e.y*.38),0.),j=(f-.5)*.12;k=x<B*.6+j?uPal[3]:x<B*1.9+j?uPal[2]:f>.56?uPal[0]:f>.4?uPal[1]:uPal[2];}
    else if(uLook<1.5){float c=abs(fbm(p*1.25+vec2(uT*1.5,-uT)+.5*n,0.)-.5);k=x<B*.45*(.5+n)?uPal[0]:x<B*1.1?uPal[1]:x<B*1.5?uPal[3]:c<.012+.02*(n-.3)?uPal[0]:c<.05?uPal[1]:n<.44?uPal[3]:uPal[2];}
    else if(uLook<2.5){k=n>.56?uPal[3]:uPal[4];if(x>B*.45&&x<B*.45+.012*(n-.35)*4.)k=uPal[1];}
    else if(uLook<3.5){float c=abs(zz(p.x*3.+uKey*5.,0.,uKey+7.)*.7-.35-p.y*.5+.35*sin(uKey*2.1)),g=abs(zz(p.y*3.+uKey*3.,0.,uKey+27.)*.8-.4-p.x*.4+.5*sin(uKey*1.3));k=x<B*.35?uPal[0]:x<B*.7?uPal[1]:x<B*1.2?uPal[2]:min(c,g)<.006?uPal[0]:min(c,g)<.016?uPal[1]:min(c,g)<.034?uPal[3]:uPal[4];}
    else if(uLook<4.5){float g=gn(vec2(e.x*1.5-uT*3.,e.y*5.),e.z*5.);k=x<B*.4?uPal[3]:x<B*1.?uPal[2]:x<B*1.8?uPal[1]:g>.7?uPal[1]:uPal[0];}
    else k=sm;
    if(uLine>0.&&d<L&&dr<.5&&uLook<4.5)k=uPal[4];if(dr>.5&&d<=w)k=uLook<.5?uPal[2]:uLook<1.5?uPal[1]:uPal[4];
    if(uDuo>.5)k=vec3(d>L*.6+.012||dr>.5||uLook>4.5?1.:0.); // 2色: 中は描画色で塗りつぶす
    o=vec4(k*al,al);}`;
  const VS_SHARP = `#version 300 es
  layout(location=0) in vec4 a;layout(location=1) in vec4 col;layout(location=2) in vec2 k;uniform float uAsp;out vec2 q;out vec4 vc;out vec2 vk;
  void main(){q=a.zw;vc=col;vk=k;gl_Position=vec4(a.xy/vec2(uAsp,1),0,1);}`;
  const FS_SHARP = HEAD + NOISE + `
  in vec2 q;in vec4 vc;in vec2 vk;out vec4 o;
  void main(){if(vk.x>.001){float n=fbm(vec2(q.x*2.6+vk.y*13.,q.y*4.5+vk.y*7.),0.);if(n<mix(.12,.9,vk.x))discard;}o=vec4(vc.rgb*vc.a,vc.a);}`;
  const FS_BLUR = `#version 300 es
  precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uG;uniform vec2 uD;uniform float uPre;
  void main(){vec4 s=vec4(0);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/18.);vec4 c=texture(uG,uv+uD*float(i));
    if(uPre>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(.45,.95,m);}s+=c*k;w+=k;}o=s/w;}`;
  const FS_POST = `#version 300 es
  precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uG,uB;uniform vec2 uPx,uShake;uniform float uGlow,uImpact,uDuo,uFill;uniform vec4 uBg;uniform vec3 uInk,uFg,uPaper;
  void main(){vec2 u=uv+uShake;vec4 c=(texture(uG,u+uPx*vec2(.5,.5))+texture(uG,u+uPx*vec2(-.5,.5))+texture(uG,u+uPx*vec2(.5,-.5))+texture(uG,u-uPx*vec2(.5,.5)))*.25;
    if(uDuo>.5){float k=smoothstep(.3,.7,c.r);if(uImpact>.5&&uImpact<1.5)k=1.-k;o=uFill>.5?vec4(mix(uPaper,uFg,k),1):vec4(uFg*k,k);return;} // 2色: 1=描画色, 0=背景(透明)
    if(uImpact>.5){float v=dot(c.rgb,vec3(.35,.5,.15));float s=smoothstep(.42,.5,v);if(uImpact>1.5)s=1.-s;o=vec4(mix(uInk,vec3(1),s),1);return;}
    vec3 b=texture(uB,u).rgb*uGlow;vec3 r=c.rgb+b*(1.-c.rgb*.75);float a=max(c.a,min(1.,max(b.r,max(b.g,b.b))));r=min(r,vec3(a));
    o=vec4(r+uBg.rgb*uBg.a*(1.-a),a+uBg.a*(1.-a));}`;

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  function create() {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
        gl.attachShader(p, h);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
      return { p, u };
    };
    const P = {
      solid: prog(VS_INST, FS_SOLID), fluid: prog(VS_INST, FS_FLUID), csolid: prog(VS_FULL, FS_CSOLID), cfluid: prog(VS_FULL, FS_CFLUID),
      sharp: prog(VS_SHARP, FS_SHARP), blur: prog(VS_FULL, FS_BLUR), wipe: prog(VS_FULL, FS_WIPE), post: prog(VS_FULL, FS_POST),
    };
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vFull = gl.createVertexArray(); gl.bindVertexArray(vFull); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const vInst = gl.createVertexArray(), bInst = gl.createBuffer(); gl.bindVertexArray(vInst);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bInst);
    [[1, 4, 0], [2, 4, 16], [3, 1, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(l, 1); });
    const vSh = gl.createVertexArray(), bSh = gl.createBuffer(); gl.bindVertexArray(vSh); gl.bindBuffer(gl.ARRAY_BUFFER, bSh);
    [[0, 4, 0], [1, 4, 16], [2, 2, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });

    const tex = (w, h, f16) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (f16 && half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const fbo = (w, h, f16, depth) => {
      const f = gl.createFramebuffer(), t = tex(w, h, f16); let d = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
      return { f, t, d, w, h };
    };
    const cache = new Map();
    const targets = (w, h) => {
      const k = w + 'x' + h; let s = cache.get(k);
      if (s) { cache.delete(k); cache.set(k, s); return s; }
      if (cache.size > 2) { const [ok, os] = cache.entries().next().value; cache.delete(ok); for (const o of Object.values(os)) { gl.deleteFramebuffer(o.f); gl.deleteTexture(o.t); if (o.d) gl.deleteRenderbuffer(o.d); } }
      const bw = Math.max(8, w >> 3), bh = Math.max(8, h >> 3);
      s = { g: fbo(w, h, false, true), d: fbo(w >> 1, h >> 1, true), scene: fbo(w, h), b1: fbo(bw, bh), b2: fbo(bw, bh) };
      cache.set(k, s); return s;
    };
    const bind = (t, c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : cv.width, t ? t.h : cv.height); if (c) { gl.clearColor(...c); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } };
    const use = (p, o) => {
      gl.useProgram(p.p);
      for (const k in o) { const l = p.u[k], v = o[k]; if (l == null) continue; if (k === 'uPal') gl.uniform3fv(l, v); else if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); }
    };
    const setTex = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i); };
    const full = () => { gl.bindVertexArray(vFull); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

    // 2倍で描いて縮小する。4Kなど大きい画面はGPUメモリ節約のため等倍。opt: {w,h,fill(2色の背景も塗る),bg:[r,g,b,a]|null}
    function render(recipe, frame, opt) {
      const { w, h } = opt; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const asp = w / h, SS = Math.max(w, h) > 2600 ? 1 : 2, T = targets(w * SS, h * SS), r = FXLib.build(recipe, frame, asp, opt.place);
      const duo = r.duo, pal = new Float32Array(r.pal.flat()), palS = duo ? pal.slice().fill(1, 12, 15) : pal, seed = recipe.seed % 65536;
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); bind(T.scene, [0, 0, 0, 0]);
      for (const L of r.layers) {
        if (L.kind === 'wipe') { bind(T.scene); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(P.wipe, { uSeed: seed, uAsp: asp, uT: r.t, uLine: recipe.p.line, uPal: pal, uDuo: duo ? 1 : 0, ...L.u }); full(); gl.disable(gl.BLEND); continue; }
        if (!L.data.length) continue; const data = new Float32Array(L.data);
        const base = { uSeed: seed, uAsp: asp, uT: L.t ?? r.t, uRough: recipe.p.rough, uLine: duo && L.kind === 'solid' ? Math.max(.4, recipe.p.line) : recipe.p.line, uPal: L.kind === 'solid' ? palS : pal, uMode: L.mode || 0 };
        if (L.kind === 'sharp') {
          bind(T.scene); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(P.sharp, base);
          gl.bindVertexArray(vSh); gl.bindBuffer(gl.ARRAY_BUFFER, bSh); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
          gl.drawArrays(gl.TRIANGLES, 0, data.length / 10); gl.disable(gl.BLEND); continue;
        }
        const solid = L.kind === 'solid', G = solid ? T.g : T.d;
        gl.depthMask(true); bind(G, solid ? [.5, .5, 0, 1] : [0, 0, 0, 0]);
        if (solid) gl.enable(gl.DEPTH_TEST); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
        use(solid ? P.solid : P.fluid, base);
        gl.bindVertexArray(vInst); gl.bindBuffer(gl.ARRAY_BUFFER, bInst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 9);
        gl.disable(gl.DEPTH_TEST); bind(T.scene); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const cp = solid ? P.csolid : P.cfluid;
        use(cp, { ...base, uLc: L.lc || [0, -.2], uPer: L.per || 4, uErode: L.erode || 0, uTh: L.th || .3 });
        setTex(cp, 'uG', 0, G.t); full(); gl.disable(gl.BLEND);
      }
      const glow = duo ? 0 : recipe.p.glow;
      if (glow > 0 && !r.impact) {
        bind(T.b1); use(P.blur, { uD: [1.1 / T.b1.w, 0], uPre: 1 }); setTex(P.blur, 'uG', 0, T.scene.t); full();
        bind(T.b2); use(P.blur, { uD: [0, 1.1 / T.b1.h], uPre: 0 }); setTex(P.blur, 'uG', 0, T.b1.t); full();
      } else bind(T.b2, [0, 0, 0, 0]);
      bind(null, [0, 0, 0, 0]);
      use(P.post, { uPx: [1 / T.scene.w, 1 / T.scene.h], uShake: r.shake, uGlow: glow * 1.3, uImpact: r.impact, uBg: opt.bg || [0, 0, 0, 0], uInk: r.ink, uDuo: duo ? 1 : 0, uFill: opt.fill ? 1 : 0, uFg: duo ? duo.fg : [1, 1, 1], uPaper: duo ? duo.bg : [0, 0, 0] });
      setTex(P.post, 'uG', 0, T.scene.t); setTex(P.post, 'uB', 1, T.b2.t); full();
      return cv;
    }
    return { render, gl, canvas: cv };
  }
  return { create, rgb };
})();
