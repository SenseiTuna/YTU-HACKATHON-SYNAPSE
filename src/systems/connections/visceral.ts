export default [
  {
    id: 'hepatic-confluence',
    from: 'HRAF0698',
    to: 'HRAF0715',
    // Start at the shared rim of HRAF0698 and HRAF0697. The radius is a guide width.
    path: [
      [0.007202756, 1.177905896, -0.083458091, 0.00060],
      [0.005436662, 1.180670153, -0.086146892, 0.00060],
    ],
    kind: 'guide',
    name: ['Sol ve orta hepatik venlerin ortak çıkışı', 'Common outflow of the left and middle hepatic veins'],
    note: [
      'Kılavuz, iki venin temas ettiği kenardan alt ana toplardamara doğru ortak drenaj yönünü gösterir. Kaynakta ortak gövdenin duvarı eksiktir. Soldan bakarak izle.',
      'The guide marks the direction of shared drainage from the adjoining vein rims to the inferior vena cava. The common trunk wall is incomplete in the source. View from the left.',
    ],
    source: ['Liver Anatomy', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4038911/'],
  },
] as const;
