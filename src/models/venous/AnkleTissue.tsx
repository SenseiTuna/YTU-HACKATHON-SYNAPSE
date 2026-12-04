import { useEffect, useMemo } from 'react'
import { DoubleSide, Vector2 } from 'three'
import { createAnkleGeometry, type AnkleVariant } from './ankleGeometry'

export const tissueAnchors: { subcutis: [number, number, number] } = {
  subcutis: [0.03, -0.64, 0.55],
}

const veinWall = [
  new Vector2(0.102, -0.25),
  new Vector2(0.131, -0.25),
  new Vector2(0.134, -0.17),
  new Vector2(0.131, -0.115),
  new Vector2(0.135, -0.063),
  new Vector2(0.138, -0.022),
]

const veinLip = [
  new Vector2(0.138, -0.022),
  new Vector2(0.137, -0.003),
  new Vector2(0.127, 0.004),
  new Vector2(0.109, 0.004),
  new Vector2(0.098, -0.005),
  new Vector2(0.096, -0.016),
  new Vector2(0.102, -0.025),
]

export function AnkleTissue({ variant }: { variant: AnkleVariant }) {
  const tissue = useMemo(() => createAnkleGeometry(variant), [variant])
  useEffect(() => () => {
    tissue.skin.dispose()
    tissue.upper.dispose()
    tissue.sole.dispose()
    tissue.epidermis.dispose()
    tissue.dermis.dispose()
    tissue.cutSubcutis.dispose()
    tissue.floor.dispose()
    tissue.lobules.dispose()
    tissue.fluid?.dispose()
  }, [tissue])

  return (
    <group name={`ankle-cutaway-${variant}`}>
      <mesh name="ankle-external-skin" geometry={tissue.skin}>
        <meshStandardMaterial vertexColors roughness={0.71} />
      </mesh>
      <mesh name="proximal-section" geometry={tissue.upper}>
        <meshStandardMaterial vertexColors roughness={0.79} />
      </mesh>
      <mesh name="plantar-skin" geometry={tissue.sole}>
        <meshStandardMaterial vertexColors roughness={0.75} />
      </mesh>
      <mesh name="epidermal-cut-edge" geometry={tissue.epidermis}>
        <meshStandardMaterial vertexColors roughness={0.6} side={DoubleSide} />
      </mesh>
      <mesh name="dermis-cut-edge" geometry={tissue.dermis}>
        <meshStandardMaterial vertexColors roughness={0.78} side={DoubleSide} />
      </mesh>
      <mesh name="subcutaneous-cut-edge" geometry={tissue.cutSubcutis}>
        <meshStandardMaterial vertexColors roughness={0.67} side={DoubleSide} />
      </mesh>
      <mesh name={variant === 'venous' ? 'expanded-interstitium-and-fascia' : 'interstitium-and-fascia'} geometry={tissue.floor}>
        <meshStandardMaterial vertexColors roughness={0.73} side={DoubleSide} />
      </mesh>
      <mesh name="subcutaneous-fat-lobules" geometry={tissue.lobules}>
        <meshStandardMaterial vertexColors roughness={0.62} side={DoubleSide} />
      </mesh>
      {tissue.fluid && <mesh name="extracellular-fluid-meniscus" geometry={tissue.fluid}>
        <meshPhysicalMaterial vertexColors transparent opacity={0.69} depthWrite={false} roughness={0.25}
          clearcoat={1} clearcoatRoughness={0.18} specularIntensity={0.95} side={DoubleSide} />
      </mesh>}
      <group name="intact-superficial-vein-in-oblique-section" position={tissue.vein} rotation={[-0.68, 0.33, -0.1]} scale={[1, 0.98, 1]}>
        <mesh name="continuous-venous-wall" rotation={[Math.PI / 2, 0, 0]}>
          <latheGeometry args={[veinWall, 60]} />
          <meshStandardMaterial color="#695781" roughness={0.54} side={DoubleSide} />
        </mesh>
        <mesh name="venous-wall-cut-rim" rotation={[Math.PI / 2, 0, 0]}>
          <latheGeometry args={[veinLip, 60]} />
          <meshStandardMaterial color="#a78aab" roughness={0.62} side={DoubleSide} />
        </mesh>
        <mesh name="blood-confined-to-vein-lumen" position={[0, 0, -0.011]}>
          <circleGeometry args={[0.098, 60]} />
          <meshStandardMaterial color="#591b33" roughness={0.46} />
        </mesh>
        <mesh name="erythrocyte-in-lumen" position={[-0.025, 0.029, -0.007]} rotation={[0.1, 0.25, 0.14]} scale={[1, 0.78, 0.3]}>
          <sphereGeometry args={[0.019, 16, 12]} />
          <meshStandardMaterial color="#a44754" roughness={0.63} />
        </mesh>
        <mesh name="erythrocyte-in-lumen" position={[0.032, -0.023, -0.007]} rotation={[0.1, 0.25, -0.45]} scale={[1, 0.81, 0.34]}>
          <sphereGeometry args={[0.014, 16, 12]} />
          <meshStandardMaterial color="#a44754" roughness={0.63} />
        </mesh>
        <mesh name="erythrocyte-in-lumen" position={[-0.034, -0.036, -0.009]} rotation={[0.26, 0.19, -0.7]} scale={[1, 0.76, 0.42]}>
          <sphereGeometry args={[0.012, 16, 12]} />
          <meshStandardMaterial color="#983346" roughness={0.63} />
        </mesh>
      </group>
    </group>
  )
}
