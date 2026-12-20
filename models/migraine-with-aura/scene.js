import { createBrain } from './brain.js';
import { createPerception } from './perception.js';

export function createScene(canvas) {
  const fieldCanvas = canvas.parentElement.querySelector('.perception');
  const brain = createBrain(canvas);
  const drawField = createPerception(fieldCanvas);
  return { draw(state) {
    const structureAnchor = brain.draw(state);
    const fieldAnchor = drawField(state, Number(canvas.dataset.band), Number(canvas.dataset.progress));
    if(state.structure==='field' && fieldAnchor) {
      return {x:fieldAnchor.x,y:fieldCanvas.offsetTop+fieldAnchor.y};
    }
    return structureAnchor && {x:structureAnchor.x,y:canvas.offsetTop+structureAnchor.y};
  }};
};
