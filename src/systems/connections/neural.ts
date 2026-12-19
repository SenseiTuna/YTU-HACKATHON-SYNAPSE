// HRA female v1.10, unpacked world coordinates. Only the brain layer was
// mirrored by pack-anatomy. Anatomical left is +X on both sides of the join.
// Short overlaps bury the caps in the two existing surfaces. No added fibres.
export default [
  {
    id: 'left-optic-nerve-chiasm',
    from: 'HRAF0069',
    to: 'HRAF0070',
    path: [
      [0.00550619, 1.55902190, -0.03760898, 0.00090],
      [0.00452344, 1.55976274, -0.03850102, 0.00082],
    ],
    kind: 'surface',
    name: ['Sol görme siniri ve kiyazma', 'Left optic nerve and chiasm'],
    note: [
      'Sol görme siniri kiyazmaya katılır. Aradaki kısa yüzey, sinirin uç kesitine göre modellenmiştir. Tek tek liflerin seyri gösterilmez.',
      'The left optic nerve joins the chiasm. The short intervening surface is modelled from the nerve’s terminal cross-section. Individual fibres are omitted.',
    ],
    source: ['Neuroanatomy, Cranial Nerve 2 (Optic)', 'https://www.ncbi.nlm.nih.gov/books/NBK507907/'],
  },
  {
    id: 'left-optic-tract-lgn',
    from: 'HRAF0123',
    to: 'HRAF0108',
    path: [
      [0.02284487, 1.56702626, -0.06924618, 0.00039],
      [0.02263162, 1.56646850, -0.07121117, 0.00038],
    ],
    kind: 'guide',
    name: ['Sol optik trakt ve lateral genikulat çekirdek', 'Left optic tract and lateral geniculate nucleus'],
    note: [
      'Sol optik trakt sağ görme alanından sol lateral genikulat çekirdeğe bilgi taşır. Kılavuz, kaynakta eksik olan kısa aralıktaki ilişkiyi gösterir.',
      'The left optic tract carries right visual field signals to the left lateral geniculate nucleus. The guide marks this relationship across a short gap in the source.',
    ],
    source: ['Neuroanatomy, Optic Tract', 'https://www.ncbi.nlm.nih.gov/books/NBK549840/'],
  },
  {
    id: 'right-optic-tract-lgn',
    from: 'HRAF0256',
    to: 'HRAF0243',
    path: [
      [-0.02325191, 1.56583093, -0.07106270, 0.00039],
      [-0.02285847, 1.56528971, -0.07300486, 0.00038],
    ],
    kind: 'guide',
    name: ['Sağ optik trakt ve lateral genikulat çekirdek', 'Right optic tract and lateral geniculate nucleus'],
    note: [
      'Sağ optik trakt sol görme alanından sağ lateral genikulat çekirdeğe bilgi taşır. Kılavuz, kaynakta eksik olan kısa aralıktaki ilişkiyi gösterir.',
      'The right optic tract carries left visual field signals to the right lateral geniculate nucleus. The guide marks this relationship across a short gap in the source.',
    ],
    source: ['Neuroanatomy, Optic Tract', 'https://www.ncbi.nlm.nih.gov/books/NBK549840/'],
  },
] as const;
