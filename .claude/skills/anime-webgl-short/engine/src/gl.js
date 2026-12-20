// WebGL2 plumbing: programs, textures, framebuffers, a fullscreen triangle.
// Everything the film draws goes through these few helpers.

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  for (const e of ['EXT_color_buffer_float', 'OES_texture_float_linear', 'EXT_float_blend']) if (!gl.getExtension(e)) console.warn('missing', e);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return gl;
}

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DArray;
`;

function compile(gl, type, src, name) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    const lines = src.split('\n');
    const m = /ERROR: \d+:(\d+)/.exec(log);
    const at = m ? +m[1] : 0;
    const ctx = lines.slice(Math.max(0, at - 4), at + 2).map((l, i) => `${Math.max(0, at - 4) + i + 1}: ${l}`).join('\n');
    throw new Error(`shader ${name}: ${log}\n${ctx}`);
  }
  return s;
}

// A program with its uniform locations cached by name; set() takes plain JS values.
export function program(gl, name, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, HEADER + vs, name + '.vs'));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, HEADER + fs, name + '.fs'));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link ${name}: ${gl.getProgramInfoLog(p)}`);
  const info = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const u = gl.getActiveUniform(p, i);
    info[u.name.replace(/\[0\]$/, '')] = { loc: gl.getUniformLocation(p, u.name), type: u.type, size: u.size };
  }
  let unit = 0;
  const prog = {
    p, name, info,
    use() { gl.useProgram(p); unit = 0; return prog; },
    set(uniforms) {
      for (const k in uniforms) {
        const u = info[k]; if (!u) continue;
        const v = uniforms[k];
        switch (u.type) {
          case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
          case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break;
          case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break;
          case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
          case gl.INT: case gl.BOOL: u.size > 1 ? gl.uniform1iv(u.loc, v) : gl.uniform1i(u.loc, v); break;
          case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, v); break;
          case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, v); break;
          case gl.SAMPLER_2D: case gl.SAMPLER_3D: case gl.SAMPLER_2D_ARRAY: {
            const tex = v.tex || v;
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(u.type === gl.SAMPLER_3D ? gl.TEXTURE_3D : u.type === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, tex);
            gl.uniform1i(u.loc, unit++);
            break;
          }
          default: console.warn('uniform type', k, u.type);
        }
      }
      return prog;
    },
  };
  return prog;
}

const FORMATS = {
  rgba8: ['RGBA8', 'RGBA', 'UNSIGNED_BYTE'],
  rgba16f: ['RGBA16F', 'RGBA', 'HALF_FLOAT'],
  rgba32f: ['RGBA32F', 'RGBA', 'FLOAT'],
  r16f: ['R16F', 'RED', 'HALF_FLOAT'],
  r32f: ['R32F', 'RED', 'FLOAT'],
  rg16f: ['RG16F', 'RG', 'HALF_FLOAT'],
  r8: ['R8', 'RED', 'UNSIGNED_BYTE'],
  depth32f: ['DEPTH_COMPONENT32F', 'DEPTH_COMPONENT', 'FLOAT'],
};

export function texture(gl, w, h, fmt = 'rgba16f', { filter = 'linear', wrap = 'clamp', data = null } = {}) {
  const [ifmt, f, type] = FORMATS[fmt].map(k => gl[k]);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, f, type, data);
  const fl = filter === 'linear' && !fmt.endsWith('32f') || filter === 'linear32' ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === 'mip' ? gl.LINEAR_MIPMAP_LINEAR : fl);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === 'mip' ? gl.LINEAR : fl);
  const wr = wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
  return { tex: t, w, h, fmt };
}

export function texture3D(gl, w, h, d, fmt = 'r16f', { wrap = 'repeat' } = {}) {
  const [ifmt, f, type] = FORMATS[fmt].map(k => gl[k]);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, t);
  gl.texImage3D(gl.TEXTURE_3D, 0, ifmt, w, h, d, 0, f, type, null);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const wr = wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, wr);
  return { tex: t, w, h, d, fmt, is3D: true };
}

// A framebuffer over one or more colour textures, with an optional depth texture.
export function target(gl, colors, depth = null) {
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  colors.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c.tex, 0));
  if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.tex, 0);
  gl.drawBuffers(colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo incomplete ' + st);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const w = (colors[0] || depth).w, h = (colors[0] || depth).h;
  return {
    fb, w, h, colors, depth,
    bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); return this; },
  };
}

export function layerTarget(gl, tex3d, layer) {
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex3d.tex, 0, layer);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, tex3d.w, tex3d.h); } };
}

export const FS_VERT = `
out vec2 v_uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

let emptyVAO = null;
export function fullscreen(gl) {
  if (!emptyVAO) emptyVAO = gl.createVertexArray();
  gl.bindVertexArray(emptyVAO);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// A dynamic mesh: named float attributes, re-uploaded whenever the geometry changes.
export function mesh(gl, layout, { instanced = {} } = {}) {
  const vao = gl.createVertexArray();
  const bufs = {};
  let loc = 0;
  gl.bindVertexArray(vao);
  for (const [name, size] of Object.entries(layout)) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    if (instanced[name]) gl.vertexAttribDivisor(loc, 1);
    bufs[name] = { b, size, loc };
    loc++;
  }
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bindVertexArray(null);
  const m = {
    vao, count: 0, instances: 0, indexed: false,
    upload(name, data) { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name].b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); return m; },
    indices(data) { gl.bindVertexArray(vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); m.count = data.length; m.indexed = true; m.itype = data instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; return m; },
    draw(mode = gl.TRIANGLES) {
      gl.bindVertexArray(vao);
      if (m.instances > 0) {
        if (m.indexed) gl.drawElementsInstanced(mode, m.count, m.itype, 0, m.instances);
        else gl.drawArraysInstanced(mode, 0, m.count, m.instances);
      } else if (m.indexed) gl.drawElements(mode, m.count, m.itype, 0);
      else gl.drawArrays(mode, 0, m.count);
      gl.bindVertexArray(null);
    },
  };
  return m;
}
