import { CalfPump, pumpAnchors } from './CalfPump'
import { AnkleTissue, tissueAnchors } from './AnkleTissue'

export type VenousVariant = 'healthy' | 'venous'
export type VenousSection = 'pump' | 'ankle'
export type VenousModelProps =
  | { variant: VenousVariant; section: 'pump'; position: number; traces?: boolean }
  | { variant: VenousVariant; section: 'ankle' }

export const venousCameraTarget = [0,0,0] as const
export const venousAnchors = { pump: pumpAnchors, ankle: tissueAnchors }

/** A step can be scrubbed in either direction. The chronic specimen has no step clock. */
export function VenousModel(props: VenousModelProps) {
  if (props.section === 'ankle') return <AnkleTissue variant={props.variant}/>
  return <CalfPump variant={props.variant} position={props.position} traces={props.traces ?? true}/>
}
