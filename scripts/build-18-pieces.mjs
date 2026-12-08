import fs from 'node:fs/promises';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';

const out = new URL('../public/assets/models/', import.meta.url);
const io = new NodeIO();

// Radius/height sections, from the foot to the neck. Each family uses its own construction.
const profiles = {
  future: {
    pawn: [[.27,.02],[.29,.08],[.24,.12],[.22,.18],[.13,.23],[.13,.48],[.18,.55],[.14,.58]],
    knight: [[.30,.02],[.31,.09],[.26,.13],[.25,.18],[.17,.21],[.17,.30]],
    bishop: [[.29,.02],[.30,.09],[.23,.13],[.23,.18],[.12,.30],[.11,.58],[.16,.66],[.11,.71]],
    rook: [[.32,.02],[.33,.11],[.27,.15],[.26,.20],[.23,.60],[.29,.66],[.29,.76],[.26,.80]],
    queen: [[.32,.02],[.33,.09],[.25,.15],[.24,.22],[.11,.35],[.10,.60],[.18,.72],[.21,.78],[.17,.83]],
    king: [[.33,.02],[.34,.10],[.25,.17],[.25,.23],[.13,.36],[.12,.64],[.23,.77],[.20,.85],[.12,.90]],
  },
  medieval: {
    pawn: [[.26,.02],[.28,.055],[.28,.11],[.25,.145],[.20,.16],[.18,.21],[.15,.29],[.12,.40],[.12,.49],[.18,.52],[.18,.56],[.11,.59]],
    knight: [[.31,.02],[.32,.06],[.31,.12],[.25,.16],[.24,.20],[.25,.25],[.20,.30]],
    bishop: [[.30,.02],[.31,.06],[.30,.12],[.25,.15],[.23,.20],[.17,.27],[.13,.37],[.106,.54],[.12,.61],[.18,.65],[.18,.71],[.12,.73]],
    rook: [[.32,.02],[.34,.07],[.33,.12],[.29,.16],[.28,.23],[.23,.29],[.21,.56],[.24,.62],[.29,.67],[.29,.80]],
    queen: [[.31,.02],[.33,.06],[.32,.12],[.26,.15],[.23,.21],[.17,.28],[.12,.44],[.11,.60],[.13,.67],[.21,.70],[.21,.75],[.15,.80],[.19,.85]],
    king: [[.32,.02],[.34,.07],[.33,.13],[.28,.16],[.24,.22],[.18,.30],[.14,.44],[.14,.58],[.17,.67],[.24,.71],[.23,.78],[.16,.84],[.13,.91]],
  },
  alien: {
    pawn: [[.25,.025],[.28,.06],[.26,.13],[.20,.22],[.15,.35],[.16,.47],[.19,.55],[.12,.60]],
    knight: [[.29,.021],[.32,.07],[.29,.14],[.23,.20],[.21,.28],[.19,.36]],
    bishop: [[.28,.02],[.30,.07],[.26,.15],[.18,.24],[.13,.35],[.12,.51],[.14,.63],[.17,.71],[.12,.76]],
    rook: [[.32,.02],[.34,.07],[.31,.15],[.26,.30],[.23,.47],[.25,.64],[.30,.73],[.25,.81]],
    queen: [[.31,.02],[.32,.07],[.26,.17],[.20,.25],[.14,.42],[.13,.59],[.17,.73],[.21,.80],[.16,.86]],
    king: [[.33,.02],[.34,.08],[.29,.17],[.23,.25],[.17,.39],[.16,.54],[.20,.73],[.22,.83],[.14,.94]],
  },
};

const palettes = {
  future: { body: '#a7bac4', trim: '#263b44', inset: '#74d4ea', metallic: .60, roughness: .27 },
  medieval: { body: '#d9cbb5', trim: '#ad8046', inset: '#b27a45', metallic: .31, roughness: .46 },
  alien: { body: '#839c89', trim: '#345851', inset: '#aa82ce', metallic: .22, roughness: .35 },
};

