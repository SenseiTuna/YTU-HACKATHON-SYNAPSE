/* vitruvian-bilingual */
import { MathUtils, Vector3 } from 'three';
import { mountPair } from '../pairedSpecimens/viewer';
import { createHand, handAnchors, wristFocus } from './hand';
import { createSection, sectionAnchors } from './section';

mountPair({
  preview: 'wristPreview',
  stops: [[0, 0], [.16, .2], [.36, .43], [.50, .59], [.67, .73], [.78, .85], [.90, 1]],
  words: {
    tr: {
      title: 'Karpal tünel sendromu',
      description: 'Median siniri bilek kesitinde ve avuç içindeki dalları boyunca izleyin.',
      question: 'Bilekteki bası hangi parmakların duyusunu etkiler?',
      diseased: 'Median sinir basısı',
      legend: 'Hareketli iz sinirin seyrini, parmaklardaki tarama duyusal etki alanını gösterir.',
      stages: ['Avuç içi', 'Bilek kesiti', 'Median sinir basısı', 'Sembolik iletim', 'Ele dönüş', 'Parmak dalları', 'Duyusal alan'],
      structures: ['Nervus medianus (median sinir)', 'Retinaculum flexorum (fleksör retinakulum)',
        'Ossa carpi (el bileği kemikleri)', 'Fleksör tendonlar', 'Nervus ulnaris (ulnar sinir)'],
    },
    en: {
      title: 'Carpal tunnel syndrome',
      description: 'Follow the median nerve in a cross section of the wrist and along its branches in the palm.',
      question: 'Which fingers are affected by compression at the wrist?',
      diseased: 'Median nerve compression',
      legend: 'The moving trace follows the nerve. Hatching marks the affected sensory territory.',
      stages: ['Palm', 'Wrist section', 'Median nerve compression', 'Symbolic conduction', 'Return to hand',
        'Digital branches', 'Sensory territory'],
      structures: ['Nervus medianus (median nerve)', 'Retinaculum flexorum (flexor retinaculum)',
        'Ossa carpi (carpal bones)', 'Flexor tendons', 'Nervus ulnaris (ulnar nerve)'],
    },
  },
  create(scene, diseased) {
    const hand = createHand(diseased);
    const section = createSection(diseased);
    scene.add(hand.group, section.group);
    return (state, aspect, still, timeChanged) => {
      const inSection = state.t >= .16 && state.t < .67;
      hand.setOpacity(state.glass);
      hand.group.visible = !inSection;
      section.group.visible = inSection;
      if (timeChanged) (inSection ? section : hand).update(state.t);
      const towardWrist = state.t < .16
        ? MathUtils.smoothstep(state.t, .035, .16)
        : 1 - MathUtils.smoothstep(state.t, .67, .78);
      const approach = still ? 0 : towardWrist;
      const handHeight = MathUtils.lerp(5.95, 3.0, approach);
      const handWidth = MathUtils.lerp(4.25, 3.1, approach);
      const field = inSection ? Math.max(2.85, 4.35 / aspect) : Math.max(handHeight, handWidth / aspect);
      return {
        field: field / state.zoom,
        target: inSection ? new Vector3(0, state.pan, 0)
          : new Vector3(wristFocus[0] * approach, state.pan + wristFocus[1] * approach, wristFocus[2] * approach),
        elevation: inSection ? 1.5 : .45,
        anchor: (inSection ? sectionAnchors : handAnchors)(diseased, state.t)[state.structure],
      };
    };
  },
});
