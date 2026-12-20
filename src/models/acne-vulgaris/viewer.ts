/* vitruvian-bilingual */
import { MathUtils, Vector3 } from 'three';
import { mountPair } from '../pairedSpecimens/viewer';
import { createSkin } from './skin';

mountPair({
  preview: 'skinPreview',
  stops: [[0, 0], [.16, .25], [.36, .44], [.50, .54], [.65, .71], [.78, .86], [.90, 1]],
  words: {
    tr: {
      title: 'Akne vulgaris',
      description: 'Folikülün çıkışını ve çevre dokudaki değişimi aynı deri kesitinde izleyin.',
      question: 'Yüzeydeki küçük bir kabarıklık derinin hangi bölümünde başlar?',
      diseased: 'Akne vulgaris',
      legend: 'Hareketli damlalar sebumu, katmanlı pullar keratin birikimini gösterir.',
      stages: ['Derinin oblik kesiti', 'Sebumun yüzeye çıkışı', 'Folikülde birikim', 'Tıkaç oluşumu',
        'Kapalı komedonlar', 'Tek folikülde inflamasyon', 'Komedon ve papül'],
      structures: ['Folliculus pili (kıl folikülü)', 'Glandula sebacea (yağ bezi)', 'Epidermis (üst deri)',
        'Dermis (alt deri)', 'Glandula sudorifera (ter bezi)'],
    },
    en: {
      title: 'Acne vulgaris',
      description: 'Follow the follicle opening and changes in the surrounding tissue in the same skin section.',
      question: 'Where in the skin does a small surface bump begin?',
      diseased: 'Acne vulgaris',
      legend: 'Moving droplets represent sebum. Layered flakes represent retained keratin.',
      stages: ['Oblique skin section', 'Sebum reaches the surface', 'Follicular retention', 'Plug formation',
        'Closed comedones', 'Focal inflammation', 'Comedone and papule'],
      structures: ['Folliculus pili (hair follicle)', 'Glandula sebacea (sebaceous gland)',
        'Epidermis (outer skin layer)', 'Dermis (underlying skin layer)', 'Glandula sudorifera (sweat gland)'],
    },
  },
  create(scene, diseased) {
    const skin = createSkin(diseased);
    // Preserve the oblique section and rotate its label targets with the tissue.
    skin.group.rotation.y = -.13;
    scene.add(skin.group);
    const anchors = skin.anchors().map(([x, y, z]) =>
      skin.group.localToWorld(new Vector3(x, y, z)).toArray());
    const target = new Vector3();
    return (state, aspect, still, timeChanged) => {
      skin.setOpacity(state.glass);
      if (timeChanged) skin.update(state.t);
      const approach = still ? Number(state.t >= .16) : MathUtils.smoothstep(state.t, .01, .16);
      const width = MathUtils.lerp(7.3, 5.92, approach);
      const height = MathUtils.lerp(5.8, 4.85, approach);
      return {
        field: Math.max(height, width / aspect) / state.zoom,
        target: target.set(0, state.pan + .07, 0),
        elevation: MathUtils.lerp(7.2, 1.9, approach),
        anchor: anchors[state.structure],
      };
    };
  },
});
