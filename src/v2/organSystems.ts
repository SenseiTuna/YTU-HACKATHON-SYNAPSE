const atlasSystems = [
  { id: 'circulatory', name: 'Dolaşım' },
  { id: 'respiratory', name: 'Solunum' },
  { id: 'digestive', name: 'Sindirim' },
  { id: 'urinary', name: 'Boşaltım' },
  { id: 'nervous', name: 'Sinir' },
  { id: 'skeletal', name: 'İskelet ve eklemler' },
  { id: 'musculoskeletal', name: 'Kaslar ve tendonlar' },
  { id: 'integumentary', name: 'Deri' },
  { id: 'endocrine', name: 'Endokrin ve metabolizma' },
  { id: 'hematologic', name: 'Kan ve hematopoez' },
  { id: 'immune', name: 'Lenf ve bağışıklık' },
  { id: 'oral', name: 'Ağız ve dişler' },
  { id: 'female-reproductive', name: 'Kadın üreme ve meme' },
  { id: 'male-reproductive', name: 'Erkek üreme' },
  { id: 'visual', name: 'Görme' },
  { id: 'auditory', name: 'İşitme ve denge' },
  { id: 'perinatal', name: 'Gebelik ve yenidoğan' },
  { id: 'mental-health', name: 'Ruh sağlığı' },
  { id: 'oncology', name: 'Onkoloji' },
  { id: 'infectious', name: 'Enfeksiyonlar' },
] as const;

export { atlasSystems };
export type OrganSystem = typeof atlasSystems[number]['name'];
