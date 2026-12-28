// Piel realista sin texturas externas: el detalle (variación de tono, poros, pliegues finos y brillo
// irregular) se calcula en el shader a partir de la posición del objeto, así sirve igual para el brazo,
// las manos (GLB) o el abdomen, sin depender de las UV. `unit` = unidades de la escena por centímetro.
import * as THREE from 'three';

const NOISE = /* glsl */`
float sk_h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sk_n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sk_h(i), sk_h(i + vec3(1,0,0)), f.x), mix(sk_h(i + vec3(0,1,0)), sk_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sk_h(i + vec3(0,0,1)), sk_h(i + vec3(1,0,1)), f.x), mix(sk_h(i + vec3(0,1,1)), sk_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float sk_fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * sk_n(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
// celdas tipo Worley (poros)
float sk_cell(vec3 p){ vec3 i = floor(p), f = fract(p); float d = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){
    vec3 g = vec3(float(x), float(y), float(z)); vec3 o = vec3(sk_h(i + g), sk_h(i + g + 7.1), sk_h(i + g + 13.3));
    d = min(d, length(g + o - f)); }
  return d; }
`;

// Inserta el detalle de piel en un shader de MeshStandard/MeshPhysical. Se puede llamar desde un
// onBeforeCompile que ya existe (p. ej. el de los rayos X, que agrega eritema y edema).
export function skinDetail(shader, { unit = 1, pore = 1, mottle = 1 } = {}) {
  shader.uniforms.uSkU = { value: unit };
  shader.uniforms.uSkPore = { value: pore };
  shader.uniforms.uSkMot = { value: mottle };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSkP;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkP = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSkP; uniform float uSkU; uniform float uSkPore; uniform float uSkMot;\n' + NOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 skP = vSkP / uSkU;                       // en centímetros
      float skM = sk_fbm(skP * 0.45);               // manchas amplias (irrigación)
      float skF = sk_fbm(skP * 3.2);                // grano fino
      vec3 skTint = mix(vec3(1.04, 0.95, 0.92), vec3(0.95, 1.0, 1.02), skM);   // rojizo ↔ más claro
      diffuseColor.rgb *= mix(vec3(1.0), skTint * (0.97 + 0.06 * skF), uSkMot);`)
    .replace('#include <roughness_fragment>', `#include <roughness_fragment>
      roughnessFactor = clamp(roughnessFactor * (0.85 + 0.35 * sk_fbm(vSkP / uSkU * 1.7)), 0.05, 1.0);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 sp = vSkP / uSkU;
        // poros (~0,5 mm) y microsurcos; se apagan cuando son más chicos que un píxel (evita parpadeo)
        float fw = length(fwidth(sp)) * 18.0;
        float fade = 1.0 - smoothstep(0.06, 0.25, fw);
        float h = (smoothstep(0.0, 0.32, sk_cell(sp * 18.0)) - 1.0) * 0.25 * fade * uSkPore;
        h += (sk_fbm(vec3(sp.x * 9.0, sp.y * 2.2, sp.z * 9.0)) - 0.5) * 0.15 * (1.0 - smoothstep(0.08, 0.35, length(fwidth(sp)) * 9.0));
        h *= 0.012;
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
        float dhx = dFdx(h), dhy = dFdy(h);
        vec3 R1 = cross(dpdy, normal), R2 = cross(normal, dpdx);
        float det = dot(dpdx, R1);
        vec3 grad = sign(det) * (dhx * R1 + dhy * R2);
        normal = normalize(abs(det) * normal - grad * 25.0);
      }`);
  return shader;
}

// Material de piel. tone: color base; unit: unidades por cm (1 en las escenas en cm, 10 en las de mm).
export function realSkin({ tone = 0xd6a184, unit = 1, pore = 1, mottle = 1 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: tone, roughness: 0.52, metalness: 0,
    sheen: 0.55, sheenColor: new THREE.Color(0xffc7b0), sheenRoughness: 0.55,
    clearcoat: 0.1, clearcoatRoughness: 0.55,
    specularIntensity: 0.55, specularColor: new THREE.Color(0xffeee6),
  });
  m.onBeforeCompile = sh => skinDetail(sh, { unit, pore, mottle });
  m.customProgramCacheKey = () => 'skin';
  return m;
}
