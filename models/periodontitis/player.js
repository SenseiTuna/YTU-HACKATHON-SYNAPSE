import { startComparison } from '../comparison/player.js';
import { createViewer } from './scene.js';
import { seconds, chapters, positions, frameAt, tr, en } from './narrative.js';

const query = new URLSearchParams(location.search);
if (query.get('lang') === 'en' || location.pathname.includes('/en/')) document.documentElement.lang = 'en';

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter} = frame;
  panes.forEach((pane,i) => write(pane.querySelector('.scale'),dict.scales[chapter][i]));
  const [name,detail] = dict[focus];
  const ref = mode === 'ref';
  $('anatomy').parentElement.dataset.tone = mono ? 'neutral' : chapter === 3 ? 'bone' : chapter ? 'inside' : 'under';
  write($('anatomy'),ref && focus === 'pocket' ? dict.healthyPocket : name);
  write($('description'),ref ? dict.healthy[focus] ?? detail : detail);
  $('structure').value = focus;
}

startComparison({
  createViewer, seconds, chapters, frameAt, tr, en, describe, panWhenZoomed:true,
  selectionTime:key => positions[key] ?? 0,
  tapTime:(t,key) => key ? positions[key] : null,
});
