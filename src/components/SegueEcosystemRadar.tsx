'use client';

import { Clock3, IdCard, ShieldCheck, UserRoundCog, UsersRound } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './SegueEcosystemRadar.css';

const liveProducts = [
  { name: 'VMS', label: 'Visitor Passes', color: '#FC6A02', Icon: IdCard },
  { name: 'SMS', label: 'Staff Muster', color: '#0284c7', Icon: Clock3 },
  { name: 'HRMS', label: 'People Ops', color: '#059669', Icon: UsersRound },
  { name: 'PTMS', label: 'SProjects', color: '#4f46e5', logo: '/brand/sprojects-logo.svg' },
  { name: 'Transcriber', label: 'Meeting AI', color: '#7c3aed', logo: '/brand/transcriber-logo.png' },
] as const;

const satelliteProducts = [
  { name: 'AMS', label: 'Account Management System', color: '#f59e0b', Icon: UserRoundCog },
  { name: 'ADMS', label: 'Admin Management System', color: '#f59e0b', Icon: ShieldCheck },
] as const;

type Product = (typeof liveProducts)[number] | (typeof satelliteProducts)[number];

const telemetry = [
  { label: 'VMS · Lobby Perimeter', description: 'Visitor check-in, QR passes & instant host approvals.', status: 'Live' },
  { label: 'SMS + HRMS · Workforce', description: 'Staff attendance, muster rolls & core people ops.', status: 'Synced' },
  { label: 'AMS + ADMS · Access Stack', description: 'Turnstile, biometric & shift device bridge.', status: 'Coming Soon' },
] as const;

const quad = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = p;
  gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
}`;

const grid = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform bool lightMode;
uniform vec3 tint;
const float tau = 6.2831853;
void main() {
  vec2 surface = vec2(uv.x - 0.5, uv.y - 0.08);
  surface *= vec2(resolution.x / resolution.y, 1.0 / cos(radians(64.0)));
  vec2 p = surface / 1.7;
  float r = length(p);
  float a = atan(p.y, p.x);
  float edge = 1.0 - smoothstep(0.76, 1.0, r);
  float aa = max(fwidth(r), 0.001);
  float ring = 1.0 - smoothstep(aa * 0.5, aa * 1.5, abs(fract(r * 6.0 + 0.5) - 0.5) / 6.0);
  float spokeDistance = abs(sin(a * 6.0)) * r / 6.0;
  float spoke = 1.0 - smoothstep(aa * 0.5, aa * 1.5, spokeDistance);
  float phase = mod(time + 0.8 + dot(pointer, vec2(0.32, 0.16)) - a, tau);
  float sweep = exp(-phase / 0.35);
  float beam = exp(-phase * 95.0);
  float noise = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  float clutter = step(0.985, noise) * 0.45 * 0.13 * sweep;
  float fade = smoothstep(0.0, 0.24, uv.y) * (1.0 - smoothstep(0.76, 1.0, uv.y));
  float gridAlpha = max(ring * 0.19, spoke * 0.14) * 1.25;
  vec3 gridColor = lightMode ? vec3(0.118, 0.227, 0.541) : vec3(0.32, 0.58, 0.96);
  float signal = (sweep * 0.32 + beam * 0.51 + clutter) * (1.0 - r * 0.6);
  float grain = (noise - 0.5) * 0.03;
  pixel = vec4((gridColor * gridAlpha + tint * max(0.0, signal + grain)) * edge * fade,
    clamp((gridAlpha + signal) * edge * fade, 0.0, 1.0));
}`;

