import { Article, CategoryInfo } from '../types';

export const CATEGORIES: CategoryInfo[] = [
  { id: 'all', name: 'Semua Artikel', icon: 'Sparkles', color: 'emerald', description: 'Kurasi wawasan, tutorial, teknologi, dan keamanan siber' },
  { id: 'artikel', name: 'Artikel', icon: 'Newspaper', color: 'amber', description: 'Esai editorial, analisis mendalam, opini, dan budaya teknologi' },
  { id: 'tutorial', name: 'Tutorial', icon: 'GraduationCap', color: 'blue', description: 'Panduan langkah demi langkah pemrograman, framework, dan pengembangan web' },
  { id: 'cyber-security', name: 'Cyber Security', icon: 'ShieldCheck', color: 'rose', description: 'Keamanan jaringan, proteksi data, OWASP, enkripsi, dan ethical hacking' },
  { id: 'technology', name: 'Teknologi', icon: 'Cpu', color: 'purple', description: 'Arsitektur sistem terdistribusi, komputasi awan, dan rekayasa perangkat lunak' },
  { id: 'ai', name: 'AI & Future', icon: 'BrainCircuit', color: 'teal', description: 'Model penalaran cerdas, LLM, autonomous agents, dan masa depan komputasi' },
  { id: 'design', name: 'Desain UI/UX', icon: 'Palette', color: 'amber', description: 'Tipografi optik, tata letak intensional, dan pengalaman pengguna modern' },
  { id: 'gadget', name: 'Gadget', icon: 'MonitorSmartphone', color: 'blue', description: 'Ulasan perangkat keras, smartphone, chipset, dan inovasi hardware' },
  { id: 'culinary', name: 'Kuliner', icon: 'Utensils', color: 'rose', description: 'Eksplorasi warisan kuliner, resep istimewa, dan petualangan gastronomi' },
];

// Konten awal kosong: tidak ada artikel maupun penulis contoh.
// Artikel dan profil penulis dibuat dari aktivitas pengguna.
export const INITIAL_ARTICLES: Article[] = [];
