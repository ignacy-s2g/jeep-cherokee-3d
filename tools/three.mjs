// Z tego pliku powstaje app/vendor/three.js. Jest w nim tylko to, czego używa scena.
// W pustym katalogu: npm i three@0.187.0 esbuild, skopiuj tam ten plik, a potem:
// npx esbuild three.mjs --bundle --format=esm --minify --target=safari16 --legal-comments=none \
//   --banner:js="/* three.js 0.187.0, licencja MIT, https://github.com/mrdoob/three.js (LICENSE-three.txt). Zawiera GLTFLoader. */" --outfile=three.js
export {
  BackSide, Box3, CircleGeometry, Color, DirectionalLight, DoubleSide, GreaterDepth, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  NeutralToneMapping, NotEqualStencilFunc, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Raycaster, ReplaceStencilOp, Scene,
  ShaderMaterial, SphereGeometry, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three';
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
