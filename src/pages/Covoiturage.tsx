import { useEffect, useState } from 'react';
import { Plus, Search, MapPin, Calendar, Users as UsersIcon, Clock, Euro, User, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface CovoiturageOffer {
  id: string;
  departure_address: string;
  arrival_address: string;
  departure_date: string;
  available_seats: number;
  price_per_seat: number;
  status: string;
  notes: string;
  user_id: string;
  profiles?: {
    full_name: string;
  };
}

export default function Covoiturage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<CovoiturageOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [formData, setFormData] = useState({
    departure_address: '',
    arrival_address: '',
    departure_date: '',
    available_seats: '3',
    price_per_seat: '',
    notes: '',
  });

  useEffect(() => {
    loadOffers();
  }, []);

  const loadOffers = async () => {
    try {
      const { data, error } = await supabase
        .from('covoiturage_offers')
        .select(`
          *,
          profiles:user_id (
            full_name
          )
        `)
        .in('status', ['available', 'full'])
        .gte('departure_date', new Date().toISOString())
        .order('departure_date', { ascending: true });

      if (error) throw error;
      setOffers(data || []);
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('covoiturage_offers').insert([
        {
          user_id: user.id,
          departure_address: formData.departure_address,
          arrival_address: formData.arrival_address,
          departure_date: formData.departure_date,
          available_seats: parseInt(formData.available_seats),
          price_per_seat: parseFloat(formData.price_per_seat) || 0,
          notes: formData.notes || null,
          status: 'available',
        },
      ]);

      if (error) throw error;
      setShowModal(false);
      resetForm();
      loadOffers();
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  };

  const handleBook = async (offerId: string, seats: number) => {
    if (!user) return;

    try {
      const offer = offers.find((o) => o.id === offerId);
      if (!offer) return;

      const { error } = await supabase.from('covoiturage_bookings').insert([
        {
          offer_id: offerId,
          user_id: user.id,
          seats_booked: seats,
          total_price: offer.price_per_seat * seats,
          status: 'confirmed',
        },
      ]);

      if (error) throw error;
      alert('Réservation confirmée !');
      loadOffers();
    } catch (error) {
      console.error('Error booking:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      departure_address: '',
      arrival_address: '',
      departure_date: '',
      available_seats: '3',
      price_per_seat: '',
      notes: '',
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const filteredOffers = offers.filter((offer) => {
    const matchesFrom = !searchFrom || offer.departure_address.toLowerCase().includes(searchFrom.toLowerCase());
    const matchesTo = !searchTo || offer.arrival_address.toLowerCase().includes(searchTo.toLowerCase());
    const matchesDate = !searchDate || offer.departure_date.startsWith(searchDate);
    return matchesFrom && matchesTo && matchesDate;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent drop-shadow-sm mb-2">Covoiturage</h1>
          <p className="text-slate-600 text-lg">Partagez vos trajets et économisez</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-3 rounded-lg font-semibold hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition"
        >
          <Plus className="w-5 h-5" />
          Proposer un trajet
        </button>
      </div>

      <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6">
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div className="md:col-span-1 relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
            <input
              type="text"
              placeholder="Départ"
              value={searchFrom}
              onChange={(e) => setSearchFrom(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="md:col-span-1 relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-400" />
            <input
              type="text"
              placeholder="Arrivée"
              value={searchTo}
              onChange={(e) => setSearchTo(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="md:col-span-1 relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="date"
              placeholder="Date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button className="flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-3 rounded-lg font-semibold hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition">
            <Search className="w-5 h-5" />
            Rechercher
          </button>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="text-center py-12">
            <UsersIcon className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">
              {searchFrom || searchTo || searchDate
                ? 'Aucun trajet trouvé pour cette recherche'
                : 'Aucun trajet disponible pour le moment'}
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-3 rounded-lg font-semibold hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition"
            >
              <Plus className="w-5 h-5" />
              Proposer un trajet
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOffers.map((offer) => (
              <div
                key={offer.id}
                className="bg-slate-50 border border-slate-200 rounded-xl p-6 border border-slate-200/50 hover:border-teal-500/50 transition"
              >
                <div className="flex flex-col lg:flex-row gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex flex-col items-center text-center min-w-[60px]">
                        <div className="text-2xl font-bold">
                          {new Date(offer.departure_date).toLocaleDateString('fr-FR', { day: '2-digit' })}
                        </div>
                        <div className="text-sm text-slate-600 text-lg">
                          {new Date(offer.departure_date).toLocaleDateString('fr-FR', { month: 'short' })}
                        </div>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="flex flex-col items-center mt-1">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <div className="w-0.5 h-8 bg-slate-600 my-1"></div>
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          </div>
                          <div className="flex-1 space-y-3">
                            <div>
                              <div className="flex items-center gap-2 text-sm text-slate-600 text-lg">
                                <Clock className="w-4 h-4" />
                                {new Date(offer.departure_date).toLocaleTimeString('fr-FR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                              <div className="font-semibold text-lg">{offer.departure_address}</div>
                            </div>
                            <div>
                              <div className="font-semibold text-lg">{offer.arrival_address}</div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-slate-600 mt-4">
                          <div className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            <span>{offer.profiles?.full_name || 'Utilisateur'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <UsersIcon className="w-4 h-4" />
                            <span>{offer.available_seats} place{offer.available_seats > 1 ? 's' : ''}</span>
                          </div>
                        </div>

                        {offer.notes && (
                          <p className="text-sm text-slate-600 mt-3">{offer.notes}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6">
                    <div className="text-center">
                      <div className="flex items-center gap-1 text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent drop-shadow-sm text-teal-600">
                        {offer.price_per_seat}€
                      </div>
                      <div className="text-xs text-slate-600 mt-1">par place</div>
                    </div>

                    {user && offer.user_id !== user.id ? (
                      <button
                        onClick={() => handleBook(offer.id, 1)}
                        className="bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-glow-teal font-semibold px-8 py-3 rounded-lg hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition whitespace-nowrap"
                      >
                        Réserver
                      </button>
                    ) : (
                      <div className="bg-slate-200 px-8 py-3 rounded-lg text-slate-600 text-sm font-semibold">
                        Votre trajet
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6">Proposer un trajet</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1 text-green-400" />
                  Adresse de départ *
                </label>
                <input
                  type="text"
                  name="departure_address"
                  value={formData.departure_address}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Paris, 75001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1 text-red-400" />
                  Adresse d'arrivée *
                </label>
                <input
                  type="text"
                  name="arrival_address"
                  value={formData.arrival_address}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Lyon, 69001"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Date et heure de départ *
                  </label>
                  <input
                    type="datetime-local"
                    name="departure_date"
                    value={formData.departure_date}
                    onChange={handleChange}
                    required
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nombre de places *
                  </label>
                  <input
                    type="number"
                    name="available_seats"
                    value={formData.available_seats}
                    onChange={handleChange}
                    required
                    min="1"
                    max="8"
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Prix par place (€) *
                </label>
                <input
                  type="number"
                  name="price_per_seat"
                  value={formData.price_per_seat}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.5"
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="15.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Informations complémentaires
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={3}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Ex: Arrêt autoroute possible, véhicule climatisé, etc."
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-glow-teal font-semibold py-3 rounded-lg hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition"
                >
                  Publier le trajet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg transition font-semibold"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
