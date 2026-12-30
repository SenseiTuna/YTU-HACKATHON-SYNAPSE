// The body and every mesh in a scene must share a single source coordinate frame.
// Atlas units are metres. +X = patient's left, +Y superior, +Z anterior.
export type XYZ = [number,number,number];
export type TextPair = [tr:string,en:string];
export type Tissue = 'bone'|'cartilage'|'artery'|'vein'|'nerve'|'muscle'|'organ'|'lung'|'brain'|'fat'|'tendon'|'mucosa'|'skin'|'eye'|'duct'|'kidney'|'liver'|'heart'|'gland'|'blood'|'lesion';
export interface Structure {
  ids:string[];
  name:TextPair;
  tissue:Tissue;
  opacity?:number;
  skinRegion?:'arm'|'head'|'back'; // default 1
}
export interface Effect {
  // Only affect surfaces in this group (0-based). Optional local ellipsoid, metres, aligned to atlas axes.
  group:number;
  center?:XYZ;
  radius?:XYZ;
  color?:string; // HTML hex colour. Animated overlay fades with phase, 0 normal, 1 example.
  strength?:number; // peak color mix 0..1 (default .72)
  scale?:XYZ; // fractional dimension change relative to center or group bounding-box midpoint, [0.1,0,0] expands X 10%
  shift?:XYZ; // maximum translation in metres
  pulse?:number; // fractional rhythmic expansion around local center
}
export interface Study {
  body:'female'|'male';
  // macroscopic pathology, regional location only, or functional pathway (not evidence of a visible lesion)
  kind:'change'|'location'|'function';
  groups:Structure[];
  focus:number; // primary group
  eye:XYZ; // nonzero vector from scene to viewer, [0,0,1] anterior
  note:TextPair; // concise, disease-specific observation and boundary; visible alongside the model
  effects:Effect[]; // may be empty for location or functional studies
  // Optional illustrative paths in native world coordinates, e.g. flow direction.
  paths?:{points:XYZ[]; color:string; radius:number; flow?:boolean; active?:'normal'|'case'|'both'}[];
  // Optional localized illustrative mass, stone etc.; minimum radius > 0
  nodules?:{center:XYZ; radius:XYZ; color:string; shape?:'leftLobe'|'rightLobe'|'isthmus'}[];
  zoom?:number; // optional initial framing multiplier (default 1)
  target?:XYZ; // optional full-view camera aim, in metres
  // Link to the medical evidence for this mechanism, not the mesh provenance.
  source:string;
}
