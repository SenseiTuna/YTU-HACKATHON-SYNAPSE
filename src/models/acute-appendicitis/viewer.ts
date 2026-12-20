/* vitruvian-bilingual */
import { MathUtils, Vector3 } from 'three';
import { mountPair } from '../pairedSpecimens/viewer';
import { anchors, createSpecimen, focus } from './scene';

mountPair({
  preview: 'appendixPreview',
  initialStructure: 1,
  stops: [[0, 0], [.14, .24], [.32, .45], [.52, .65], [.70, .82], [.87, 1]],
  words: {
    tr: {
      title: 'Akut apandisit',
      description: 'Apendiks lümeninin tıkanmasıyla biriken sekresyonu, gerilmeyi ve duvar ödemini karşılaştırın.',
      question: 'Kör uçlu apendiksin duvarı nasıl gerilir?',
      diseased: 'Tıkalı apendiks',
      legend: 'Üçgenler bağırsak geçişini, küçük damlalar apendiks salgısını gösterir.',
      stages: ['Açık lümen', 'Fekalitle tıkanma', 'Sekresyon birikimi', 'Gerilme', 'Duvar ödemi', 'Çevre yağ dokusu'],
      structures: ['Caecum (çekum)', 'Appendix vermiformis (apendiks)', 'Mesoappendix (mezoapendiks)',
        'Peritoneum parietale (duvar peritonu)', 'Ileum terminale (terminal ileum)'],
    },
    en: {
      title: 'Acute appendicitis',
      description: 'Compare retained secretions, distension and wall swelling after obstruction of the appendiceal lumen.',
      question: 'How does the wall of a blind-ended appendix stretch?',
      diseased: 'Obstructed appendix',
      legend: 'Triangles show intestinal transit. Small droplets represent appendiceal secretions.',
      stages: ['Patent lumen', 'Appendicolith obstruction', 'Secretion retention', 'Distension', 'Wall oedema', 'Adjacent fat'],
      structures: ['Caecum (cecum)', 'Appendix vermiformis (appendix)', 'Mesoappendix (mesoappendix)',
        'Peritoneum parietale (parietal peritoneum)', 'Ileum terminale (terminal ileum)'],
    },
  },
  create(scene, diseased) {
    const specimen = createSpecimen(diseased);
    scene.add(specimen.group);
    return (state, aspect, still, timeChanged) => {
      if (timeChanged) specimen.update(state.t);
      const approach = still ? Number(state.t >= .14) : MathUtils.smoothstep(state.t, 0, .14);
      return {
        field: MathUtils.lerp(4.72, 4.12, approach) / Math.min(1, aspect) / state.zoom,
        target: new Vector3(focus[0] * .2 * approach, state.pan + focus[1] * .15 * approach, 0),
        elevation: MathUtils.lerp(1.65, .35, approach),
        anchor: anchors(diseased, state.t)[state.structure],
      };
    };
  },
});
