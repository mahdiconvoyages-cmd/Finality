import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, MapPin, Truck, Calendar, User, CreditCard, FileText, ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import AddressAutocomplete from '../components/AddressAutocomplete';

interface Contact {
  id: string;
  name: string;
  type: string;
}

export default function MissionCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const [formData, setFormData] = useState({
    reference: `MISSION-${Date.now()}`,
    vehicle_brand: '',
    vehicle_model: '',
    vehicle_plate: '',
    vehicle_vin: '',
    pickup_address: '',
    pickup_lat: null as number | null,
    pickup_lng: null as number | null,
    pickup_date: '',
    pickup_contact_name: '',
    pickup_contact_phone: '',
    delivery_address: '',
    delivery_lat: null as number | null,
    delivery_lng: null as number | null,
    delivery_date: '',
    delivery_contact_name: '',
    delivery_contact_phone: '',
    price: '',
    notes: '',
  });

  useEffect(() => {
    loadContacts();
  }, [user]);

  const loadContacts = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('id, name, type')
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error loading contacts:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError('');
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('missions')
        .insert([
          {
            user_id: user.id,
            reference: formData.reference,
            vehicle_brand: formData.vehicle_brand,
            vehicle_model: formData.vehicle_model,
            vehicle_plate: formData.vehicle_plate || null,
            vehicle_vin: formData.vehicle_vin || null,
            pickup_address: formData.pickup_address,
            pickup_lat: formData.pickup_lat,
            pickup_lng: formData.pickup_lng,
            pickup_date: formData.pickup_date || null,
            pickup_contact_name: formData.pickup_contact_name || null,
            pickup_contact_phone: formData.pickup_contact_phone || null,
            delivery_address: formData.delivery_address,
            delivery_lat: formData.delivery_lat,
            delivery_lng: formData.delivery_lng,
            delivery_date: formData.delivery_date || null,
            delivery_contact_name: formData.delivery_contact_name || null,
            delivery_contact_phone: formData.delivery_contact_phone || null,
            price: parseFloat(formData.price) || 0,
            notes: formData.notes || null,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      navigate(`/missions/${data.id}`);
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const nextStep = () => {
    if (currentStep < totalSteps) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return formData.vehicle_brand && formData.vehicle_model;
      case 2:
        return formData.pickup_address;
      case 3:
        return formData.delivery_address;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const steps = [
    { number: 1, title: 'Véhicule', icon: Truck },
    { number: 2, title: 'Départ', icon: MapPin },
    { number: 3, title: 'Arrivée', icon: MapPin },
    { number: 4, title: 'Détails', icon: FileText },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 animate-in slide-in-from-left duration-500">
        <Link
          to="/missions"
          className="p-2 hover:bg-slate-200 rounded-lg transition"
        >
          <ArrowLeft className="w-6 h-6 text-slate-700" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">Nouvelle mission</h1>
          <p className="text-slate-600">Créer une nouvelle mission de convoyage</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm animate-in slide-in-from-bottom duration-700">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = currentStep > step.number;
              const isCurrent = currentStep === step.number;

              return (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center font-bold transition-all duration-300 ${
                        isCompleted
                          ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white scale-110 shadow-lg'
                          : isCurrent
                          ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white scale-125 shadow-xl ring-4 ring-teal-100'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-6 h-6" /> : <Icon className="w-5 h-5" />}
                    </div>
                    <span
                      className={`text-sm font-medium mt-2 transition-colors ${
                        isCurrent ? 'text-teal-600' : isCompleted ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`h-1 flex-1 mx-2 rounded-full transition-all duration-500 ${
                      isCompleted ? 'bg-gradient-to-r from-teal-500 to-cyan-500' : 'bg-slate-200'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 animate-in slide-in-from-top duration-300">
              {error}
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <Truck className="w-5 h-5 text-white" />
                </div>
                Informations du véhicule
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Marque <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="vehicle_brand"
                    value={formData.vehicle_brand}
                    onChange={handleChange}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="Renault"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Modèle <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="vehicle_model"
                    value={formData.vehicle_model}
                    onChange={handleChange}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="Clio"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Plaque d'immatriculation
                  </label>
                  <input
                    type="text"
                    name="vehicle_plate"
                    value={formData.vehicle_plate}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="AB-123-CD"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Numéro VIN
                  </label>
                  <input
                    type="text"
                    name="vehicle_vin"
                    value={formData.vehicle_vin}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="VF1XXXXXXXXXX"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                Point de départ
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <AddressAutocomplete
                    label="Adresse de départ"
                    value={formData.pickup_address}
                    onChange={(address, lat, lng) => {
                      setFormData({
                        ...formData,
                        pickup_address: address,
                        pickup_lat: lat || null,
                        pickup_lng: lng || null,
                      });
                    }}
                    placeholder="123 Rue Example, 75001 Paris"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Date de départ
                  </label>
                  <input
                    type="datetime-local"
                    name="pickup_date"
                    value={formData.pickup_date}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Nom du contact de départ
                  </label>
                  <input
                    type="text"
                    name="pickup_contact_name"
                    value={formData.pickup_contact_name}
                    onChange={handleChange}
                    placeholder="Jean Dupont"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Téléphone du contact de départ
                  </label>
                  <input
                    type="tel"
                    name="pickup_contact_phone"
                    value={formData.pickup_contact_phone}
                    onChange={handleChange}
                    placeholder="06 12 34 56 78"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-500 rounded-lg flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                Point d'arrivée
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <AddressAutocomplete
                    label="Adresse d'arrivée"
                    value={formData.delivery_address}
                    onChange={(address, lat, lng) => {
                      setFormData({
                        ...formData,
                        delivery_address: address,
                        delivery_lat: lat || null,
                        delivery_lng: lng || null,
                      });
                    }}
                    placeholder="456 Avenue Test, 69001 Lyon"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Date d'arrivée
                  </label>
                  <input
                    type="datetime-local"
                    name="delivery_date"
                    value={formData.delivery_date}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Nom du contact d'arrivée
                  </label>
                  <input
                    type="text"
                    name="delivery_contact_name"
                    value={formData.delivery_contact_name}
                    onChange={handleChange}
                    placeholder="Marie Martin"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Téléphone du contact d'arrivée
                  </label>
                  <input
                    type="tel"
                    name="delivery_contact_phone"
                    value={formData.delivery_contact_phone}
                    onChange={handleChange}
                    placeholder="06 98 76 54 32"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                Détails supplémentaires
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Prix (€)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    step="0.01"
                    min="0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="0.00"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                    placeholder="Instructions particulières..."
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-4 pt-6 border-t border-slate-200">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="px-6 py-3 bg-slate-200 hover:bg-slate-300 rounded-lg transition font-semibold text-slate-700 flex items-center gap-2"
              >
                <ArrowLeft className="w-5 h-5" />
                Précédent
              </button>
            )}

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={nextStep}
                disabled={!canProceedToNextStep()}
                className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold py-3 rounded-lg hover:shadow-xl hover:shadow-teal-500/30 transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2"
              >
                Suivant
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold py-3 rounded-lg hover:shadow-xl hover:shadow-teal-500/30 transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Création...' : 'Créer la mission'}
              </button>
            )}

            <Link
              to="/missions"
              className="px-6 py-3 bg-slate-200 hover:bg-slate-300 rounded-lg transition font-semibold text-slate-700"
            >
              Annuler
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
