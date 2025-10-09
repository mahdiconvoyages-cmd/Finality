import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, MapPin, Truck, Calendar, FileText, Download, Eye, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import AddressAutocomplete from '../components/AddressAutocomplete';

export default function MissionCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePickupAddressSelect = (address: string, lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      pickup_address: address,
      pickup_lat: lat,
      pickup_lng: lng,
    }));
  };

  const handleDeliveryAddressSelect = (address: string, lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      delivery_address: address,
      delivery_lat: lat,
      delivery_lng: lng,
    }));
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
            title: `${formData.vehicle_brand} ${formData.vehicle_model}`,
            reference: formData.reference,
            vehicle_type: formData.vehicle_brand,
            vehicle_brand: formData.vehicle_brand,
            vehicle_model: formData.vehicle_model,
            vehicle_plate: formData.vehicle_plate || null,
            vehicle_vin: formData.vehicle_vin || null,
            pickup_location: formData.pickup_address,
            pickup_lat: formData.pickup_lat,
            pickup_lng: formData.pickup_lng,
            scheduled_date: formData.pickup_date || null,
            pickup_contact_name: formData.pickup_contact_name || null,
            pickup_contact_phone: formData.pickup_contact_phone || null,
            delivery_location: formData.delivery_address,
            delivery_lat: formData.delivery_lat,
            delivery_lng: formData.delivery_lng,
            delivery_date: formData.delivery_date || null,
            delivery_contact_name: formData.delivery_contact_name || null,
            delivery_contact_phone: formData.delivery_contact_phone || null,
            price: parseFloat(formData.price) || 0,
            notes: formData.notes || null,
            status: 'pending',
            priority: 'medium',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      navigate('/team');
    } catch (error: any) {
      console.error('Error creating mission:', error);
      setError(error.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    const doc = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            color: #1e293b;
          }
          .header {
            text-align: center;
            margin-bottom: 40px;
            padding-bottom: 20px;
            border-bottom: 3px solid #14b8a6;
          }
          .title {
            font-size: 28px;
            font-weight: bold;
            color: #14b8a6;
            margin-bottom: 10px;
          }
          .reference {
            font-size: 14px;
            color: #64748b;
          }
          .section {
            margin-bottom: 30px;
            padding: 20px;
            background: #f8fafc;
            border-radius: 8px;
            border-left: 4px solid #14b8a6;
          }
          .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .info-row {
            display: flex;
            margin-bottom: 12px;
            padding: 8px;
            background: white;
            border-radius: 4px;
          }
          .info-label {
            font-weight: bold;
            color: #475569;
            width: 200px;
            flex-shrink: 0;
          }
          .info-value {
            color: #1e293b;
          }
          .icon {
            width: 20px;
            height: 20px;
            display: inline-block;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e2e8f0;
            text-align: center;
            color: #64748b;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">BON DE MISSION</div>
          <div class="reference">Référence: ${formData.reference}</div>
        </div>

        <div class="section">
          <div class="section-title">
            🚗 Informations du véhicule
          </div>
          <div class="info-row">
            <span class="info-label">Marque:</span>
            <span class="info-value">${formData.vehicle_brand || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Modèle:</span>
            <span class="info-value">${formData.vehicle_model || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Immatriculation:</span>
            <span class="info-value">${formData.vehicle_plate || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">N° de série (VIN):</span>
            <span class="info-value">${formData.vehicle_vin || '-'}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">
            📍 Point de départ
          </div>
          <div class="info-row">
            <span class="info-label">Adresse:</span>
            <span class="info-value">${formData.pickup_address || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Date/Heure:</span>
            <span class="info-value">${formData.pickup_date ? new Date(formData.pickup_date).toLocaleString('fr-FR') : '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Contact:</span>
            <span class="info-value">${formData.pickup_contact_name || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Téléphone:</span>
            <span class="info-value">${formData.pickup_contact_phone || '-'}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">
            🎯 Point d'arrivée
          </div>
          <div class="info-row">
            <span class="info-label">Adresse:</span>
            <span class="info-value">${formData.delivery_address || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Date/Heure:</span>
            <span class="info-value">${formData.delivery_date ? new Date(formData.delivery_date).toLocaleString('fr-FR') : '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Contact:</span>
            <span class="info-value">${formData.delivery_contact_name || '-'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Téléphone:</span>
            <span class="info-value">${formData.delivery_contact_phone || '-'}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">
            💰 Informations financières
          </div>
          <div class="info-row">
            <span class="info-label">Prix:</span>
            <span class="info-value" style="font-size: 20px; font-weight: bold; color: #14b8a6;">
              ${formData.price || '0'}€
            </span>
          </div>
        </div>

        ${formData.notes ? `
        <div class="section">
          <div class="section-title">
            📝 Notes
          </div>
          <div class="info-row">
            <span class="info-value">${formData.notes}</span>
          </div>
        </div>
        ` : ''}

        <div class="footer">
          Document généré le ${new Date().toLocaleString('fr-FR')}
        </div>
      </body>
      </html>
    `;
    return doc;
  };

  const downloadPDF = () => {
    const html = generatePDF();
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mission-${formData.reference}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/team"
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
              Créer une mission
            </h1>
            <p className="text-slate-600 text-lg">Remplissez les informations de la mission</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-all shadow-lg"
          >
            <Eye className="w-5 h-5" />
            Prévisualiser
          </button>
          <button
            type="button"
            onClick={downloadPDF}
            className="flex items-center gap-2 px-6 py-3 bg-slate-500 text-white rounded-xl hover:bg-slate-600 transition-all shadow-lg"
          >
            <Download className="w-5 h-5" />
            Télécharger
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            Informations du véhicule
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Référence
              </label>
              <input
                type="text"
                name="reference"
                value={formData.reference}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Marque du véhicule
              </label>
              <input
                type="text"
                name="vehicle_brand"
                value={formData.vehicle_brand}
                onChange={handleChange}
                placeholder="BMW, Mercedes, etc."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Modèle du véhicule
              </label>
              <input
                type="text"
                name="vehicle_model"
                value={formData.vehicle_model}
                onChange={handleChange}
                placeholder="Série 3, Classe A, etc."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Immatriculation
              </label>
              <input
                type="text"
                name="vehicle_plate"
                value={formData.vehicle_plate}
                onChange={handleChange}
                placeholder="AB-123-CD"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Numéro de série (VIN)
              </label>
              <input
                type="text"
                name="vehicle_vin"
                value={formData.vehicle_vin}
                onChange={handleChange}
                placeholder="WBADT43452G..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            Point de départ
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Adresse de départ
              </label>
              <AddressAutocomplete
                value={formData.pickup_address}
                onSelect={handlePickupAddressSelect}
                placeholder="Rechercher une adresse..."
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div></div>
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-500 rounded-xl flex items-center justify-center">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            Point d'arrivée
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Adresse d'arrivée
              </label>
              <AddressAutocomplete
                value={formData.delivery_address}
                onSelect={handleDeliveryAddressSelect}
                placeholder="Rechercher une adresse..."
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div></div>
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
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
                placeholder="0.00"
                step="0.01"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                placeholder="Informations complémentaires..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <Link
            to="/team"
            className="flex-1 px-6 py-4 border-2 border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition text-center font-semibold"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-4 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:from-teal-600 hover:to-cyan-600 transition-all shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                Création...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Créer la mission
              </>
            )}
          </button>
        </div>
      </form>

      {showPreview && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-2xl font-bold text-slate-900">Aperçu de la mission</h3>
              <button
                onClick={() => setShowPreview(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <iframe
                srcDoc={generatePDF()}
                className="w-full h-full border-0"
                style={{ minHeight: '600px' }}
              />
            </div>
            <div className="p-6 border-t flex gap-3">
              <button
                onClick={downloadPDF}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:from-teal-600 hover:to-cyan-600 transition-all shadow-lg"
              >
                <Download className="w-5 h-5" />
                Télécharger PDF
              </button>
              <button
                onClick={() => setShowPreview(false)}
                className="flex-1 px-6 py-3 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
