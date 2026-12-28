
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { gsap } from 'gsap';

/**
 * Interactive foam-wall GLB viewer.
 *
 * Required markup:
 *
 * <div class="interactive_media_sec">
 *   <div class="media_block">
 *     <canvas id="interactive-model"></canvas>
 *   </div>
 * </div>
 *
 * Optional:
 * .media__overlay elements with data-target="1", "2", "3"
 *
 * Usage:
 *
 * const wallViewer = interactiveModel();
 *
 * wallViewer.setFreeFormView(true);
 * wallViewer.setFreeFormView(false);
 *
 * Camera configuration:
 *
 * const wallViewer = interactiveModel({
 *   cameraAzimuth: 45,
 *   cameraElevation: 14.5,
 *   cameraDistanceMultiplier: 0.75,
 *
 *   hotspotZoomDistances: [2.65, 1.85, 1.85],
 *
 *   minPolarAngle: 48,
 *   maxPolarAngle: 112,
 * });
 */

export function interactiveModel(options = {}) {
  const {
    canvasSelector = '#interactive-model',
    sectionSelector = '.interactive_media_sec',
    modelUrl = './assets/models/foam_wall_interactive.glb?v=2',

    freeFormView = false,

    // Hotspot pulse
    pulseColor = 0x970721,
    pulseOpacity = 0.30,
    pulseDuration = 1.35,

    // Initial camera configuration
    cameraAzimuth = 55,
    cameraElevation = 24,
    cameraDistanceMultiplier = 0.62,

    // Individual hotspot zoom distances
    hotspotZoomDistances = [0.16, 0.9, 0.9],

    // Camera elevation per hotspot, to look down into the cavity
    hotspotElevations = [70, 40, 40],

    // Free-form camera restrictions
    minPolarAngle = 48,
    maxPolarAngle = 112,
  } = options;

  const section =
    document.querySelector(sectionSelector) || document;

  const canvas =
    section.querySelector(canvasSelector) ||
    document.querySelector(canvasSelector);

  if (!canvas) {
    console.error(
      `[interactiveMedia] Canvas not found: ${canvasSelector}`
    );

    return null;
  }

  const canvasHost = canvas.parentElement;

  // --------------------------------------------------
  // Responsive canvas
  // --------------------------------------------------

  if (canvasHost) {
    const hostStyle = window.getComputedStyle(canvasHost);

    if (hostStyle.position === 'static') {
      canvasHost.style.position = 'relative';
    }

    if (canvasHost.clientHeight < 2) {
      canvasHost.style.height = 'min(78vh, 760px)';
      canvasHost.style.minHeight = '420px';
    }
  }

  Object.assign(canvas.style, {
    display: 'block',
    width: '100%',
    height: '100%',
  });

  // --------------------------------------------------
  // Renderer
  // --------------------------------------------------

  const isMobile = window.matchMedia('(max-width: 767px)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile,
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  // --------------------------------------------------
  // Scene and camera
  // --------------------------------------------------

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    14,
    1,
    0.01,
    100
  );

  camera.up.set(0, 1, 0);

  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0xb8b0a0,
      1.45
    )
  );

  const keyLight = new THREE.DirectionalLight(
    0xffffff,
    2.0
  );

  keyLight.position.set(3.5, 5.0, 4.0);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(
    0xfff2d8,
    0.8
  );

  fillLight.position.set(-3.0, 2.0, 1.5);
  scene.add(fillLight);

  // --------------------------------------------------
  // Orbit controls
  // --------------------------------------------------

  const controls = new OrbitControls(
    camera,
    renderer.domElement
  );

  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;

  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = true;
  controls.screenSpacePanning = true;

  controls.minDistance = 1.25;
  controls.maxDistance = 9;

  controls.minPolarAngle =
    THREE.MathUtils.degToRad(minPolarAngle);

  controls.maxPolarAngle =
    THREE.MathUtils.degToRad(maxPolarAngle);

  // --------------------------------------------------
  // Raycasting
  // --------------------------------------------------

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const hotspots = [];
  const hitTargets = [];

  const listItems = [
    ...section.querySelectorAll('.interactive_content li'),
  ];

  const overlays = [
    ...section.querySelectorAll('.media__overlay'),
  ];

  const contentItems = listItems.map(
    (item) => item.querySelector('.text') || item
  );

  const listClickHandlers = [];

  // --------------------------------------------------
  // State
  // --------------------------------------------------

  let model = null;

  let modelCenter = new THREE.Vector3();
  let modelRadius = 1;

  let baseCameraPosition = new THREE.Vector3();
  let baseTarget = new THREE.Vector3();

  let activeIndex = -1;

  let freeFormEnabled = Boolean(freeFormView);

  let cameraAnimating = false;

  let loadFailed = false;
  let resizeObserver = null;
  let loadObserver = null;
  let renderObserver = null;
  let destroyed = false;

  // --------------------------------------------------
  // Hotspots
  // --------------------------------------------------

  function createHotspot(anchor, index) {
    const position = new THREE.Vector3();

    // Preserve the original GLB anchor position.
    anchor.getWorldPosition(position);

    const group = new THREE.Group();

    group.name = `Hotspot_Marker_${index + 1}`;
    group.position.copy(position);
    group.userData.index = index;

    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: pulseColor,
      transparent: true,
      opacity: pulseOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthTest: false,
    });

    const dotMaterial = new THREE.MeshBasicMaterial({
      color: pulseColor,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthTest: false,
    });

    // Expanding pulse.
    const pulse = new THREE.Mesh(
      new THREE.CircleGeometry(0.058, 48),
      pulseMaterial
    );

    // Solid center.
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.017, 32),
      dotMaterial
    );

    pulse.renderOrder = 20;
    dot.renderOrder = 21;

    group.add(pulse, dot);
    scene.add(group);

    hotspots.push(group);

    hitTargets.push(pulse, dot);

    // Pulse starts small.
    pulse.scale.setScalar(0.05);

    // Expand and restart.
    gsap.to(pulse.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: pulseDuration,
      repeat: -1,
      ease: 'power1.out',

      onRepeat: () => {
        pulse.scale.setScalar(0.05);
      },
    });

    // Fade out.
    gsap.fromTo(
      pulse.material,
      {
        opacity: pulseOpacity,
      },
      {
        opacity: 0,
        duration: pulseDuration,
        repeat: -1,
        ease: 'power1.out',

        onRepeat: () => {
          pulse.material.opacity = pulseOpacity;
        },
      }
    );
  }
  function updateHotspotScale() {
    hotspots.forEach((marker) => {
      const distance = camera.position.distanceTo(
        marker.position
      );

      const scale = distance / baseCameraPosition.distanceTo(
        baseTarget
      );

      marker.scale.setScalar(scale);
    });
  }
  // --------------------------------------------------
  // Hotspot visibility
  // --------------------------------------------------

  function setHotspotsVisibility(visible) {
    hotspots.forEach((marker) => {
      marker.visible = visible;
    });

    if (!visible) {
      canvas.style.cursor = 'default';
    }
  }

  // --------------------------------------------------
  // Content and overlays
  // --------------------------------------------------

  function setContentState(index) {
    contentItems.forEach((item, i) => {
      gsap.to(item, {
        opacity:
          index === -1
            ? 0.35
            : i === index
              ? 1
              : 0.35,

        duration: 0.25,
        overwrite: true,
      });
    });

    overlays.forEach((item) => {
      const target = Number(item.dataset.target) - 1;

      gsap.to(item, {
        opacity: target === index ? 1 : 0,
        duration: 0.25,
        overwrite: true,
      });

      item.style.pointerEvents = 'none';
    });
  }

  // --------------------------------------------------
  // Camera fitting
  // --------------------------------------------------

  function getFitDistance() {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);

    const aspect = width / height;

    const vFov = THREE.MathUtils.degToRad(
      camera.fov
    );

    const hFov =
      2 * Math.atan(
        Math.tan(vFov / 2) * aspect
      );

    const limitingFov = Math.min(vFov, hFov);

    return (
      modelRadius /
      Math.sin(limitingFov / 2)
    ) * cameraDistanceMultiplier;
  }

  function getInitialDirection(elevationDeg = cameraElevation) {
    const azimuth = THREE.MathUtils.degToRad(
      cameraAzimuth
    );

    const elevation = THREE.MathUtils.degToRad(
      elevationDeg
    );

    return new THREE.Vector3(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation)
    ).normalize();
  }

  function updateBaseCamera() {
    if (!model) return;

    const distance = getFitDistance();

    const direction = getInitialDirection();

    baseTarget.copy(modelCenter);

    baseCameraPosition
      .copy(modelCenter)
      .add(direction.multiplyScalar(distance));

    camera.position.copy(baseCameraPosition);

    controls.target.copy(baseTarget);

    camera.lookAt(baseTarget);

    controls.update();
  }

  // --------------------------------------------------
  // Responsive resizing
  // --------------------------------------------------

  function resize() {
    if (destroyed) return;

    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);

    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    if (
      model &&
      activeIndex === -1 &&
      !cameraAnimating
    ) {
      updateBaseCamera();
    }
  }

  // --------------------------------------------------
  // Camera animation
  // --------------------------------------------------

  function tweenCamera(
    position,
    target,
    duration = 0.9,
    onComplete
  ) {
    if (destroyed) return;

    cameraAnimating = true;

    controls.enabled = false;

    const state = { t: 0 };

    const fromPosition = camera.position.clone();
    const fromTarget = controls.target.clone();

    gsap.to(state, {
      t: 1,
      duration,
      ease: 'power3.inOut',
      overwrite: true,

      onUpdate: () => {
        camera.position.lerpVectors(
          fromPosition,
          position,
          state.t
        );

        controls.target.lerpVectors(
          fromTarget,
          target,
          state.t
        );

        camera.lookAt(controls.target);
      },

      onComplete: () => {
        if (destroyed) return;

        camera.position.copy(position);

        controls.target.copy(target);

        camera.lookAt(controls.target);

        cameraAnimating = false;

        controls.enabled =
          freeFormEnabled && activeIndex === -1;

        if (controls.enabled) {
          controls.update();
        }

        if (onComplete) onComplete();
      },
    });
  }

  // --------------------------------------------------
  // Activate hotspot
  // --------------------------------------------------

  function activate(index) {
    if (
      !model ||
      index < 0 ||
      index >= hotspots.length
    ) {
      return;
    }

    // Clicking the currently active hotspot resets.
    if (activeIndex === index) {
      reset();
      return;
    }

    activeIndex = index;

    setContentState(index);

    const hotspot = hotspots[index];

    const focus = hotspot.position.clone();

    const direction = getInitialDirection(hotspotElevations[index]);

    const zoomDistance =
      hotspotZoomDistances[index] || 2.1;

    const destination = focus
      .clone()
      .add(direction.multiplyScalar(zoomDistance));

    // Hide the close-up marker so it doesn't cover the foam.
    hotspots.forEach((marker, i) => {
      marker.visible = !(i === 0 && index === 0);
      marker.children[1].material.color.setHex(
        i === index ? 0x780018 : pulseColor
      );
    });

    tweenCamera(
      destination,
      focus,
      index === 0 ? 1.6 : 0.95
    );
  }

  // --------------------------------------------------
  // Reset camera
  // --------------------------------------------------

  function reset() {
    if (!model || activeIndex === -1) return;

    activeIndex = -1;

    setContentState(-1);

    hotspots.forEach((marker) => {
      marker.visible = true;
      marker.children[1].material.color.setHex(
        pulseColor
      );

      marker.children[0].material.opacity =
        pulseOpacity;
    });

    tweenCamera(
      baseCameraPosition.clone(),
      baseTarget.clone(),
      0.75
    );
  }

  // --------------------------------------------------
  // Get visible hotspot targets
  // --------------------------------------------------

  function getVisibleHotspotTargets() {
    return hitTargets.filter(
      (target) =>
        target.visible &&
        target.parent?.visible
    );
  }

  // --------------------------------------------------
  // Hotspot hover pointer
  // --------------------------------------------------

  function onCanvasPointerMove(event) {
    if (!model || loadFailed) {
      canvas.style.cursor = 'default';
      return;
    }

    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    pointer.x =
      ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y =
      -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const intersections = raycaster.intersectObjects(
      getVisibleHotspotTargets(),
      false
    );

    if (intersections.length) {
      canvas.style.cursor = 'pointer';
      return;
    }

    canvas.style.cursor =
      freeFormEnabled && activeIndex === -1
        ? 'grab'
        : 'default';
  }

  // --------------------------------------------------
  // Optional free-form 3D view
  // --------------------------------------------------

  function setFreeFormView(enabled = true) {
    freeFormEnabled = Boolean(enabled);

    controls.enabled =
      freeFormEnabled &&
      activeIndex === -1 &&
      !cameraAnimating;

    controls.enableRotate = freeFormEnabled;
    controls.enableZoom = freeFormEnabled;
    controls.enablePan = freeFormEnabled;

    // OrbitControls sets touch-action: none on the canvas, which blocks
    // page scrolling on touch even while the controls are disabled.
    canvas.style.touchAction = freeFormEnabled ? 'none' : '';

    if (freeFormEnabled) {
      controls.minDistance = Math.max(
        modelRadius * 0.9,
        1.15
      );

      controls.maxDistance = Math.max(
        modelRadius * 7,
        7
      );

      controls.minPolarAngle =
        THREE.MathUtils.degToRad(minPolarAngle);

      controls.maxPolarAngle =
        THREE.MathUtils.degToRad(maxPolarAngle);

      controls.update();
    }

    return freeFormEnabled;
  }

  // --------------------------------------------------
  // Canvas hotspot click
  // --------------------------------------------------

  function onCanvasClick(event) {
    if (!model || loadFailed) return;

    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    pointer.x =
      ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y =
      -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    // Check hotspots even when zoomed in.
    const intersections = raycaster.intersectObjects(
      getVisibleHotspotTargets(),
      false
    );

    if (intersections.length) {
      const index =
        intersections[0].object.parent.userData.index;

      activate(index);

      return;
    }

    // Clicking empty space while zoomed resets.
    if (activeIndex !== -1) {
      reset();
    }
  }

  // --------------------------------------------------
  // Outside click
  // --------------------------------------------------

