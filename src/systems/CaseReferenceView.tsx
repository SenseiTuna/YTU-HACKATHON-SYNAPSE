import type { CaseReference } from './caseReferences';
import { practicals } from './practicals';
import { Practice } from './Practice';
import { anatomyAssets } from './assets';
import './systems.css';

export default function CaseReferenceView({reference}:{reference:CaseReference}) {
  const station=practicals.find(p=>p.id===reference.region)!;
  return <Practice key={station.id} station={station} assets={anatomyAssets} reference={reference}/>;
}
