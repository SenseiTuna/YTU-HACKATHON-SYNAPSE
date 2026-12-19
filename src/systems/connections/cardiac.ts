// Both male studies use the same unpacked BodyParts3D surfaces. The small
// overlaps seat the end caps. The radius is a display width, not a lumen.
export default [
  {
    id: 'right-coronary-origin',
    from: 'FJ3413',
    to: 'FJ2723',
    path: [
      [0.006542539, 1.328241081, 0.031348103, 0.0005],
      [0.005709441, 1.327395017, 0.032808262, 0.0005],
    ],
    kind: 'guide',
    name: ['Sağ koroner arterin çıkışı', 'Right coronary artery origin'],
    note: [
      'Rehber, sağ aort sinüsü ile sağ koroner arterin kaynakta görülen ucu arasındaki ilişkiyi gösterir. Çıkış ağzının kesin yeri ve çapı bilinmiyor.',
      'The guide links the right aortic sinus region to the visible end of the right coronary artery. The exact position and diameter of the ostium are unknown.',
    ],
    source: ['Coronary artery anomalies overview: The normal and the abnormal', 'https://www.wjgnet.com/1949-8470/full/v8/i6/537.htm'],
  },
] as const;