function onOutsideClick(event) {
  if (activeIndex === -1) return;

  // Ignore clicks on the canvas (hotspot interactions are handled separately).
  if (canvas.contains(event.target)) return;

  // Ignore clicks on associated titles.
  const clickedTitle = listItems.some((item) =>
    item.contains(event.target)
  );

  if (clickedTitle) return;

  // Reset when clicking anywhere else.
  reset();
}
  // --------------------------------------------------
  // Content click
  // --------------------------------------------------

  listItems.forEach((item, index) => {
    const handler = () => activate(index);

    listClickHandlers.push(handler);

    item.addEventListener('click', handler);

    item.style.cursor = 'pointer';
  });

  canvas.addEventListener('click', onCanvasClick);

  canvas.addEventListener(
    'pointermove',
    onCanvasPointerMove
  );

  document.addEventListener(
    'click',
    onOutsideClick
  );

  setContentState(-1);

  // --------------------------------------------------
  // Load GLB
  // --------------------------------------------------

  const loadModel = () => loader.load(
    modelUrl,

    (gltf) => {
      if (destroyed) return;

      model = gltf.scene;

      scene.add(model);

      const modelBounds = new THREE.Box3().setFromObject(
        model
      );

      modelCenter = modelBounds.getCenter(
        new THREE.Vector3()
      );

      modelRadius = modelBounds.getBoundingSphere(
        new THREE.Sphere()
      ).radius;

      // Read hotspot anchors from GLB.
      for (let i = 0; i < 3; i++) {
        const anchor = model.getObjectByName(
          `Hotspot_${i + 1}`
        );

        if (!anchor) {
          console.warn(
            `[interactiveMedia] Hotspot_${i + 1} is missing from the GLB.`
          );

          continue;
        }

        createHotspot(anchor, i);
      }

      if (hotspots.length !== 3) {
        console.warn(
          `[interactiveMedia] Expected 3 hotspot anchors; found ${hotspots.length}.`
        );
      }

      updateBaseCamera();

      resize();

      setFreeFormView(freeFormEnabled);

      console.info(
        '[interactiveMedia] GLB loaded:',
        modelUrl
      );
    },

    (progress) => {
      if (progress.total) {
        canvas.dispatchEvent(
          new CustomEvent('modelprogress', {
            detail: {
              loaded: progress.loaded,
              total: progress.total,
            },
          })
        );
      }
    },

    (error) => {
      if (destroyed) return;

      loadFailed = true;

      console.error(
        `[interactiveMedia] Failed to load GLB: ${modelUrl}`,
        error
      );

      canvas.dispatchEvent(
        new CustomEvent('modelloaderror', {
          detail: error,
        })
      );
    }
  );

  // Download and parse only when the section is about one screen away.
  loadObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;

      loadObserver.disconnect();
      loadModel();
    },
    { rootMargin: '100% 0px' }
  );

  loadObserver.observe(canvas);

  // --------------------------------------------------
  // Resize observer
  // --------------------------------------------------

  resizeObserver = new ResizeObserver(resize);

  if (canvasHost) {
    resizeObserver.observe(canvasHost);
  }

  resizeObserver.observe(canvas);

  // --------------------------------------------------
  // Render loop
  // --------------------------------------------------

  const render = () => {
    if (destroyed) return;

    if (
      freeFormEnabled &&
      activeIndex === -1 &&
      !cameraAnimating
    ) {
      controls.update();
    }

    // Keep hotspots facing the camera at a consistent screen size.
  hotspots.forEach((marker) => {
    marker.quaternion.copy(camera.quaternion);

    const distance = camera.position.distanceTo(
      marker.position
    );

    const baseDistance = baseCameraPosition.distanceTo(
      baseTarget
    );

    const scale = distance / baseDistance;

    marker.scale.setScalar(scale);
  });

  renderer.render(scene, camera);
  };

  // Render only while the canvas is on screen.
  renderObserver = new IntersectionObserver(([entry]) => {
    renderer.setAnimationLoop(entry.isIntersecting ? render : null);
  });

  renderObserver.observe(canvas);

  // --------------------------------------------------
  // Cleanup
  // --------------------------------------------------

  function destroy() {
    if (destroyed) return;

    destroyed = true;

    renderer.setAnimationLoop(null);

    resizeObserver?.disconnect();
    loadObserver?.disconnect();
    renderObserver?.disconnect();

    canvas.removeEventListener(
      'click',
      onCanvasClick
    );

    canvas.removeEventListener(
      'pointermove',
      onCanvasPointerMove
    );

    document.removeEventListener(
      'click',
      onOutsideClick
    );

    listItems.forEach((item, index) => {
      item.removeEventListener(
        'click',
        listClickHandlers[index]
      );
    });

    // Stop and dispose hotspot animations.
    hotspots.forEach((marker) => {
      marker.children.forEach((child) => {
        gsap.killTweensOf(child.material);
        gsap.killTweensOf(child.scale);

        child.geometry.dispose();
        child.material.dispose();
      });

      scene.remove(marker);
    });

    // Dispose model resources.
    if (model) {
      model.traverse((object) => {
        if (!object.isMesh) return;

        object.geometry?.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material?.map?.dispose();
          material?.dispose();
        });
      });

      scene.remove(model);
    }

    controls.dispose();

    renderer.dispose();
  }

  // Initial free-form state.
  setFreeFormView(freeFormEnabled);

  return {
    setFreeFormView,
    activate,
    reset,
    destroy,

    get activeIndex() {
      return activeIndex;
    },

    get loaded() {
      return Boolean(model) && !loadFailed;
    },
  };
}