function geometryFor(faction, role) {
  const parts = { body: [], trim: [], inset: [] };
  const place = (slot, geometry, x = 0, y = 0, z = 0, yaw = 0) => {
    geometry.rotateY(yaw).translate(x, y, z);
    parts[slot].push(geometry);
  };
  const sides = faction === 'future' ? 8 : faction === 'alien' ? 40 : 32;
  const lathe = (slot, points, segments = sides) => {
    const profile = points.map(([r, y]) => new THREE.Vector2(r, y));
    place(slot, new THREE.LatheGeometry(profile, segments));
  };
  const band = (slot, r, y, h) => lathe(slot, [[r - .02, y], [r, y + .012], [r, y + h - .012], [r - .02, y + h]]);
  const solid = (slot, points, depth, bevel, yaw = 0, z = 0) => {
    const outline = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 });
    geo.translate(0, 0, -depth / 2);
    place(slot, geo, 0, 0, z, yaw);
  };
  const gem = (slot, x, y, z, width, height, depth) => {
    const geo = new THREE.IcosahedronGeometry(1, faction === 'alien' ? 1 : 0).scale(width, height, depth);
    place(slot, geo, x, y, z);
  };
  const around = (count, fn) => {
    for (let i = 0; i < count; i++) fn(i * Math.PI * 2 / count, i);
  };

  const section = profiles[faction][role];
  lathe('body', [[0, 0], [section[0][0] - .024, 0], ...section, [0, section.at(-1)[1]]]);
  band('trim', section[0][0] + .01, .072, .031);

  if (faction === 'future') {
    // Ceramic plates over a dark pressure frame; cyan appears only in joints and optical surfaces.
    if (role === 'pawn') {
      lathe('body', [[0,.56],[.12,.56],[.17,.61],[.17,.70],[.11,.77],[0,.77]]);
      band('inset', .173, .624, .024);
      solid('trim', [[-.07,.39],[.07,.39],[.085,.52],[-.085,.52]], .035, .008, 0, .116);
    } else if (role === 'knight') {
      solid('body', [[-.17,.27],[.18,.27],[.22,.43],[.29,.52],[.27,.64],[.09,.73],[.04,.91],[-.025,.96],[-.085,.80],[-.22,.70],[-.23,.49]], .20, .022);
      for (const z of [-.111,.111]) {
        solid('trim', [[-.17,.34],[.01,.34],[.08,.51],[-.03,.68],[-.16,.62]], .022, .008, 0, z);
        solid('inset', [[.067,.644],[.191,.599],[.197,.622],[.074,.669]], .023, .003, 0, z);
      }
    } else if (role === 'bishop') {
      for (const a of [-Math.PI / 2, Math.PI / 2]) {
        solid('body', [[.025,.67],[.157,.71],[.16,.86],[.049,1.00],[.022,.90]], .19, .014, a);
      }
      gem('inset', 0, .83, 0, .10, .16, .10);
    } else if (role === 'rook') {
      around(4, (a) => solid('body', [[-.076,.68],[.076,.68],[.076,.88],[.045,.92],[-.076,.92]], .098, .009, a));
      around(4, (a) => {
        place('trim', new THREE.BoxGeometry(.17,.35,.04), Math.sin(a) * .22, .47, Math.cos(a) * .22, a);
        place('inset', new THREE.BoxGeometry(.105,.21,.04), Math.sin(a) * .24, .52, Math.cos(a) * .24, a);
        place('body', new THREE.BoxGeometry(.18,.16,.11), Math.sin(a) * .212, .815, Math.cos(a) * .212, a);
      });
    } else if (role === 'queen') {
      around(6, (a) => solid('body', [[.095,.79],[.17,.79],[.24,.99],[.18,1.038],[.13,.95]], .082, .009, a));
      gem('inset', 0, .89, 0, .11, .15, .11);
    } else {
      solid('body', [[-.044,.85],[.044,.85],[.044,.94],[.164,.94],[.164,1.00],[.044,1.00],[.044,1.13],[-.044,1.13],[-.044,1.00],[-.164,1.00],[-.164,.94],[-.044,.94]], .084, .009);
      gem('inset', 0, .970, .057, .045, .046, .016);
    }
  } else if (faction === 'medieval') {
    // Turned stone and warm metal collars, with broad engraved forms readable at tournament distance.
    band('trim', section.at(-2)[0] + .009, section.at(-2)[1] - .019, .040);
    if (role === 'pawn') {
      lathe('body', [[0,.56],[.092,.56],[.139,.60],[.153,.67],[.143,.73],[.111,.77],[.05,.789],[0,.795]]);
    } else if (role === 'knight') {
      solid('body', [[-.20,.24],[.21,.24],[.20,.37],[.095,.41],[.135,.49],[.284,.54],[.30,.61],[.185,.70],[.089,.75],[.075,.927],[.028,.955],[-.011,.817],[-.144,.759],[-.234,.657],[-.251,.50]], .165, .032);
      for (const z of [-.098,.098]) {
        solid('trim', [[-.21,.37],[-.12,.41],[-.045,.53],[-.068,.65],[-.136,.71],[-.20,.62]], .026, .010, 0, z);
        gem('inset', .14, .665, z, .029, .023, .025);
      }
    } else if (role === 'bishop') {
      lathe('body', [[0,.70],[.127,.70],[.154,.76],[.15,.825],[.10,.92],[.04,1.01],[0,1.044]]);
      for (const z of [-.122,.122]) solid('trim', [[-.095,.875],[-.068,.907],[.067,.804],[.046,.783]], .018, .004, 0, z);
    } else if (role === 'rook') {
      around(6, (a) => place('body', new THREE.BoxGeometry(.122,.132,.103), Math.sin(a) * .231, .842, Math.cos(a) * .231, a));
      for (const z of [-.222,.222]) solid('trim', [[-.022,.40],[.022,.40],[.022,.573],[0,.617],[-.022,.573]], .019, .009, 0, z);
    } else if (role === 'queen') {
      around(5, (a) => solid('trim', [[.115,.795],[.20,.82],[.228,.97],[.187,1.019],[.148,.967]], .071, .013, a));
      lathe('body', [[0,.82],[.10,.83],[.11,.91],[.072,.985],[0,1.01]]);
      gem('inset', 0, .995, 0, .053, .067, .053);
    } else {
      solid('trim', [[-.036,.86],[.036,.86],[.041,.964],[.145,.952],[.161,1.027],[.042,1.008],[.048,1.128],[-.048,1.128],[-.042,1.008],[-.161,1.027],[-.145,.952],[-.041,.964]], .079, .012);
    }
  } else {
    // Sculpted shells use bowed ribs and tapered overlapping lobes instead of machined collars.
    const ribs = (count, top, radial) => around(count, (a, i) => {
      const bend = i % 2 ? -.020 : .025;
      solid('trim', [[radial - .045,.12],[radial + .011,.20],[radial + bend,.40],[radial - .045,top],[radial - .094,top - .08],[radial - .06,.32]], .057, .019, a);
    });
    if (role === 'pawn') {
      lathe('body', [[0,.51],[.126,.51],[.16,.58],[.155,.68],[.10,.757],[0,.79]]);
      ribs(3, .52, .214);
      gem('inset', 0, .646, .128, .065, .042, .046);
    } else if (role === 'knight') {
      solid('body', [[-.205,.27],[.15,.27],[.085,.39],[.13,.49],[.27,.52],[.303,.602],[.194,.601],[.14,.64],[.30,.728],[.181,.769],[.03,.72],[-.097,.691],[-.12,.88],[-.208,.959],[-.18,.75],[-.253,.592],[-.232,.428]], .212, .024);
      for (const z of [-.118,.118]) {
        solid('trim', [[-.213,.41],[-.12,.37],[-.028,.50],[-.086,.63],[-.205,.585]], .022, .018, 0, z);
        gem('inset', .09, .644, z, .050, .025, .023);
      }
    } else if (role === 'bishop') {
      ribs(3, .73, .198);
      around(3, (a) => solid('body', [[.025,.70],[.13,.72],[.176,.806],[.155,.897],[.04,1.026],[.086,.876]], .072, .023, a));
      gem('inset', 0, .87, 0, .105, .155, .105);
    } else if (role === 'rook') {
      ribs(5, .77, .298);
      around(5, (a) => solid('body', [[.162,.68],[.277,.70],[.269,.855],[.221,.951],[.183,.863]], .105, .026, a));
      for (const z of [-.226,.226]) gem('inset', 0, .61, z, .067, .095, .04);
    } else if (role === 'queen') {
      ribs(5, .76, .222);
      around(5, (a) => solid('body', [[.086,.77],[.188,.78],[.236,.897],[.204,1.077],[.157,.969],[.124,.951]], .067, .018, a));
      gem('inset', 0, .933, 0, .115, .134, .115);
    } else {
      ribs(4, .83, .237);
      solid('body', [[-.035,.86],[.035,.86],[.059,.958],[.166,.972],[.206,1.049],[.101,1.025],[.048,1.042],[0,1.155],[-.048,1.042],[-.101,1.025],[-.206,1.049],[-.166,.972],[-.059,.958]], .106, .019);
      gem('inset', 0, .982, .066, .063, .091, .04);
    }
  }

  return parts;
}

