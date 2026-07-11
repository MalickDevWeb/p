import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Student } from '../../../domain/StudentModels';
import { DiagnosticIaPanel } from './DiagnosticIaPanel';

interface Props {
  selectedStudent: Student;
  onUpdateStudent: (student: Student) => void;
}

export function StudentProfile360Tab({ selectedStudent }: Props) {
  const [subTab, setSubTab] = useState<'infos' | 'notes' | 'coffre' | 'diagnostic'>('infos');
  const [docs, setDocs] = useState([{ name: 'Carte_Identite_Sénégal.pdf', size: '1.2 Mo' }, { name: 'Baccalaureat_Officiel.pdf', size: '840 Ko' }]);
  const [certDownloaded, setCertDownloaded] = useState(false);
  const [qrRegenerated, setQrRegenerated] = useState(false);

  const handleDocDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDocs([...docs, { name: 'Bulletins_Années_Précédentes_compressed.pdf', size: '540 Ko' }]);
  };

  const handleGenerateCert = () => {
    setCertDownloaded(true);
    setTimeout(() => setCertDownloaded(false), 3000);
  };

  return (
    <div className="space-y-4" id="student-360-tab">
      <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 bg-[#B3181C]/10 text-[#B3181C] font-black text-xl rounded-full flex items-center justify-center border border-[#B3181C]/20">{selectedStudent.name[0]}</div>
          <div>
            <h3 className="font-extrabold text-[#1E293B] text-base">{selectedStudent.name}</h3>
            <p className="text-xs text-neutral-400 font-semibold">{selectedStudent.matricule} • {selectedStudent.classe}</p>
          </div>
        </div>
        <div className={`px-4 py-2.5 rounded-xl border font-black text-[11px] uppercase tracking-wider text-center ${selectedStudent.qrStatus === 'AUTORISÉ' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800 animate-pulse'}`}>
          {selectedStudent.qrStatus === 'AUTORISÉ' ? '🟢 ACCÈS COMPTEUR VALIDE' : '🔴 ACCÈS INTERDIT - COMPTABILITÉ'}
        </div>
      </div>

      <div className="flex border-b border-neutral-100 gap-2 overflow-x-auto no-scrollbar">
        {(['infos', 'notes', 'coffre', 'diagnostic'] as const).map(tabId => (
          <button key={tabId} onClick={() => setSubTab(tabId)} className={`px-4 py-2 text-xs font-black relative whitespace-nowrap ${subTab === tabId ? 'text-[#B3181C]' : 'text-neutral-500 hover:text-neutral-800'}`}>
            {tabId === 'infos' && 'Général & Tuteurs'}
            {tabId === 'notes' && 'Parcours & Notes'}
            {tabId === 'coffre' && 'Coffre Documentaire'}
            {tabId === 'diagnostic' && '🔬 Diagnostic IA'}
            {subTab === tabId && <motion.div layoutId="subtab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#B3181C]" />}
          </button>
        ))}
      </div>

      <div className="min-h-[180px] text-xs font-semibold text-neutral-600">
        {subTab === 'infos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-2">
            <div>
              <p className="text-[10px] text-neutral-400 font-black uppercase">Adresse Email</p>
              <p className="text-neutral-800 font-bold">{selectedStudent.email}</p>
            </div>
            <div>
              <p className="text-[10px] text-neutral-400 font-black uppercase">Téléphone Parent (Urgence)</p>
              <p className="text-neutral-800 font-bold">{selectedStudent.phoneParent}</p>
            </div>
          </div>
        )}

        {subTab === 'notes' && (
          <div className="space-y-3">
            <div className="flex justify-between items-center bg-neutral-50 p-3 rounded-xl border border-neutral-200">
              <span>Moyenne Semestrielle Courante :</span>
              <span className="font-extrabold text-[#1E293B] text-sm">{selectedStudent.gpa}</span>
            </div>
          </div>
        )}

        {subTab === 'coffre' && (
          <div className="space-y-3">
            {typeof window !== 'undefined' && window.innerWidth < 1024 ? (
              <div className="border border-neutral-200 p-3 rounded-xl bg-neutral-50/50 flex items-center justify-between gap-3">
                <span className="text-[10px] font-bold text-neutral-600">📂 Dépôt simplifié :</span>
                <input 
                  type="file" 
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      setDocs(prev => [...prev, { name: file.name, size: `${(file.size / 1024).toFixed(1)} Ko` }]);
                    }
                  }} 
                  className="text-[10px] text-neutral-500 max-w-[150px]" 
                />
              </div>
            ) : (
              <div onDragOver={e => e.preventDefault()} onDrop={handleDocDrop} className="border border-dashed border-neutral-250 p-4 rounded-xl hover:bg-neutral-50 text-center cursor-pointer text-[10px] text-neutral-400 flex flex-col items-center justify-center">
                <span translate="no" className="material-symbols-outlined text-lg">upload_file</span>
                <span>Déposer un document (pdf, jpeg)</span>
              </div>
            )}
            <div className="space-y-1.5">
              {docs.map(d => (
                <div key={d.name} className="flex items-center justify-between p-2 border border-neutral-100 rounded-lg">
                  <span className="truncate max-w-[200px]">{d.name}</span>
                  <span className="text-[10px] text-neutral-400">{d.size}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {subTab === 'diagnostic' && (
          <DiagnosticIaPanel studentId={selectedStudent.id} studentName={selectedStudent.name} />
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-4 border-t border-neutral-100">
        <button onClick={handleGenerateCert} className="px-4 py-2 bg-[#B3181C] hover:bg-[#921316] text-white rounded-xl text-[10px] font-black uppercase flex items-center gap-1">
          <span translate="no" className="material-symbols-outlined text-sm">print</span>
          <span>{certDownloaded ? 'Téléchargé' : 'Certificat Scolarité'}</span>
        </button>
        <button onClick={() => { setQrRegenerated(true); setTimeout(() => setQrRegenerated(false), 2000); }} className="px-4 py-2 border border-neutral-200 text-neutral-700 hover:bg-neutral-50 rounded-xl text-[10px] font-black uppercase flex items-center gap-1">
          <span translate="no" className="material-symbols-outlined text-sm">qr_code_2</span>
          <span>{qrRegenerated ? 'Régénéré' : 'Régénérer Clé QR'}</span>
        </button>
      </div>
    </div>
  );
}
