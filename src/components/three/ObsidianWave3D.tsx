import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const waveVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vElevation;
  varying vec2 vUv;

  float surfaceHeight(vec2 p, float t, float scroll, vec2 pointer) {
    float waveA = sin(p.x * 0.48 + t * 0.52 + scroll * 2.2) * cos(p.y * 0.42 - t * 0.36) * 0.85;
    float waveB = sin((p.x * 0.72 - p.y * 0.56) + t * 0.38) * 0.42;
    float waveC = cos(length(p * 0.44 - vec2(scroll * 0.6, 0.0)) - t * 0.65) * 0.34;

    vec2 pointerWorld = vec2(pointer.x * 5.2, pointer.y * 3.4);
    float dist = length(p - pointerWorld);
    float ripple = exp(-dist * 0.32) * 0.48 * (0.65 + 0.35 * sin(dist * 1.4 - t * 2.1));

    return waveA + waveB + waveC + ripple;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    float eps = 0.08;
    float h = surfaceHeight(pos.xy, uTime, uScroll, uPointer);
    float hx = surfaceHeight(pos.xy + vec2(eps, 0.0), uTime, uScroll, uPointer);
    float hy = surfaceHeight(pos.xy + vec2(0.0, eps), uTime, uScroll, uPointer);

    pos.z += h;
    vec3 tangentX = normalize(vec3(eps, 0.0, hx - h));
    vec3 tangentY = normalize(vec3(0.0, eps, hy - h));
    vec3 computedNormal = normalize(cross(tangentX, tangentY));

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vNormal = normalize(normalMatrix * computedNormal);
    vViewPos = -mvPosition.xyz;
    vElevation = h;

    gl_Position = projectionMatrix * mvPosition;
  }
`

const waveFragmentShader = /* glsl */ `
  uniform float uScroll;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPos);

    // Three-point studio softbox lighting
    vec3 keyDir = normalize(vec3(0.35, 0.72, 0.6));
    vec3 rimDir = normalize(vec3(-0.6, 0.45, -0.45));

    float diffuse = max(dot(normal, keyDir), 0.0);
    vec3 halfVec = normalize(keyDir + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 42.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.4);
    float rim = max(dot(normal, rimDir), 0.0);

    vec3 bg = vec3(0.031, 0.035, 0.047);
    vec3 slate = vec3(0.082, 0.09, 0.118);
    vec3 silver = vec3(0.84, 0.86, 0.91);
    vec3 ember = vec3(0.85, 0.42, 0.22);

    float ridge = smoothstep(-0.4, 1.15, vElevation);
    vec3 color = mix(bg, slate, diffuse * 0.85 + ridge * 0.35);
    color += silver * spec * 0.42;
    color += silver * fresnel * 0.26;
    color += ember * pow(fresnel, 1.8) * rim * 0.22;

    // Smooth edge fade into #08090c background
    vec2 edge = smoothstep(0.0, 0.22, vUv) * (1.0 - smoothstep(0.78, 1.0, vUv));
    float mask = edge.x * edge.y;

    // Gently lower intensity below hero so lower sections remain calm & crisp
    float scrollDim = 1.0 - smoothstep(0.08, 0.36, uScroll) * 0.45;

    gl_FragColor = vec4(mix(bg, color, mask * scrollDim), 1.0);
  }
`

export function ObsidianWave3D({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
    renderer.setPixelRatio(dpr)
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setClearColor('#08090c', 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60)
    camera.position.set(0, 3.2, 6.4)
    camera.lookAt(0, -0.4, 0)

    const isMobile = window.innerWidth < 768
    const segX = isMobile ? 120 : 200
    const segY = isMobile ? 90 : 150
    const planeGeo = new THREE.PlaneGeometry(24, 18, segX, segY)
    const planeMat = new THREE.ShaderMaterial({
      vertexShader: waveVertexShader,
      fragmentShader: waveFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
    })

    const waveMesh = new THREE.Mesh(planeGeo, planeMat)
    waveMesh.rotation.x = -Math.PI * 0.42
    waveMesh.position.set(0, -1.25, -0.6)
    scene.add(waveMesh)

    const pointerTarget = new THREE.Vector2(0, 0)
    const pointerSmooth = new THREE.Vector2(0, 0)
    let scrollTarget = 0
    let scrollSmooth = 0
    let rafId: number | null = null
    let elapsed = 0
    let lastNow = performance.now()

    const updateScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      scrollTarget = Math.min(Math.max(window.scrollY / maxScroll, 0), 1)
    }

    const handlePointerMove = (event: PointerEvent) => {
      pointerTarget.x = (event.clientX / window.innerWidth) * 2 - 1
      pointerTarget.y = -((event.clientY / window.innerHeight) * 2 - 1)
    }

    const handleResize = () => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2.5)
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(nextDpr)
      renderer.setSize(window.innerWidth, window.innerHeight)
      updateScroll()
    }

    const renderFrame = (now: number) => {
      const delta = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      if (!reducedMotion) {
        elapsed += delta
      }

      pointerSmooth.lerp(pointerTarget, 0.05)
      scrollSmooth += (scrollTarget - scrollSmooth) * 0.07

      planeMat.uniforms.uTime.value = elapsed
      planeMat.uniforms.uScroll.value = scrollSmooth
      planeMat.uniforms.uPointer.value.copy(pointerSmooth)

      // Subtle camera drift synced to pointer & scroll
      camera.position.x += (pointerSmooth.x * 0.35 - camera.position.x) * 0.04
      camera.position.y += (3.2 - scrollSmooth * 0.8 + pointerSmooth.y * 0.18 - camera.position.y) * 0.04
      camera.position.z += (6.4 - scrollSmooth * 0.9 - camera.position.z) * 0.04
      camera.lookAt(0, -0.45 - scrollSmooth * 0.25, 0)

      renderer.render(scene, camera)

      if (!reducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    const handleVisibility = () => {
      if (!document.hidden && !reducedMotion && rafId === null) {
        lastNow = performance.now()
        rafId = window.requestAnimationFrame(renderFrame)
      } else if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    updateScroll()
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)

    renderFrame(performance.now())

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibility)

      planeGeo.dispose()
      planeMat.dispose()
      renderer.dispose()

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reducedMotion])

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    />
  )
}