await fs.mkdir(out, { recursive: true });
for (const [faction, roles] of Object.entries(profiles)) {
  const palette = palettes[faction];
  for (const role of Object.keys(roles)) {
    const doc = new Document();
    const buffer = doc.createBuffer();
    const name = `${faction}_${role}`;
    const mesh = doc.createMesh(name);
    for (const [slot, geometries] of Object.entries(geometryFor(faction, role))) {
      if (!geometries.length) continue;
      const merged = mergeGeometries(geometries.map((g) => g.index ? g.toNonIndexed() : g));
      const tint = new THREE.Color(palette[slot]);
      const material = doc.createMaterial(`${faction}_${slot}`)
        .setBaseColorFactor([tint.r, tint.g, tint.b, 1])
        .setMetallicFactor(slot === 'inset' ? .32 : palette.metallic)
        .setRoughnessFactor(slot === 'inset' ? .28 : palette.roughness);
      if (slot === 'inset' && faction !== 'medieval') material.setEmissiveFactor(tint.clone().multiplyScalar(.33).toArray());
      const primitive = doc.createPrimitive().setMaterial(material);
      for (const [key, name] of [['position','POSITION'], ['normal','NORMAL'], ['uv','TEXCOORD_0']]) {
        primitive.setAttribute(name, doc.createAccessor().setBuffer(buffer)
          .setType(key === 'uv' ? 'VEC2' : 'VEC3').setArray(merged.getAttribute(key).array));
      }
      mesh.addPrimitive(primitive);
    }
    const node = doc.createNode(name).setMesh(mesh);
    doc.createScene(name).addChild(node);
    await io.write(new URL(`${name}.glb`, out).pathname, doc);
    console.log(`Exported ${name}`);
  }
}
