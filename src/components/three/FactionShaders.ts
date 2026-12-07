import * as THREE from 'three';

/**
 * Custom GLSL Portal Vortex Shader (for Future Warp Knight & Dimensional Rifts)
 */
export function createPortalShaderMaterial(colorHex = '#38bdf8'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 - uTime * 6.0 + r * 10.0) * 0.5 + 0.5;
        float ring = smoothstep(0.98, 0.72, r) * smoothstep(0.18, 0.55, r);
        float alpha = ring * (0.45 + 0.55 * swirl);
        gl_FragColor = vec4(uColor * (1.15 + swirl * 0.6), alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Hexagonal Shield Barrier Shader
 */
export function createHexShieldShaderMaterial(colorHex = '#fbbf24'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 grid = abs(fract(vUv * 8.0 - 0.5) - 0.5) / fwidth(vUv * 8.0);
        float line = min(grid.x, grid.y);
        float hexEdge = 1.0 - min(line, 1.0);
        float pulse = 0.5 + 0.5 * sin(uTime * 4.0 - vUv.y * 8.0);
        float rim = smoothstep(0.0, 0.4, length(vUv - 0.5));
        float alpha = clamp(hexEdge * 0.65 + rim * pulse * 0.35, 0.0, 0.9);
        gl_FragColor = vec4(uColor * 1.35, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Orbital Laser Beam Shader
 */
export function createLaserBeamShaderMaterial(colorHex = '#06b6d4'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float core = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float band = 0.7 + 0.3 * sin(vUv.y * 24.0 - uTime * 18.0);
        vec3 col = mix(uColor, vec3(1.0), pow(core, 3.0));
        gl_FragColor = vec4(col * 1.6, pow(core, 1.4) * band);
      }
    `,
  });
}

export function addFactionRim(material: THREE.MeshPhysicalMaterial, color: THREE.ColorRepresentation) {
  const tint = new THREE.Color(color);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.factionRim = { value: tint };
    shader.fragmentShader = 'uniform vec3 factionRim;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
      outgoingLight += factionRim * edge * 0.28;
      #include <opaque_fragment>`
    );
  };
}