const sprites = `#version 300 es
out vec2 local;
out float pulse;
uniform vec2 resolution;
uniform float time;
uniform vec2 pointer;
void main() {
  vec2 p = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  local = p * 2.0 - 1.0;
  float index = float(gl_InstanceID);
  float a = 0.24 + index * 0.49;
  float r = 0.28 + mod(index * 0.31, 0.59);
  vec2 center = vec2(0.5, 0.08) + r * 1.7 * vec2(cos(a) * resolution.y / resolution.x, sin(a) * cos(radians(64.0)));
  float phase = mod(time + 0.8 + dot(pointer, vec2(0.32, 0.16)) - a, 6.2831853);
  pulse = exp(-phase / 0.75);
  vec2 size = (13.0 + 7.0 * pulse) / resolution;
  gl_Position = vec4((center + local * size) * 2.0 - 1.0, 0.0, 1.0);
}`;

const spriteColor = `#version 300 es
precision highp float;
in vec2 local;
in float pulse;
out vec4 pixel;
uniform vec3 tint;
void main() {
  float r = length(local);
  float dotAlpha = 1.0 - smoothstep(0.08, 0.23, r);
  float ring = 1.0 - smoothstep(0.025, 0.09, abs(r - 0.67));
  float alpha = dotAlpha * (0.3 + 0.5 * pulse) + ring * pulse * 0.4;
  pixel = vec4(tint * alpha, alpha);
}`;

