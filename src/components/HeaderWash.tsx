"use client";
import { useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Fixed full-screen WebGL backdrop for a case study. At the top it is the
 * project colour; as `progress` goes 0 → 1 a soft, liquid edge of page sand
 * rises from the bottom and washes the colour away. While the edge is on
 * screen it keeps drifting, so stopping mid-scroll still feels alive.
 * Falls back to a plain colour fade when WebGL or motion isn't available.
 */

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res;uniform float p;uniform float t;
uniform vec3 top;uniform vec3 bottom;uniform vec3 sand;
float h(vec2 q){vec3 r=fract(vec3(q.xyx)*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);vec2 u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 q){float v=0.,a=.5;for(int k=0;k<5;k++){v+=a*n(q);q=q*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  float ar=res.x/res.y;
  vec2 q=vec2(uv.x*ar,uv.y);
  // warped noise for a liquid, ink-like edge
  vec2 w=vec2(fbm(q*1.6+vec2(0.,t*.12)),fbm(q*1.6+vec2(5.2,-t*.1)));
  float d=fbm(q*2.2+w*1.4+vec2(t*.05,0.));
  float edge=p*1.7-.35;
  float y=uv.y+(d-.5)*.42;
  float m=smoothstep(edge-.06,edge+.06,y);
  vec3 col=mix(bottom,top,uv.y);
  // a faint lighter rim where the colour meets the sand
  float rim=smoothstep(.09,0.,abs(y-edge))*(1.-step(.999,p))*step(.001,p);
  vec3 c=mix(sand,col,m)+rim*.06;
  gl_FragColor=vec4(c,1.);
}`;

function rgb(hex: string): [number, number, number] {
  const m = hex.replace("#", "").trim();
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m.slice(0, 6);
  const v = parseInt(full, 16);
  if (Number.isNaN(v)) return [1, 1, 1];
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export function HeaderWash({
  progress,
  color,
  colorTo,
  sand = "#f8f7f5",
}: {
  progress: MotionValue<number>;
  color: string;
  colorTo?: string;
  sand?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduce) return;
    const ctx = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!ctx) return;
    const sh = (type: number, src: string) => {
      const s = ctx.createShader(type)!;
      ctx.shaderSource(s, src);
      ctx.compileShader(s);
      return s;
    };
    const prog = ctx.createProgram()!;
    ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, VERT));
    ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, FRAG));
    ctx.linkProgram(prog);
    if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) return;
    ctx.useProgram(prog);
    const buf = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);
    const loc = ctx.getAttribLocation(prog, "a");
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
    const u = (name: string) => ctx.getUniformLocation(prog, name);
    const uRes = u("res"), uP = u("p"), uT = u("t");
    ctx.uniform3fv(u("top"), rgb(color));
    ctx.uniform3fv(u("bottom"), rgb(colorTo || color));
    ctx.uniform3fv(u("sand"), rgb(sand));

    const t0 = performance.now();
    let raf = 0;
    const size = () => {
      // Half resolution is plenty for soft noise and keeps phones cool.
      const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      const w = Math.max(2, Math.round(window.innerWidth * scale));
      const h = Math.max(2, Math.round(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.viewport(0, 0, w, h);
      ctx.uniform2f(uRes, w, h);
    };
    const tick = () => {
      size();
      const p = progress.get();
      ctx.uniform1f(uP, p);
      ctx.uniform1f(uT, (performance.now() - t0) / 1000);
      ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4);
      // keep the edge drifting only while it's on screen
      raf = p > 0.001 && p < 0.999 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    kick();
    setWebgl(true);
    const off = progress.on("change", kick);
    window.addEventListener("resize", kick);
    return () => {
      off();
      window.removeEventListener("resize", kick);
      cancelAnimationFrame(raf);
      ctx.deleteProgram(prog);
      ctx.deleteBuffer(buf);
    };
  }, [color, colorTo, sand, reduce, progress]);

  // Fallback (no WebGL / reduced motion): a plain fade of the colour layer.
  useMotionValueEvent(progress, "change", (p) => {
    if (fallbackRef.current) fallbackRef.current.style.opacity = String(1 - p);
  });

  const flat = colorTo ? `linear-gradient(180deg, ${color} 0%, ${colorTo} 100%)` : color;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0" style={{ background: sand }}>
      {!webgl ? <div ref={fallbackRef} className="absolute inset-0 transition-opacity duration-300" style={{ background: flat }} /> : null}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ opacity: webgl ? 1 : 0 }} />
    </div>
  );
}
