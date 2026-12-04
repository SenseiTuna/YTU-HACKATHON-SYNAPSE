export interface LessonRequest {
  vaka: string;
  evre: string;
  yapı: string;
  soru: string;
  kaynaklıDersÖzeti: {
    metin: string;
    kaynak: { label: string; url: string };
  };
}
