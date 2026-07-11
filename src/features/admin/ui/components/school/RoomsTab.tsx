import React, { useState } from 'react';
import { Room } from '../../../domain/SchoolModels';

interface Props {
  rooms: Room[];
  onAddRoom: (room: Room) => void;
}

export function RoomsTab({ rooms, onAddRoom }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('40');
  const [equipments, setEquipments] = useState<string[]>(['Projecteur']);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    const newRoom: Room = {
      id: `r-${Date.now()}`,
      name,
      capacity: Number(capacity),
      equipment: equipments,
      status: 'Disponible',
    };
    onAddRoom(newRoom);
    setName('');
    setShowModal(false);
  };

  const toggleEquipment = (eq: string) => {
    setEquipments(prev =>
      prev.includes(eq) ? prev.filter(item => item !== eq) : [...prev, eq]
    );
  };

  return (
    <div className="space-y-4" id="rooms-tab-container">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-[#1E293B] text-sm">Gestion des Salles d'Établissement</h3>
          <p className="text-[10px] text-neutral-400 font-semibold">Gérer les capacités physiques et équipements.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3.5 py-2 bg-[#B3181C] text-white text-xs font-bold rounded-xl shadow-md hover:bg-[#921316] transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <span translate="no" className="material-symbols-outlined text-sm font-black">add</span>
          <span>Nouvelle Salle</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rooms.map(room => (
          <div key={room.id} className="bg-white border border-[#E2DCDA] rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between">
                <span translate="no" className="material-symbols-outlined text-neutral-400 text-3xl">meeting_room</span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                  room.status === 'Disponible' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {room.status}
                </span>
              </div>
              <h4 className="font-extrabold text-[#1E293B] text-sm mt-3">{room.name}</h4>
              <p className="text-[11px] text-neutral-500 font-semibold mt-1">Capacité : <strong className="text-neutral-800">{room.capacity} places</strong></p>
            </div>

            <div className="border-t border-neutral-100 pt-3 mt-4 flex flex-wrap gap-1">
              {room.equipment.map(eq => (
                <span key={eq} className="text-[8px] bg-neutral-100 text-neutral-500 font-bold px-1.5 py-0.5 rounded uppercase">{eq}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl p-6 border border-neutral-200 w-full max-w-md space-y-4">
            <h3 className="font-extrabold text-[#1E293B] text-sm">Ajouter une Nouvelle Salle</h3>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] uppercase font-black text-neutral-400">Nom ou Numéro</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full mt-1 px-3 py-2 border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#B3181C]" placeholder="ex: Salle 301, Labo Informatique" />
              </div>
              <div>
                <label className="text-[10px] uppercase font-black text-neutral-400">Capacité (Places)</label>
                <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} required min="1" className="w-full mt-1 px-3 py-2 border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#B3181C]" />
              </div>
              <div>
                <label className="text-[10px] uppercase font-black text-neutral-400 block mb-1">Équipements</label>
                <div className="flex flex-wrap gap-2">
                  {['Projecteur', 'Climatisation', 'PC Fixes', 'Maquettes', 'Tableau interactif'].map(eq => {
                    const active = equipments.includes(eq);
                    return (
                      <button type="button" key={eq} onClick={() => toggleEquipment(eq)} className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all ${
                        active ? 'bg-[#B3181C] text-white border-transparent' : 'bg-neutral-50 text-neutral-500 border-neutral-200'
                      }`}>{eq}</button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-500 hover:bg-neutral-50">Annuler</button>
              <button type="submit" className="px-4 py-2 bg-[#B3181C] text-white rounded-xl text-xs font-bold hover:bg-[#921316]">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
