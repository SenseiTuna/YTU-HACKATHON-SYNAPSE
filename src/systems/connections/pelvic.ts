// HRA female v1.10, in unpack() coordinates. The right orifice has no inner
// boundary loop. These points anchor a guide to the two existing surfaces.
export default [
  {
    id: 'right-ureter-bladder',
    from: 'HRAF0592',
    to: 'HRAF0613',
    path: [
      [-0.029462608, 0.804872583, -0.064623431, 0.00040],
      [-0.029117653, 0.804051592, -0.062546741, 0.00028],
    ],
    kind: 'guide',
    name: ['Sağ üreterin mesane duvarındaki seyri', 'Intramural course of the right ureter'],
    note: [
      'Rehber, sağ üreterin mesane duvarından eğik geçerek ağzına ulaştığı yönü gösterir. Kaynak modeldeki aralık hastalık bulgusu değildir. Çizginin kalınlığı üreter çapını göstermez.',
      'The guide shows the oblique course of the right ureter through the bladder wall to its opening. The gap in the source model does not indicate disease. Line thickness does not represent ureter diameter.',
    ],
    source: ['Anatomy, Abdomen and Pelvis Ureter', 'https://www.ncbi.nlm.nih.gov/books/NBK532980/?report=reader'],
  },
] as const;
