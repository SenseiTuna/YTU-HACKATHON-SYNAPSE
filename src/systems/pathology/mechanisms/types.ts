import type { Group, Mesh } from 'three';
import type { TextPair, XYZ } from '../types.ts';

export type Step = {
  at:number; // 0..1, first 0, last 1. Each is an inspectable key frame.
  title:TextPair; // concise TR, EN
  text:TextPair; // what changes, and why
  point?:XYZ; // optional world point for this stage's pinpoint
};
export type Mechanism = {
  title:TextPair;
  kind:'change'|'function';
  note:TextPair; // clarify scale, simplifications or clinical limits
  sources:[string,string][]; // [publisher, HTTPS url][]
  steps:Step[]; // Five ordered checkpoints, from 0 to 1.
  eye:XYZ; // direction FROM target TO orthographic camera. +Y up, default view [0,0,1]
  center:XYZ; // world target fixed for the entire cycle
  size:[number,number]; // required visible width/height in world units incl. all motion; renderer adds 10% margin
  atlas?:boolean; // if true receives this study's native meshes in metres. Parent any meshes you need to root.
  // All coordinates are local world coordinates, units chosen by author. Renderer owns lights, camera and disposal.
  // Build once. Return a deterministic function to set pose at progress 0..1, including arbitrary backward seeks.
  build:(root:Group, parts:ReadonlyMap<string,Mesh>)=> (progress:number)=>void;
};
