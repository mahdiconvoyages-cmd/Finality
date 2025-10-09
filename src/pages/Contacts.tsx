import { useEffect, useState } from 'react';
import { Plus, Search, Users, Phone, Mail, Building, Trash2, Edit } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import AddressAutocomplete from '../components/AddressAutocomplete';

interface Contact {
  id: string;
  type: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  company: string;
  notes: string;
  is_driver: boolean;
  driver_licenses: string[];
  availability_status: 'available' | 'busy' | 'offline';
  rating_average: number;
  missions_completed: number;
}

export default function Contacts() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [formData, setFormData] = useState({
    type: 'customer',
    name: '',
    email: '',
    phone: '',
    address: '',
    company: '',
    notes: '',
    is_driver: false,
    driver_licenses: [] as string[],
    availability_status: 'offline' as 'available' | 'busy' | 'offline',
  });

  useEffect(() => {
    loadContacts();
  }, [user]);

  const loadContacts = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error loading contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      if (editingContact) {
        const { error } = await supabase
          .from('contacts')
          .update(formData)
          .eq('id', editingContact.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('contacts')
          .insert([{ ...formData, user_id: user.id }]);
        if (error) throw error;
      }

      setShowModal(false);
      setEditingContact(null);
      resetForm();
      loadContacts();
    } catch (error) {
      console.error('Error saving contact:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce contact ?')) return;

    try {
      const { error } = await supabase.from('contacts').delete().eq('id', id);
      if (error) throw error;
      loadContacts();
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  const handleEdit = (contact: Contact) => {
    setEditingContact(contact);
    setFormData({
      type: contact.type,
      name: contact.name,
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
      company: contact.company || '',
      notes: contact.notes || '',
      is_driver: contact.is_driver || false,
      driver_licenses: contact.driver_licenses || [],
      availability_status: contact.availability_status || 'offline',
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      type: 'customer',
      name: '',
      email: '',
      phone: '',
      address: '',
      company: '',
      notes: '',
      is_driver: false,
      driver_licenses: [],
      availability_status: 'offline',
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const filteredContacts = contacts.filter((contact) => {
    const matchesSearch =
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.company?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = typeFilter === 'all' || contact.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'customer': return 'Client';
      case 'driver': return 'Chauffeur';
      case 'supplier': return 'Fournisseur';
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'customer': return 'text-blue-400 bg-blue-500/20';
      case 'driver': return 'text-green-400 bg-green-500/20';
      case 'supplier': return 'text-orange-400 bg-orange-500/20';
      default: return 'text-slate-600 bg-slate-500/20';
    }
  };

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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent drop-shadow-sm animate-gradient text-shadow mb-2">Contacts</h1>
          <p className="text-slate-600 text-lg">Gérez vos clients, chauffeurs et fournisseurs</p>
        </div>
        <button
          onClick={() => {
            setEditingContact(null);
            resetForm();
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-3 rounded-lg font-semibold hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition"
        >
          <Plus className="w-5 h-5" />
          Nouveau contact
        </button>
      </div>

      <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un contact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 border border-slate-200 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">Tous les types</option>
            <option value="customer">Clients</option>
            <option value="driver">Chauffeurs</option>
            <option value="supplier">Fournisseurs</option>
          </select>
        </div>

        {filteredContacts.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">
              {searchQuery || typeFilter !== 'all'
                ? 'Aucun contact trouvé'
                : 'Aucun contact pour le moment'}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl focus:bg-white/80 p-6 border border-slate-200/50 hover:border-teal-500/50 transition"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border border-teal-500 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{contact.name}</h3>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getTypeColor(contact.type)}`}>
                        {getTypeLabel(contact.type)}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(contact)}
                      className="p-2 hover:bg-slate-700 rounded-lg transition"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(contact.id)}
                      className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  {contact.company && (
                    <div className="flex items-center gap-2 text-slate-300">
                      <Building className="w-4 h-4 text-slate-400" />
                      <span>{contact.company}</span>
                    </div>
                  )}
                  {contact.email && (
                    <div className="flex items-center gap-2 text-slate-300">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <a href={`mailto:${contact.email}`} className="hover:text-teal-600 transition">
                        {contact.email}
                      </a>
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-2 text-slate-300">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <a href={`tel:${contact.phone}`} className="hover:text-teal-600 transition">
                        {contact.phone}
                      </a>
                    </div>
                  )}
                  {contact.is_driver && (
                    <div className="mt-3 pt-3 border-t border-slate-200/50">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-semibold text-slate-500">Permis:</span>
                        <div className="flex flex-wrap gap-1">
                          {contact.driver_licenses && contact.driver_licenses.length > 0 ? (
                            contact.driver_licenses.map((license) => (
                              <span key={license} className="px-2 py-0.5 bg-teal-500/20 text-teal-600 rounded text-xs font-semibold">
                                {license}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">Aucun</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">Statut:</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          contact.availability_status === 'available' ? 'bg-green-500/20 text-green-600' :
                          contact.availability_status === 'busy' ? 'bg-orange-500/20 text-orange-600' :
                          'bg-slate-500/20 text-slate-600'
                        }`}>
                          {contact.availability_status === 'available' ? 'Disponible' :
                           contact.availability_status === 'busy' ? 'Occupé' : 'Hors ligne'}
                        </span>
                      </div>
                      {contact.missions_completed > 0 && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-semibold text-slate-500">Missions:</span>
                          <span className="text-xs text-slate-600">{contact.missions_completed}</span>
                          {contact.rating_average > 0 && (
                            <>
                              <span className="text-xs text-slate-400">•</span>
                              <span className="text-xs text-yellow-600">★ {contact.rating_average.toFixed(1)}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6">
              {editingContact ? 'Modifier le contact' : 'Nouveau contact'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Type *</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="customer">Client</option>
                  <option value="driver">Chauffeur</option>
                  <option value="supplier">Fournisseur</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Nom *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Entreprise</label>
                <input
                  type="text"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <AddressAutocomplete
                  label="Adresse"
                  value={formData.address}
                  onChange={(address) => {
                    setFormData({ ...formData, address });
                  }}
                  placeholder="Entrez une adresse..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={3}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="border-t border-slate-600 pt-4">
                <label className="flex items-center gap-3 mb-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_driver}
                    onChange={(e) => setFormData({ ...formData, is_driver: e.target.checked })}
                    className="w-5 h-5 text-teal-500 bg-slate-700 border-slate-600 rounded focus:ring-teal-500"
                  />
                  <span className="text-sm font-medium text-slate-300">Ce contact est un chauffeur</span>
                </label>

                {formData.is_driver && (
                  <div className="space-y-4 pl-8 border-l-2 border-teal-500/30">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Permis de conduire</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['B', 'C', 'D', 'CE', 'DE', 'C1', 'D1'].map((license) => (
                          <label key={license} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.driver_licenses.includes(license)}
                              onChange={(e) => {
                                const newLicenses = e.target.checked
                                  ? [...formData.driver_licenses, license]
                                  : formData.driver_licenses.filter((l) => l !== license);
                                setFormData({ ...formData, driver_licenses: newLicenses });
                              }}
                              className="w-4 h-4 text-teal-500 bg-slate-700 border-slate-600 rounded focus:ring-teal-500"
                            />
                            <span className="text-sm text-slate-300">Permis {license}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Statut de disponibilité</label>
                      <select
                        value={formData.availability_status}
                        onChange={(e) => setFormData({ ...formData, availability_status: e.target.value as any })}
                        className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="available">Disponible</option>
                        <option value="busy">Occupé</option>
                        <option value="offline">Hors ligne</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-glow-teal font-semibold py-3 rounded-lg hover:shadow-2xl hover:shadow-slate-400/40 hover:shadow-depth-xl hover:shadow-teal-500/60 transition"
                >
                  {editingContact ? 'Mettre à jour' : 'Créer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingContact(null);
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
