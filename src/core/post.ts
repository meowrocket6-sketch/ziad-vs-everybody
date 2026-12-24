/** WebGL "printing press": takes the 2D scene canvas and runs it through paper grain, ink misregistration, shockwaves and a two-ink poster mode. */
const VS = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
varying vec2 uv;uniform sampler2D tex;uniform vec2 res;uniform float dpr,time,misreg,duo,flash,vig,zoom;uniform vec2 focus;uniform vec4 shock[3];uniform vec3 inkA,inkB;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float dots(vec2 px,float cell){vec2 q=mat2(.7071,-.7071,.7071,.7071)*px/cell;return length(fract(q)-.5);}
void main(){
  vec2 px=uv*res,u=uv;
  for(int i=0;i<3;i++){vec4 s=shock[i];if(s.w>0.){vec2 d=px-s.xy;float r=length(d),w=(r-s.z)/(70.*dpr);u+=normalize(d+.001)*exp(-w*w)*s.w*vec2(1.,1.)*(26.*dpr)/res*sign(-w+.0001)*-1.;}}
  vec2 m=vec2(misreg,misreg*.45)*dpr/res;
  vec3 c;
  if(zoom>.001){vec2 d=(focus-u)*zoom;vec3 a=vec3(0.);for(int i=0;i<7;i++){float k=float(i)/6.;a+=texture2D(tex,u+d*k*.22).rgb;}c=a/7.;}
  else c=vec3(texture2D(tex,u-m).r,texture2D(tex,u).g,texture2D(tex,u+m).b);
  // fibre + speckle, fixed to the sheet
  float g=n(px/dpr*.9)*.5+n(px/dpr*vec2(.12,.35))*.5;c*=.955+.075*g;
  if(h(floor(px/dpr/1.5))>.9985)c=mix(c,vec3(.98,.95,.87),.55);
  // halftoned vignette
  vec2 e=uv-.5;float v=smoothstep(.32,.86,length(e*vec2(1.,1.12)))*vig;float d=dots(px,7.*dpr);
  c=mix(c,vec3(.09,.07,.055),step(d,sqrt(v*.42)*.72)*.6*step(.015,v));
  if(duo>.001){float l=dot(c,vec3(.3,.55,.15));float dd=dots(px,6.*dpr);float t=smoothstep(dd-.08,dd+.08,(1.-l)*.86);vec3 k=mix(inkB,inkA,t);c=mix(c,k,duo);}
  c=mix(c,vec3(1.,.98,.93),flash);
  gl_FragColor=vec4(c,1.);
}`;
export interface Fx { misreg: number; duo: number; flash: number; vig: number; zoom: number; focus: [number, number]; shocks: { x: number; y: number; r: number; s: number }[]; inkA: number[]; inkB: number[] }
export class Post {
  ok = false; private gl: WebGLRenderingContext | null = null; private u: Record<string, WebGLUniformLocation | null> = {};
  constructor(private cv: HTMLCanvasElement) { this.init(); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; }); cv.addEventListener('webglcontextrestored', () => this.init()); }
  private init() {
    const gl = this.cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return;
    const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader'); return o; };
    try {
      const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      for (const n of ['tex', 'res', 'dpr', 'time', 'misreg', 'duo', 'flash', 'vig', 'zoom', 'focus', 'shock[0]', 'inkA', 'inkB']) this.u[n] = gl.getUniformLocation(p, n);
      this.gl = gl; this.ok = true;
    } catch (e) { console.warn('post fx off:', e); this.ok = false; }
  }
  render(src: HTMLCanvasElement, dpr: number, time: number, f: Fx) {
    const gl = this.gl; if (!gl || !this.ok) return;
    const { u } = this, W = this.cv.width, H = this.cv.height; gl.viewport(0, 0, W, H);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.time, time); gl.uniform1f(u.misreg, f.misreg); gl.uniform1f(u.duo, f.duo); gl.uniform1f(u.flash, f.flash); gl.uniform1f(u.vig, f.vig); gl.uniform1f(u.zoom, f.zoom); gl.uniform2f(u.focus, f.focus[0], f.focus[1]);
    const s = new Float32Array(12); f.shocks.slice(-3).forEach((k, i) => s.set([k.x * dpr, k.y * dpr, k.r * dpr, k.s], i * 4)); gl.uniform4fv(u['shock[0]'], s);
    gl.uniform3fv(u.inkA, f.inkA); gl.uniform3fv(u.inkB, f.inkB); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
