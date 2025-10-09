import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Check, AlertTriangle, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Mission {
  id: string;
  reference: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_plate: string;
  pickup_address: string;
  delivery_address: string;
}

interface InspectionPhoto {
  type: 'front' | 'back' | 'left_side' | 'right_side' | 'interior' | 'dashboard';
  label: string;
  url: string | null;
  file: File | null;
}

export default function InspectionDeparture() {
  const { missionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [mission, setMission] = useState<Mission | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fuelLevel, setFuelLevel] = useState('50');
  const [mileage, setMileage] = useState('');
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');

  const [photos, setPhotos] = useState<InspectionPhoto[]>([
    { type: 'front', label: 'Avant', url: null, file: null },
    { type: 'back', label: 'Arrière', url: null, file: null },
    { type: 'left_side', label: 'Côté gauche', url: null, file: null },
    { type: 'right_side', label: 'Côté droit', url: null, file: null },
    { type: 'interior', label: 'Intérieur', url: null, file: null },
    { type: 'dashboard', label: 'Tableau de bord', url: null, file: null },
  ]);

  useEffect(() => {
    loadMission();
  }, [missionId]);

  const loadMission = async () => {
    if (!missionId || !user) return;

    try {
      const { data, error } = await supabase
        .from('missions')
        .select('*')
        .eq('id', missionId)
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setMission(data);
    } catch (error) {
      console.error('Error loading mission:', error);
      alert('Erreur lors du chargement de la mission');
      navigate('/team-missions');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (index: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const newPhotos = [...photos];
      newPhotos[index] = {
        ...newPhotos[index],
        url: reader.result as string,
        file,
      };
      setPhotos(newPhotos);
    };
    reader.readAsDataURL(file);
  };

  const getPhotoCount = () => {
    return photos.filter(p => p.url !== null).length;
  };

  const handleComplete = async () => {
    if (getPhotoCount() < 4) {
      alert('Veuillez prendre au moins 4 photos (avant, arrière, côtés)');
      return;
    }

    if (!confirm('Voulez-vous terminer cette inspection ?')) return;

    setSaving(true);
    try {
      // Create inspection record
      const { data: inspection, error: inspectionError } = await supabase
        .from('vehicle_inspections')
        .insert({
          mission_id: missionId,
          user_id: user!.id,
          inspection_type: 'departure',
          overall_condition: condition,
          fuel_level: parseInt(fuelLevel) || 50,
          mileage_km: parseInt(mileage) || 0,
          notes,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (inspectionError) throw inspectionError;

      // Upload photos
      for (const photo of photos) {
        if (photo.file) {
          const fileExt = photo.file.name.split('.').pop();
          const fileName = `${inspection.id}-${photo.type}-${Date.now()}.${fileExt}`;
          const filePath = `inspections/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('inspection-photos')
            .upload(filePath, photo.file);

          if (uploadError) {
            console.error('Upload error:', uploadError);
            continue;
          }

          const { data: urlData } = supabase.storage
            .from('inspection-photos')
            .getPublicUrl(filePath);

          await supabase.from('inspection_photos').insert({
            inspection_id: inspection.id,
            photo_type: photo.type,
            photo_url: urlData.publicUrl,
            uploaded_by: user!.id,
          });
        }
      }

      // Update mission status
      await supabase
        .from('missions')
        .update({ status: 'in_progress' })
        .eq('id', missionId);

      alert('Inspection terminée avec succès !');
      navigate('/team-missions');
    } catch (error) {
      console.error('Error completing inspection:', error);
      alert('Erreur lors de la finalisation de l\'inspection');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="relative mb-4">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-teal-500 absolute top-0 left-0"></div>
          </div>
          <p className="text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!mission) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-slate-600">Mission introuvable</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 text-white p-6 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/team-missions')}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour
          </button>
          <h1 className="text-2xl font-bold">Inspection Départ</h1>
          <div className="w-24"></div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Véhicule</h2>
          <div className="grid grid-cols-2 gap-4 text-slate-700">
            <div>
              <p className="text-sm text-slate-500">Référence</p>
              <p className="font-semibold">{mission.reference}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Véhicule</p>
              <p className="font-semibold">{mission.vehicle_brand} {mission.vehicle_model}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Immatriculation</p>
              <p className="font-semibold">{mission.vehicle_plate || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Départ</p>
              <p className="font-semibold">{mission.pickup_address}</p>
            </div>
          </div>
        </div>

        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Photos du véhicule</h2>
          <p className="text-slate-600 mb-6">Prenez des photos de tous les côtés du véhicule ({getPhotoCount()}/6)</p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {photos.map((photo, index) => (
              <div key={photo.type} className="relative">
                <label className="cursor-pointer block">
                  <div className={`aspect-video rounded-xl border-2 ${photo.url ? 'border-teal-500 bg-teal-50' : 'border-slate-300 bg-slate-50'} hover:border-teal-500 transition-all overflow-hidden`}>
                    {photo.url ? (
                      <img src={photo.url} alt={photo.label} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full">
                        <Camera className={`w-8 h-8 mb-2 ${photo.url ? 'text-teal-600' : 'text-slate-400'}`} />
                        <span className="text-sm font-medium text-slate-600">{photo.label}</span>
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => handlePhotoChange(index, e)}
                    className="hidden"
                  />
                </label>
                {photo.url && (
                  <div className="absolute top-2 right-2 bg-teal-500 rounded-full p-1">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Détails du véhicule</h2>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Niveau de carburant (%)
              </label>
              <input
                type="number"
                value={fuelLevel}
                onChange={(e) => setFuelLevel(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                min="0"
                max="100"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Kilométrage
              </label>
              <input
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                État général
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { value: 'excellent', label: 'Excellent', color: 'green' },
                  { value: 'good', label: 'Bon', color: 'teal' },
                  { value: 'fair', label: 'Moyen', color: 'amber' },
                  { value: 'poor', label: 'Mauvais', color: 'red' },
                ].map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setCondition(item.value)}
                    className={`px-4 py-3 rounded-xl border-2 font-semibold transition-all ${
                      condition === item.value
                        ? `bg-${item.color}-500/10 border-${item.color}-500 text-${item.color}-700`
                        : 'bg-slate-50 border-slate-300 text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                rows={4}
                placeholder="Observations particulières..."
              />
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => navigate('/team-missions')}
            className="flex-1 px-6 py-4 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition font-semibold"
          >
            Annuler
          </button>
          <button
            onClick={handleComplete}
            disabled={saving}
            className="flex-1 px-6 py-4 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:from-teal-600 hover:to-cyan-600 transition shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Enregistrement...
              </>
            ) : (
              <>
                <Check className="w-5 h-5" />
                Terminer l'inspection
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
