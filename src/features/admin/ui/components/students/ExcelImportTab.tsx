import React, { useState } from 'react';
import { Student } from '../../../domain/StudentModels';

interface Props {
  students: Student[];
  onAddStudents: (newList: Student[]) => void;
  onAddSingleStudent: (student: Student) => void;
}

export function ExcelImportTab({ students, onAddStudents, onAddSingleStudent }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({
    'Matricule': 'matricule',
    'Nom complet': 'name',
    'Email': 'email',
    'Classe': 'classe',
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setFileName('liste_premiere_annee_v3.xlsx (38.4 Ko)');
    setStep(2);
  };

  const executeImport = () => {
    const imported: Student[] = [
      { id: `s-${Date.now()}-1`, matricule: '2026-GC-002', name: 'Moussa Ndiaye', email: 'moussa.ndiaye@ecole221.sn', classe: 'L1 Génie Civil', financialStatus: 'En Règle', qrStatus: 'AUTORISÉ', gpa: '14.8/20', phoneParent: '+221 77 123 45 67' },
      { id: `s-${Date.now()}-2`, matricule: '2026-TI-014', name: 'Khady Sylla', email: 'khady.sylla@ecole221.sn', classe: 'Master 1 Spécialité IA', financialStatus: 'En Retard', qrStatus: 'SUSPENDU', gpa: '11.5/20', phoneParent: '+221 78 876 54 32' },
    ];
    onAddStudents(imported);
    setStep(1);
    setFileName(null);
  };

  return (
    <div className="space-y-4 text-xs font-bold text-neutral-600" id="excel-import-tab">
      <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
        <div>
          <h4 className="font-extrabold text-[#1E293B] text-sm">Importateur Excel Intelligent</h4>
          <p className="text-[10px] text-neutral-400 font-semibold">Télécharger, associer les colonnes et valider.</p>
        </div>
        <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-black text-neutral-400">
          <span className={step === 1 ? 'text-[#B3181C]' : ''}>1. Drop</span> • 
          <span className={step === 2 ? 'text-[#B3181C]' : ''}> 2. Mapping</span> • 
          <span className={step === 3 ? 'text-[#B3181C]' : ''}> 3. Valider</span>
        </div>
      </div>

      {step === 1 && (
        <div onDragOver={e => e.preventDefault()} onDrop={handleDrop} className="border-2 border-dashed border-neutral-200 py-12 rounded-2xl hover:bg-neutral-50/50 transition-colors text-center cursor-pointer flex flex-col items-center justify-center space-y-2">
          <span translate="no" className="material-symbols-outlined text-4xl text-neutral-300">cloud_upload</span>
          <p className="text-xs font-bold text-[#1E293B]">Glissez-déposez la liste Excel ou CSV ici</p>
          <p className="text-[10px] text-neutral-400 font-semibold">Taille max 10Mo. Les doublons de matricule seront détectés.</p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 bg-neutral-50 p-4 border border-neutral-200 rounded-xl">
            <div className="font-black text-neutral-400 text-[10px] uppercase">Champs Requis (ERP)</div>
            <div className="font-black text-neutral-400 text-[10px] uppercase">En-tête de votre Excel</div>
            {Object.keys(mappings).map(f => (
              <React.Fragment key={f}>
                <div className="flex items-center gap-1.5 text-neutral-800 font-bold">{f}</div>
                <select value={mappings[f]} onChange={e => setMappings({ ...mappings, [f]: e.target.value })} className="px-3 py-1.5 border border-neutral-200 bg-white rounded-lg text-xs font-semibold">
                  <option value="matricule">Matricule_Etudiant</option>
                  <option value="name">Nom_Complet</option>
                  <option value="email">Adresse_Email</option>
                  <option value="classe">Classe_Filiere</option>
                </select>
              </React.Fragment>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setStep(1)} className="px-4 py-2 border border-neutral-200 rounded-xl text-neutral-500">Annuler</button>
            <button onClick={() => setStep(3)} className="px-4 py-2 bg-[#B3181C] text-white rounded-xl">Analyser le fichier</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <div className="bg-amber-50 text-amber-800 border border-amber-200 p-3 rounded-xl text-[10px] leading-tight">
            Analyse terminée. 1 anomalie détectée (surlignée en rouge). Les cellules rouges signalent des données non-conformes.
          </div>
          <div className="overflow-hidden border border-neutral-200 rounded-xl">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#FAF8F6] text-neutral-400 border-b border-neutral-200 uppercase font-black text-[9px]">
                  <th className="px-3 py-1.5">Matricule</th>
                  <th className="px-3 py-1.5">Nom</th>
                  <th className="px-3 py-1.5">Classe d'intégration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-bold text-neutral-700">
                <tr className="bg-rose-50 text-rose-800">
                  <td className="px-3 py-2">MANQUANT ❌</td>
                  <td className="px-3 py-2">Abdoulaye Ndiaye</td>
                  <td className="px-3 py-2">L1 Génie Civil</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-[#1E293B]">2026-GC-002</td>
                  <td className="px-3 py-2 text-neutral-600">Moussa Ndiaye</td>
                  <td className="px-3 py-2">L1 Génie Civil</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setStep(2)} className="px-4 py-2 border border-neutral-200 rounded-xl text-neutral-500">Retour</button>
            <button onClick={executeImport} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">Sauter l'erreur et importer</button>
          </div>
        </div>
      )}
    </div>
  );
}