const filter = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D source;
uniform sampler2D lower;
uniform vec2 texel;
uniform int pass;
uniform bool lightMode;
void main() {
  vec4 base = texture(source, uv);
  vec4 blur = texture(source, uv + texel * vec2(-1.0, -1.0))
    + texture(source, uv + texel * vec2(1.0, -1.0))
    + texture(source, uv + texel * vec2(-1.0, 1.0))
    + texture(source, uv + texel * vec2(1.0, 1.0));
  blur = base * 0.5 + blur * 0.125;
  if (pass == 0) pixel = blur;
  else if (pass == 1) pixel = texture(lower, uv) + blur * 0.62;
  else {
    vec4 bloom = texture(lower, uv) * (lightMode ? 0.22 : 0.46);
    pixel = clamp(base + bloom, 0.0, 1.0);
  }
}`;

function createRadar(gl: WebGL2RenderingContext) {
  const shaders: WebGLShader[] = [];
  const programs: WebGLProgram[] = [];
  const textures: WebGLTexture[] = [];
  const buffers: WebGLFramebuffer[] = [];
  const vao = gl.createVertexArray();

  function clearTargets() {
    textures.splice(0).forEach(texture => gl.deleteTexture(texture));
    buffers.splice(0).forEach(buffer => gl.deleteFramebuffer(buffer));
  }

  function dispose() {
    clearTargets();
    shaders.forEach(shader => gl.deleteShader(shader));
    programs.forEach(program => gl.deleteProgram(program));
    gl.deleteVertexArray(vao);
  }

  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Radar shader allocation failed');
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Radar shader compilation failed');
    return shader;
  }

  function link(vertex: string, fragment: string) {
    const program = gl.createProgram();
    if (!program) throw new Error('Radar program allocation failed');
    programs.push(program);
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Radar program linking failed');
    const names = ['resolution', 'time', 'pointer', 'tint', 'lightMode', 'source', 'lower', 'texel', 'pass'] as const;
    return { program, uniforms: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) };
  }

  function target(width: number, height: number) {
    const texture = gl.createTexture();
    const buffer = gl.createFramebuffer();
    if (texture) textures.push(texture);
    if (buffer) buffers.push(buffer);
    if (!texture || !buffer) throw new Error('Radar render target allocation failed');
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const parameter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, parameter, gl.LINEAR);
    for (const parameter of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, parameter, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Radar render target is incomplete');
    return { texture, buffer, width, height };
  }

  try {
    const scene = link(quad, grid);
    const blips = link(sprites, spriteColor);
    const post = link(quad, filter);
    gl.bindVertexArray(vao);
    let full: ReturnType<typeof target>;
    let levels: ReturnType<typeof target>[] = [];
    let up: ReturnType<typeof target>[] = [];

    function resize(width: number, height: number) {
      clearTargets();
      full = target(width, height);
      levels = Array.from({ length: 5 }, (_, i) => target(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
      up = levels.slice(0, -1).map(level => target(level.width, level.height));
    }

    function draw(time: number, pointer: [number, number], tint: [number, number, number], light: boolean) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, full.buffer);
      gl.viewport(0, 0, full.width, full.height);
      for (const stage of [scene, blips]) {
        const u = stage.uniforms;
        gl.useProgram(stage.program);
        gl.uniform2f(u.resolution, full.width, full.height);
        gl.uniform2f(u.pointer, ...pointer);
        gl.uniform3f(u.tint, ...tint);
        gl.uniform1f(u.time, time);
        gl.uniform1i(u.lightMode, Number(light));
        if (stage === scene) gl.drawArrays(gl.TRIANGLES, 0, 3);
        else {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 6);
          gl.disable(gl.BLEND);
        }
      }
      gl.useProgram(post.program);
      const u = post.uniforms;
      gl.uniform1i(u.source, 0);
      gl.uniform1i(u.lower, 1);
      gl.uniform1i(u.lightMode, Number(light));

      function composite(input: typeof full, lower: typeof full, output: typeof full | null, pass: number) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, output?.buffer ?? null);
        gl.viewport(0, 0, output?.width ?? full.width, output?.height ?? full.height);
        gl.uniform1i(u.pass, pass);
        gl.uniform2f(u.texel, 1 / input.width, 1 / input.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, input.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, lower.texture);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      let source = full;
      for (const level of levels) {
        composite(source, source, level, 0);
        source = level;
      }
      for (let index = up.length - 1; index >= 0; index--) {
        composite(source, levels[index], up[index], 1);
        source = up[index];
      }
      composite(full, source, null, 2);
    }

    return { resize, draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

function RadarCanvas({ color }: { color: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const refresh = useRef<(() => void) | null>(null);
  const colorRef = useRef(color);

  useEffect(() => {
    colorRef.current = color;
    refresh.current?.();
  }, [color]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.parentElement;
    if (!canvas || !section) return;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return;

    let radar: ReturnType<typeof createRadar> | undefined;
    let visible = false;
    let frame = 0;
    let last = 0;
    let elapsed = 0;
    let light = true;
    let width = 0;
    let height = 0;
    const pointer: [number, number] = [0, 0];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;

    function paint(now: number) {
      frame = 0;
      if (!radar || !visible || document.hidden || !width || !height) {
        last = 0;
        return;
      }
      const reduced = motion.matches || root.dataset.motion === 'reduce';
      if (!reduced && last) elapsed += Math.min((now - last) / 1000, 0.05);
      const rgb = Number.parseInt(colorRef.current.slice(1), 16);
      radar.draw(reduced ? 0 : elapsed, pointer, [(rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255], light);
      last = reduced ? 0 : now;
      if (!reduced) frame = requestAnimationFrame(paint);
    }

    function schedule() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(paint);
    }

    function theme() {
      light = root.dataset.theme !== 'dark';
      schedule();
    }

    const element = canvas;
    function resize() {
      if (!radar || !visible) return;
      const ratio = Math.min(devicePixelRatio, 1.5);
      const nextWidth = Math.max(1, Math.round(element.clientWidth * ratio));
      const nextHeight = Math.max(1, Math.round(element.clientHeight * ratio));
      if (width === nextWidth && height === nextHeight) return;
      element.width = width = nextWidth;
      element.height = height = nextHeight;
      try {
        radar.resize(width, height);
        schedule();
      } catch {
        radar.dispose();
        radar = undefined;
        delete element.dataset.ready;
      }
    }

    const context = gl;
    function initialize() {
      try {
        radar = createRadar(context);
        width = height = 0;
        element.dataset.ready = 'true';
        resize();
      } catch {
        delete element.dataset.ready;
      }
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = last = 0;
    }

    const container = section;
    function onPointer(event: PointerEvent) {
      if (event.pointerType === 'touch' || motion.matches || root.dataset.motion === 'reduce') return;
      const bounds = container.getBoundingClientRect();
      pointer[0] = (event.clientX - bounds.left) / bounds.width - 0.5;
      pointer[1] = (event.clientY - bounds.top) / bounds.height - 0.5;
      schedule();
    }

    function resetPointer() {
      pointer[0] = pointer[1] = 0;
      schedule();
    }

    function onVisibility() {
      if (document.hidden) pause();
      else schedule();
    }

    function onContextLost(event: Event) {
      event.preventDefault();
      pause();
      radar?.dispose();
      radar = undefined;
      delete element.dataset.ready;
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        pause();
        return;
      }
      if (!radar && !context.isContextLost()) initialize();
      resize();
      schedule();
    });
    const sizes = new ResizeObserver(resize);
    const preferences = new MutationObserver(theme);
    refresh.current = schedule;
    theme();
    intersection.observe(section);
    sizes.observe(element);
    preferences.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', onVisibility);
    section.addEventListener('pointermove', onPointer, { passive: true });
    section.addEventListener('pointerleave', resetPointer);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', initialize);

    return () => {
      refresh.current = null;
      pause();
      intersection.disconnect();
      sizes.disconnect();
      preferences.disconnect();
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', onVisibility);
      section.removeEventListener('pointermove', onPointer);
      section.removeEventListener('pointerleave', resetPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', initialize);
      radar?.dispose();
      delete canvas.dataset.ready;
    };
  }, []);

  return <canvas ref={canvasRef} className="eco-radar__canvas" aria-hidden="true" />;
}

export function SegueEcosystemRadar() {
  const [active, setActive] = useState<Product>(liveProducts[2]);

  function orbitNode(product: Product) {
    const isSatellite = product.name === 'AMS' || product.name === 'ADMS';
    const color = product.name === 'VMS' ? 'var(--brand-orange, #FC6A02)' : product.color;
    const logoStyle = product.name === 'PTMS' ? ' eco-circle--logo-light' :
      product.name === 'Transcriber' ? ' eco-circle--logo-dark' : '';
    return (
      <button key={product.name} type="button" className={`eco-radar__node${isSatellite ? ' eco-radar__satellite' : ''}`}
        data-product={product.name} aria-pressed={active.name === product.name}
        style={{ '--eco-node-color': color } as CSSProperties} onClick={() => setActive(product)}>
        <span className={`eco-circle${logoStyle}`}>
          {'Icon' in product
            ? <product.Icon aria-hidden="true" size={20} strokeWidth={1.65} />
            : <Image src={product.logo} alt="" width={72} height={42} unoptimized />}
        </span>
        <span className="eco-radar__node-label">
          <strong>{product.name}</strong>
          <span>{product.label}</span>
          {isSatellite && <span className="eco-radar__coming-soon">Coming Soon</span>}
        </span>
      </button>
    );
  }
  return (
    <section id="how-it-works" className="eco-radar" aria-labelledby="segue-ecosystem-title">
      <RadarCanvas color={active.color} />
      <div className="eco-radar__content">
        <header className="eco-radar__header">
          <h2 id="segue-ecosystem-title">Segue Ecosystem</h2>
          <p className="eco-radar__subtitle">Connected visitor, workforce, project, and meeting tools built on one SegueIT platform.</p>
        </header>
        <div className="eco-radar__orbit" role="group" aria-label="Segue Ecosystem Products">
          {orbitNode(satelliteProducts[0])}
          <div className="eco-radar__live">{liveProducts.map(orbitNode)}</div>
          {orbitNode(satelliteProducts[1])}
        </div>
        <ul className="eco-radar__telemetry">
          {telemetry.map(item => (
            <li key={item.label}>
              <div className="eco-radar__card-heading">
                <strong>{item.label}</strong>
                <span className="eco-radar__status" data-status={item.status}>{item.status}</span>
              </div>
              <p>{item.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
