// The small renderer: latex, a window reflection and soft shadows on the graphics card. paint.js does the same sums without one.
import { SHADOW, linear } from "../core/mesh.js";
const VERT = `attribute vec3 pos, nor; attribute vec4 col; attribute float ao; uniform mat4 M; varying vec3 P, N; varying vec4 C; varying float A; void main() { P = pos; N = nor; C = col; A = ao; gl_Position = M * vec4(pos, 1.); }`;
const FRAG = `precision highp float; varying vec3 P, N; varying vec4 C; varying float A; uniform vec3 eye, base;
const vec3 KEY = vec3(-.5813, -.3563, .7313), SIDE = vec3(.8671, -.4285, .2550);
void main() {
  vec3 v = normalize(eye - P), n = normalize(N); float d = dot(n, v); if (d < 0.) { n = normalize(n - v * d); d = 0.; }
  vec3 kx = normalize(cross(vec3(0, 0, 1), KEY)), ky = cross(KEY, kx), sx = normalize(cross(vec3(0, 0, 1), SIDE)), sy = cross(SIDE, sx), r = reflect(-v, n);
  float edge = pow(1. - d, 2.2), key = dot(n, KEY), lit = .56 + .6 * pow(key * .5 + .5, 1.4), through = pow(max(0., .1 - key * .8), 2.) * .55;
  float w = dot(r, KEY), u = dot(r, kx) / w, t = dot(r, ky) / w, shine = 0.;
  if (w > 0.) shine = smoothstep(.4, .34, abs(u)) * smoothstep(.5, .44, abs(t)) * (.12 + .88 * smoothstep(.02, .05, abs(u)) * smoothstep(.02, .05, abs(t + .05)));
  float w2 = dot(r, SIDE); if (w2 > 0.) shine += .4 * smoothstep(.16, .1, abs(dot(r, sx) / w2)) * smoothstep(.75, .6, abs(dot(r, sy) / w2));
  float fres = .03 + .6 * pow(1. - d, 4.), sky = r.z > 0. ? .55 + .45 * r.z : 1. + r.z;
  vec3 body = C.rgb * (1.12 - .5 * edge) * lit + C.rgb * through + C.rgb * base * max(0., -n.z) * .35;
  gl_FragColor = vec4(pow(clamp(body * A + C.a * (shine * .92 * (.35 + .65 * A) + fres * sky * base * .5 * A), 0., 1.), vec3(1. / 2.2)), 1.);
}`;
const FLOOR_V = `attribute vec2 q; uniform mat4 M; uniform float reach; varying vec2 U; void main() { U = q * .5 + .5; gl_Position = M * vec4(q * reach, 0., 1.); }`;
const FLOOR_F = `precision highp float; varying vec2 U; uniform sampler2D dark; void main() { float s = 1. - texture2D(dark, U).r; gl_FragColor = vec4(.60 * s, .30 * s, .22 * s, s * .82); }`;

export function viewer(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl || !gl.getExtension("OES_element_index_uint")) return null;
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const at = {}, un = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const { name } = gl.getActiveAttrib(p, i); at[name] = gl.getAttribLocation(p, name); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); un[name] = gl.getUniformLocation(p, name); } return { p, at, un }; };
  const skin = program(VERT, FRAG), floor = program(FLOOR_V, FLOOR_F), buf = Object.fromEntries(["pos", "nor", "col", "ao", "idx", "quad"].map((k) => [k, gl.createBuffer()])), tex = gl.createTexture(), bytes = new Uint8Array(SHADOW * SHADOW);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  let lost = false; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener("webglcontextrestored", () => location.reload());
  return (mesh, cam, dark, reach, base) => {
    if (lost) return; const W = canvas.width, H = canvas.height, { eye: e, right: r, up: u, back: b } = cam, near = 4, far = 900, dot = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
    const X = (2 * cam.f) / W, Y = (2 * cam.f) / H, ox = (2 * cam.cx) / W - 1, oy = 1 - (2 * cam.cy) / H, z0 = -(far + near) / (far - near), z1 = (-2 * far * near) / (far - near), row = [r, u, b].map((a) => [...a, dot(a)]), M = new Float32Array(16);
    for (let c = 0; c < 4; c++) { M[c * 4] = X * row[0][c] - ox * row[2][c]; M[c * 4 + 1] = Y * row[1][c] - oy * row[2][c]; M[c * 4 + 2] = z0 * row[2][c] + (c === 3 ? z1 : 0); M[c * 4 + 3] = -row[2][c]; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    for (let i = 0; i < bytes.length; i++) bytes[i] = dark[i] * 255; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, SHADOW, SHADOW, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
    gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.un.M, false, M); gl.uniform1f(floor.un.reach, reach); gl.bindBuffer(gl.ARRAY_BUFFER, buf.quad); gl.enableVertexAttribArray(floor.at.q); gl.vertexAttribPointer(floor.at.q, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(floor.at.q);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.useProgram(skin.p); gl.uniformMatrix4fv(skin.un.M, false, M); gl.uniform3fv(skin.un.eye, e); gl.uniform3fv(skin.un.base, base);
    for (const [k, n] of [["pos", 3], ["nor", 3], ["col", 4], ["ao", 1]]) { gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.bufferData(gl.ARRAY_BUFFER, mesh[k].subarray(0, mesh.n * n), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(skin.at[k]); gl.vertexAttribPointer(skin.at[k], n, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx.subarray(0, mesh.m), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, mesh.m, gl.UNSIGNED_INT, 0); for (const k of ["pos", "nor", "col", "ao"]) gl.disableVertexAttribArray(skin.at[k]);
  };
}
