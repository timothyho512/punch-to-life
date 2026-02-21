import { useRef, useImperativeHandle, forwardRef, useEffect } from "react";
import * as THREE from "three";
import type { WorldPackage, SceneDelta } from "@/lib/types";

export interface SparkViewerHandle {
  loadWorldPackage: (pkg: WorldPackage) => void;
  applySceneDelta: (delta: SceneDelta) => void;
  setPaused: (paused: boolean) => void;
}

interface Props {
  isPaused: boolean;
  imageUrl?: string;
}

// Default demo equirectangular image (a free HDRI)
const DEFAULT_PANO = "/demo-pano.jpg";

export const SparkViewer = forwardRef<SparkViewerHandle, Props>(
  ({ isPaused, imageUrl }, ref) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);
    const previousMouse = useRef({ x: 0, y: 0 });
    const lon = useRef(0);
    const lat = useRef(0);
    const pausedRef = useRef(isPaused);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

    pausedRef.current = isPaused;

    const panoUrl = imageUrl || DEFAULT_PANO;

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth;
      const height = container.clientHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1100);
      cameraRef.current = camera;
      const target = new THREE.Vector3(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      // Inverted sphere for equirectangular panorama
      const geometry = new THREE.SphereGeometry(500, 60, 40);
      geometry.scale(-1, 1, 1);

      const textureLoader = new THREE.TextureLoader();
      textureLoader.crossOrigin = "anonymous";

      const texture = textureLoader.load(panoUrl, () => {
        console.log("[SparkViewer] Panorama texture loaded");
      });
      texture.colorSpace = THREE.SRGBColorSpace;

      const material = new THREE.MeshBasicMaterial({ map: texture });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      let animationId: number;
      const animate = () => {
        animationId = requestAnimationFrame(animate);
        // Auto-rotate when not dragging and not paused
        if (!isDragging.current && !pausedRef.current) {
          lon.current += 0.03;
        }

        const phi = THREE.MathUtils.degToRad(90 - lat.current);
        const theta = THREE.MathUtils.degToRad(lon.current);
        target.x = 500 * Math.sin(phi) * Math.cos(theta);
        target.y = 500 * Math.cos(phi);
        target.z = 500 * Math.sin(phi) * Math.sin(theta);
        camera.lookAt(target);
        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      // Pointer interaction
      const getClientPos = (e: MouseEvent | TouchEvent) => {
        if ("touches" in e && e.touches.length > 0) {
          return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
        if ("clientX" in e) {
          return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
        }
        return { x: 0, y: 0 };
      };

      const onPointerDown = (e: MouseEvent | TouchEvent) => {
        isDragging.current = true;
        previousMouse.current = getClientPos(e);
      };
      const onPointerMove = (e: MouseEvent | TouchEvent) => {
        if (!isDragging.current) return;
        const pos = getClientPos(e);
        lon.current -= (pos.x - previousMouse.current.x) * 0.15;
        lat.current += (pos.y - previousMouse.current.y) * 0.15;
        lat.current = Math.max(-85, Math.min(85, lat.current));
        previousMouse.current = pos;
      };
      const onPointerUp = () => {
        isDragging.current = false;
      };
      const onWheel = (e: WheelEvent) => {
        camera.fov = Math.max(30, Math.min(100, camera.fov + e.deltaY * 0.05));
        camera.updateProjectionMatrix();
      };

      const el = container;
      el.addEventListener("mousedown", onPointerDown as EventListener);
      el.addEventListener("mousemove", onPointerMove as EventListener);
      el.addEventListener("mouseup", onPointerUp);
      el.addEventListener("mouseleave", onPointerUp);
      el.addEventListener("touchstart", onPointerDown as EventListener);
      el.addEventListener("touchmove", onPointerMove as EventListener);
      el.addEventListener("touchend", onPointerUp);
      el.addEventListener("wheel", onWheel);

      return () => {
        cancelAnimationFrame(animationId);
        window.removeEventListener("resize", onResize);
        el.removeEventListener("mousedown", onPointerDown as EventListener);
        el.removeEventListener("mousemove", onPointerMove as EventListener);
        el.removeEventListener("mouseup", onPointerUp);
        el.removeEventListener("mouseleave", onPointerUp);
        el.removeEventListener("touchstart", onPointerDown as EventListener);
        el.removeEventListener("touchmove", onPointerMove as EventListener);
        el.removeEventListener("touchend", onPointerUp);
        el.removeEventListener("wheel", onWheel);
        renderer.dispose();
        geometry.dispose();
        material.dispose();
        texture.dispose();
        if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
      };
    }, [panoUrl]);

    useImperativeHandle(ref, () => ({
      loadWorldPackage(pkg: WorldPackage) {
        console.log("[SparkViewer] Loading world package:", pkg.title);
      },
      applySceneDelta(delta: SceneDelta) {
        console.log("[SparkViewer] Applying scene delta:", delta);
      },
      setPaused(paused: boolean) {
        pausedRef.current = paused;
      },
    }));

    return (
      <div className="w-full h-full overflow-hidden rounded-xl">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />
      </div>
    );
  }
);

SparkViewer.displayName = "SparkViewer";
