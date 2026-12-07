<<<<<<< HEAD
import {
  BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';

export type DiplomaticGlobeFrame = {
  x: number;
  y: number;
  scale: number;
  globeOpacity: number;
  orbitOpacity: number;
  rotation: number;
  hover: number;
  pointerTiltX: number;
  pointerTiltY: number;
};

const CONTINENT_OUTLINES: Array<Array<[number, number]>> = [
  [
    [72, -155], [65, -139], [58, -128], [52, -124], [48, -125],
    [42, -119], [34, -117], [28, -110], [22, -105], [18, -97],
    [20, -90], [17, -86], [10, -83], [8, -78], [17, -75],
    [25, -80], [31, -81], [34, -76], [40, -74], [45, -67],
    [51, -58], [58, -63], [63, -69], [68, -82], [72, -100],
    [74, -125], [72, -155],
  ],
  [
    [12, -81], [7, -77], [0, -79], [-8, -78], [-16, -74],
    [-23, -70], [-32, -71], [-42, -73], [-54, -68], [-56, -62],
    [-50, -57], [-42, -63], [-34, -54], [-25, -49], [-16, -39],
    [-7, -35], [0, -50], [6, -60], [10, -68], [12, -81],
  ],
  [
    [36, -17], [33, -7], [36, 10], [32, 24], [29, 34],
    [19, 40], [12, 44], [4, 42], [-3, 40], [-12, 43],
    [-18, 36], [-27, 32], [-34, 24], [-34, 18], [-29, 15],
    [-22, 14], [-15, 12], [-5, 10], [4, 7], [12, 2],
    [20, -5], [28, -10], [36, -17],
  ],
  [
    [70, -10], [72, 10], [68, 28], [64, 42], [60, 55],
    [56, 70], [52, 83], [48, 96], [42, 110], [37, 122],
    [31, 128], [23, 122], [17, 112], [10, 106], [5, 98],
    [8, 88], [18, 80], [22, 69], [28, 57], [34, 47],
    [40, 35], [45, 28], [48, 18], [55, 12], [59, 5],
    [62, -4], [70, -10],
  ],
  [
    [10, 43], [14, 51], [20, 58], [25, 68], [30, 78],
    [28, 88], [22, 91], [16, 84], [10, 78], [5, 73],
    [1, 67], [5, 59], [10, 52], [10, 43],
  ],
  [
    [-11, 112], [-18, 114], [-24, 119], [-33, 124], [-38, 135],
    [-36, 147], [-31, 153], [-24, 151], [-18, 145], [-14, 136],
    [-11, 126], [-11, 112],
  ],
];

export function createDiplomaticGlobe(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2');
  if (!context) return null;

  const scene = new Scene();
  const camera = new OrthographicCamera(-4, 4, 2.25, -2.25, 0.1, 30);
  camera.position.z = 10;

  let renderer: WebGLRenderer | null = null;
  try {
    renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = SRGBColorSpace;

    scene.add(new HemisphereLight(0xdcebf1, 0x071d33, 0.4));
    const keyLight = new DirectionalLight(0xc5a052, 0.52);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);

    const globe = new Group();
    scene.add(globe);

    const globeSurface = new MeshStandardMaterial({
      color: 0x071d33,
      roughness: 0.94,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    globe.add(new Mesh(new SphereGeometry(1, 48, 36), globeSurface));

    const gridMaterial = new LineBasicMaterial({
      color: 0xc5a052,
      transparent: true,
      opacity: 0.12,
    });
    const landMaterial = new LineBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.14,
    });

    const addLoop = (
      points: Vector3[],
      material: LineBasicMaterial,
    ) => {
      globe.add(new LineLoop(new BufferGeometry().setFromPoints(points), material));
    };

    for (let latitude = -75; latitude <= 75; latitude += 15) {
      const angle = MathUtils.degToRad(latitude);
      const points = Array.from({ length: 97 }, (_, index) => {
        const longitude = (index / 96) * Math.PI * 2;
        return new Vector3(
          1.006 * Math.cos(angle) * Math.cos(longitude),
          1.006 * Math.sin(angle),
          1.006 * Math.cos(angle) * Math.sin(longitude),
        );
      });
      addLoop(points, gridMaterial);
    }

    for (let longitude = 0; longitude < 180; longitude += 15) {
      const meridian = MathUtils.degToRad(longitude);
      const points = Array.from({ length: 97 }, (_, index) => {
        const angle = (index / 96) * Math.PI * 2;
        return new Vector3(
          1.006 * Math.sin(angle) * Math.cos(meridian),
          1.006 * Math.cos(angle),
          1.006 * Math.sin(angle) * Math.sin(meridian),
        );
      });
      addLoop(points, gridMaterial);
    }

    const project = (latitude: number, longitude: number) => {
      const lat = MathUtils.degToRad(latitude);
      const lon = MathUtils.degToRad(longitude);
      const radius = 1.012;
      return new Vector3(
        radius * Math.cos(lat) * Math.cos(lon),
        radius * Math.sin(lat),
        radius * Math.cos(lat) * Math.sin(lon),
      );
    };

    CONTINENT_OUTLINES.forEach((outline) => {
      addLoop(
        outline.map(([latitude, longitude]) => project(latitude, longitude)),
        landMaterial,
      );
    });

    const markerMaterial = new MeshBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.35,
    });
    [[51.5, 0], [28.6, 77.2], [40.7, -74], [-1.3, 36.8]].forEach(
      ([latitude, longitude]) => {
        const marker = new Mesh(
          new SphereGeometry(0.009, 8, 8),
          markerMaterial,
        );
        marker.position.copy(project(latitude, longitude));
        globe.add(marker);
      },
    );

    const orbits = new Group();
    globe.add(orbits);
    const orbitMaterial = new MeshBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.13,
    });
    const orbitOne = new Mesh(
      new TorusGeometry(1.28, 0.004, 8, 120),
      orbitMaterial,
    );
    orbitOne.rotation.set(0.94, 0.28, -0.3);
    orbits.add(orbitOne);
    const orbitTwo = new Mesh(
      new TorusGeometry(1.38, 0.003, 8, 120),
      orbitMaterial,
    );
    orbitTwo.rotation.set(1.55, -0.6, 0.52);
    orbits.add(orbitTwo);

    const resize = () => {
      if (!renderer) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      const aspect = width / Math.max(height, 1);
      const halfHeight = 2.25;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
    };

    let hover = 0;
    let pointerTiltX = 0;
    let pointerTiltY = 0;
    const render = (frame: DiplomaticGlobeFrame, time: number) => {
      if (!renderer) return;
      hover += (frame.hover - hover) * 0.085;
      pointerTiltX += (frame.pointerTiltX - pointerTiltX) * 0.12;
      pointerTiltY += (frame.pointerTiltY - pointerTiltY) * 0.12;
      const cameraWidth = camera.right - camera.left;
      const cameraHeight = camera.top - camera.bottom;
      globe.position.set(
        camera.left + cameraWidth * frame.x + pointerTiltX * 0.035,
        camera.top - cameraHeight * frame.y - pointerTiltY * 0.025,
        0,
      );
      globe.scale.setScalar(frame.scale);
      globe.rotation.x =
        pointerTiltY * 0.08 + Math.sin(time * 0.003) * 0.018 * hover;
      globe.rotation.y =
        frame.rotation +
        time * 0.000018 +
        pointerTiltX * 0.13 +
        Math.sin(time * 0.0024) * 0.035 * hover;
      globe.rotation.z =
        pointerTiltX * 0.028 + Math.sin(time * 0.0038) * 0.016 * hover;
      orbits.rotation.z =
        Math.sin(time * 0.00008) * 0.025 + Math.sin(time * 0.004) * 0.055 * hover;
      globeSurface.opacity = 0.38 * frame.globeOpacity;
      gridMaterial.opacity = 0.12 * frame.globeOpacity;
      landMaterial.opacity = 0.14 * frame.globeOpacity;
      markerMaterial.opacity = 0.35 * frame.globeOpacity;
      orbitMaterial.opacity = 0.13 * frame.orbitOpacity;
      renderer.render(scene, camera);
    };

    const dispose = () => {
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineLoop) {
          object.geometry.dispose();
          const materials: Material[] = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer?.dispose();
      renderer = null;
    };

    resize();
    return { resize, render, dispose };
  } catch (error) {
    scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof LineLoop) {
        object.geometry.dispose();
        const materials: Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    renderer?.dispose();
    throw error;
  }
}
=======
import {
  BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';

export type DiplomaticGlobeFrame = {
  x: number;
  y: number;
  scale: number;
  globeOpacity: number;
  orbitOpacity: number;
  rotation: number;
  hover: number;
  pointerTiltX: number;
  pointerTiltY: number;
};

const CONTINENT_OUTLINES: Array<Array<[number, number]>> = [
  [
    [72, -155], [65, -139], [58, -128], [52, -124], [48, -125],
    [42, -119], [34, -117], [28, -110], [22, -105], [18, -97],
    [20, -90], [17, -86], [10, -83], [8, -78], [17, -75],
    [25, -80], [31, -81], [34, -76], [40, -74], [45, -67],
    [51, -58], [58, -63], [63, -69], [68, -82], [72, -100],
    [74, -125], [72, -155],
  ],
  [
    [12, -81], [7, -77], [0, -79], [-8, -78], [-16, -74],
    [-23, -70], [-32, -71], [-42, -73], [-54, -68], [-56, -62],
    [-50, -57], [-42, -63], [-34, -54], [-25, -49], [-16, -39],
    [-7, -35], [0, -50], [6, -60], [10, -68], [12, -81],
  ],
  [
    [36, -17], [33, -7], [36, 10], [32, 24], [29, 34],
    [19, 40], [12, 44], [4, 42], [-3, 40], [-12, 43],
    [-18, 36], [-27, 32], [-34, 24], [-34, 18], [-29, 15],
    [-22, 14], [-15, 12], [-5, 10], [4, 7], [12, 2],
    [20, -5], [28, -10], [36, -17],
  ],
  [
    [70, -10], [72, 10], [68, 28], [64, 42], [60, 55],
    [56, 70], [52, 83], [48, 96], [42, 110], [37, 122],
    [31, 128], [23, 122], [17, 112], [10, 106], [5, 98],
    [8, 88], [18, 80], [22, 69], [28, 57], [34, 47],
    [40, 35], [45, 28], [48, 18], [55, 12], [59, 5],
    [62, -4], [70, -10],
  ],
  [
    [10, 43], [14, 51], [20, 58], [25, 68], [30, 78],
    [28, 88], [22, 91], [16, 84], [10, 78], [5, 73],
    [1, 67], [5, 59], [10, 52], [10, 43],
  ],
  [
    [-11, 112], [-18, 114], [-24, 119], [-33, 124], [-38, 135],
    [-36, 147], [-31, 153], [-24, 151], [-18, 145], [-14, 136],
    [-11, 126], [-11, 112],
  ],
];

export function createDiplomaticGlobe(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2');
  if (!context) return null;

  const scene = new Scene();
  const camera = new OrthographicCamera(-4, 4, 2.25, -2.25, 0.1, 30);
  camera.position.z = 10;

  let renderer: WebGLRenderer | null = null;
  try {
    renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = SRGBColorSpace;

    scene.add(new HemisphereLight(0xdcebf1, 0x071d33, 0.4));
    const keyLight = new DirectionalLight(0xc5a052, 0.52);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);

    const globe = new Group();
    scene.add(globe);

    const globeSurface = new MeshStandardMaterial({
      color: 0x071d33,
      roughness: 0.94,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    globe.add(new Mesh(new SphereGeometry(1, 48, 36), globeSurface));

    const gridMaterial = new LineBasicMaterial({
      color: 0xc5a052,
      transparent: true,
      opacity: 0.12,
    });
    const landMaterial = new LineBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.14,
    });

    const addLoop = (
      points: Vector3[],
      material: LineBasicMaterial,
    ) => {
      globe.add(new LineLoop(new BufferGeometry().setFromPoints(points), material));
    };

    for (let latitude = -75; latitude <= 75; latitude += 15) {
      const angle = MathUtils.degToRad(latitude);
      const points = Array.from({ length: 97 }, (_, index) => {
        const longitude = (index / 96) * Math.PI * 2;
        return new Vector3(
          1.006 * Math.cos(angle) * Math.cos(longitude),
          1.006 * Math.sin(angle),
          1.006 * Math.cos(angle) * Math.sin(longitude),
        );
      });
      addLoop(points, gridMaterial);
    }

    for (let longitude = 0; longitude < 180; longitude += 15) {
      const meridian = MathUtils.degToRad(longitude);
      const points = Array.from({ length: 97 }, (_, index) => {
        const angle = (index / 96) * Math.PI * 2;
        return new Vector3(
          1.006 * Math.sin(angle) * Math.cos(meridian),
          1.006 * Math.cos(angle),
          1.006 * Math.sin(angle) * Math.sin(meridian),
        );
      });
      addLoop(points, gridMaterial);
    }

    const project = (latitude: number, longitude: number) => {
      const lat = MathUtils.degToRad(latitude);
      const lon = MathUtils.degToRad(longitude);
      const radius = 1.012;
      return new Vector3(
        radius * Math.cos(lat) * Math.cos(lon),
        radius * Math.sin(lat),
        radius * Math.cos(lat) * Math.sin(lon),
      );
    };

    CONTINENT_OUTLINES.forEach((outline) => {
      addLoop(
        outline.map(([latitude, longitude]) => project(latitude, longitude)),
        landMaterial,
      );
    });

    const markerMaterial = new MeshBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.35,
    });
    [[51.5, 0], [28.6, 77.2], [40.7, -74], [-1.3, 36.8]].forEach(
      ([latitude, longitude]) => {
        const marker = new Mesh(
          new SphereGeometry(0.009, 8, 8),
          markerMaterial,
        );
        marker.position.copy(project(latitude, longitude));
        globe.add(marker);
      },
    );

    const orbits = new Group();
    globe.add(orbits);
    const orbitMaterial = new MeshBasicMaterial({
      color: 0xb69b66,
      transparent: true,
      opacity: 0.13,
    });
    const orbitOne = new Mesh(
      new TorusGeometry(1.28, 0.004, 8, 120),
      orbitMaterial,
    );
    orbitOne.rotation.set(0.94, 0.28, -0.3);
    orbits.add(orbitOne);
    const orbitTwo = new Mesh(
      new TorusGeometry(1.38, 0.003, 8, 120),
      orbitMaterial,
    );
    orbitTwo.rotation.set(1.55, -0.6, 0.52);
    orbits.add(orbitTwo);

    const resize = () => {
      if (!renderer) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      const aspect = width / Math.max(height, 1);
      const halfHeight = 2.25;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
    };

    let hover = 0;
    let pointerTiltX = 0;
    let pointerTiltY = 0;
    const render = (frame: DiplomaticGlobeFrame, time: number) => {
      if (!renderer) return;
      hover += (frame.hover - hover) * 0.085;
      pointerTiltX += (frame.pointerTiltX - pointerTiltX) * 0.12;
      pointerTiltY += (frame.pointerTiltY - pointerTiltY) * 0.12;
      const cameraWidth = camera.right - camera.left;
      const cameraHeight = camera.top - camera.bottom;
      globe.position.set(
        camera.left + cameraWidth * frame.x + pointerTiltX * 0.035,
        camera.top - cameraHeight * frame.y - pointerTiltY * 0.025,
        0,
      );
      globe.scale.setScalar(frame.scale);
      globe.rotation.x =
        pointerTiltY * 0.08 + Math.sin(time * 0.003) * 0.018 * hover;
      globe.rotation.y =
        frame.rotation +
        time * 0.000018 +
        pointerTiltX * 0.13 +
        Math.sin(time * 0.0024) * 0.035 * hover;
      globe.rotation.z =
        pointerTiltX * 0.028 + Math.sin(time * 0.0038) * 0.016 * hover;
      orbits.rotation.z =
        Math.sin(time * 0.00008) * 0.025 + Math.sin(time * 0.004) * 0.055 * hover;
      globeSurface.opacity = 0.38 * frame.globeOpacity;
      gridMaterial.opacity = 0.12 * frame.globeOpacity;
      landMaterial.opacity = 0.14 * frame.globeOpacity;
      markerMaterial.opacity = 0.35 * frame.globeOpacity;
      orbitMaterial.opacity = 0.13 * frame.orbitOpacity;
      renderer.render(scene, camera);
    };

    const dispose = () => {
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineLoop) {
          object.geometry.dispose();
          const materials: Material[] = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer?.dispose();
      renderer = null;
    };

    resize();
    return { resize, render, dispose };
  } catch (error) {
    scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof LineLoop) {
        object.geometry.dispose();
        const materials: Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    renderer?.dispose();
    throw error;
  }
}
>>>>>>> b9e407e1765b42bcd62eaea8b310db9c502280e9
