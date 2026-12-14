import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Image as ImageIcon, Sparkles, Check, ExternalLink } from 'lucide-react';
import type { Language } from '../../types/booking';
import type { TranslationBundle } from '../../i18n/translations';

export interface GalleryImage {
  id: string;
  title: string;
  url: string;
  category: string;
}

const DEFAULT_GALLERY_IMAGES: GalleryImage[] = [
  {
    id: 'g1',
    title: 'VIP 40-Seat Executive Coach',
    url: '/assets/fleet/vip-40.webp',
    category: 'Fleet',
  },
  {
    id: 'g2',
    title: 'MAN 59-Seat Luxury Coach',
    url: '/assets/fleet/man-59.webp',
    category: 'Fleet',
  },
  {
    id: 'g3',
    title: 'Double Decker Sightseeing 89 Pax',
    url: '/assets/fleet/double-decker-89.webp',
    category: 'Tours',
  },
  {
    id: 'g4',
    title: 'Ayats 93-Seat Group Liner',
    url: '/assets/fleet/ayats-93.avif',
    category: 'Fleet',
  },
  {
    id: 'g5',
    title: 'Valencia City Tour Coach Experience',
    url: '/assets/fleet/man-53.webp',
    category: 'Excursions',
  },
];

export const getStoredGalleryImages = (): GalleryImage[] => {
  try {
    const raw = localStorage.getItem('ar_owner_gallery');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_GALLERY_IMAGES;
};

export const saveStoredGalleryImages = (images: GalleryImage[]) => {
  try {
    localStorage.setItem('ar_owner_gallery', JSON.stringify(images));
    window.dispatchEvent(new CustomEvent('ar-gallery-updated'));
  } catch (e) {
    // ignore
  }
};

interface GalleryPanelProps {
  language: Language;
  t: TranslationBundle;
}

export const GalleryPanel: React.FC<GalleryPanelProps> = ({ language }) => {
  const [images, setImages] = useState<GalleryImage[]>(getStoredGalleryImages());
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState('Fleet');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setImages(getStoredGalleryImages());
    };
    window.addEventListener('ar-gallery-updated', handleUpdate);
    return () => window.removeEventListener('ar-gallery-updated', handleUpdate);
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const newItem: GalleryImage = {
      id: `g_${Date.now()}`,
      title: newTitle.trim(),
      url: newUrl.trim(),
      category: newCategory.trim() || 'Fleet',
    };
    const updated = [newItem, ...images];
    setImages(updated);
    saveStoredGalleryImages(updated);
    setNewTitle('');
    setNewUrl('');
    setSuccessMsg(language === 'es' ? '¡Imagen añadida con éxito!' : language === 'fr' ? 'Image ajoutée avec succès!' : 'Image added successfully!');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDelete = (id: string) => {
    const updated = images.filter((img) => img.id !== id);
    setImages(updated);
    saveStoredGalleryImages(updated);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="ar-glass rounded-3xl p-6 sm:p-8 space-y-6 border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <ImageIcon className="w-6 h-6 text-[#FF7A2E]" />
              <span>{language === 'es' ? 'Galería de Imágenes de la Web' : language === 'fr' ? 'Galerie d’Images du Site' : 'Website Image Gallery Manager'}</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              {language === 'es'
                ? 'Agrega, cambia o elimina las fotos que aparecen en la galería interactiva de la página principal.'
                : language === 'fr'
                  ? 'Ajoutez, modifiez ou supprimez les photos affichées dans la galerie interactive.'
                  : 'Add, change, or remove photos displayed in the homepage interactive hero gallery widget.'}
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#FF7A2E]/20 text-[#FFB26B] border border-[#FF7A2E]/40 text-xs font-semibold self-start sm:self-auto">
            {images.length} Active Photos
          </span>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Add New Image Form */}
        <form onSubmit={handleAdd} className="bg-black/30 rounded-2xl p-4 sm:p-5 border border-white/10 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#FF7A2E]" />
            <span>{language === 'es' ? 'Añadir Nueva Foto a la Galería' : language === 'fr' ? 'Ajouter une Nouvelle Photo' : 'Add New Gallery Photo'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                {language === 'es' ? 'Título de la foto' : language === 'fr' ? 'Titre de la photo' : 'Photo Title'}
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. VIP Coach Exterior"
                required
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF7A2E]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                {language === 'es' ? 'URL o Ruta de la Imagen' : language === 'fr' ? 'URL ou Chemin de l’Image' : 'Image URL or Path'}
              </label>
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="/assets/fleet/vip-40.webp or https://..."
                required
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF7A2E]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                {language === 'es' ? 'Categoría' : language === 'fr' ? 'Catégorie' : 'Category'}
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Fleet / Tours"
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF7A2E]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7A2E] to-[#FF5C00] text-white text-xs font-bold shadow-lg shadow-[#FF7A2E]/30 hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'es' ? 'Guardar y Publicar Foto' : language === 'fr' ? 'Enregistrer et Publier' : 'Save & Publish Photo'}</span>
            </button>
          </div>
        </form>

        {/* Existing Gallery Photos Grid */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">
            {language === 'es' ? 'Fotos Actuales en la Web' : language === 'fr' ? 'Photos Actuelles du Site' : 'Current Website Gallery Photos'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img) => (
              <div key={img.id} className="bg-black/40 border border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between group">
                <div className="relative h-36 bg-neutral-900 overflow-hidden">
                  <img
                    src={img.url}
                    alt={img.title}
                    className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/fleet/vip-40.webp';
                    }}
                  />
                  <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-bold text-white">
                    {img.category}
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{img.title}</p>
                    <p className="text-[10px] font-mono text-neutral-400 truncate mt-0.5">{img.url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(img.id)}
                    className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shrink-0 cursor-pointer"
                    title="Delete Photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
