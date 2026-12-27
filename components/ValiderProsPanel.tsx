'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

type ProRow = {
  id: string;
  nom: string;
  nom_entreprise: string | null;
  siret: string | null;
  forme_juridique: string | null;
  adresse_siege: string | null;
  nom_representant: string | null;
  email_representant: string | null;
  tel_representant: string | null;
  tva: string | null;
  created_at: string;
};

export default function ValiderProsPanel({
  onResult,
}: {
  onResult: (type: 'success' | 'error', msg: string) => void;
}) {
  const [pros, setPros] = useState<ProRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [traitId, setTraitId] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, nom, nom_entreprise, siret, forme_juridique, adresse_siege, nom_representant, email_representant, tel_representant, tva, created_at')
      .eq('statut', 'employer')
      .eq('statut_validation', 'en_attente_siret')
      .order('created_at', { ascending: true });
    if (error) onResult('error', 'Impossible de charger les comptes pros : ' + error.message);
    setPros((data as unknown as ProRow[]) ?? []);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { charger(); }, [charger]);

  async function traiter(userId: string, decision: 'valide' | 'refuse') {
    setTraitId(userId);

    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session) {
      setTraitId(null);
      onResult('error', 'Session expirée ou introuvable — reconnecte-toi puis réessaie.');
      return;
    }

    const { data, error } = await supabase.functions.invoke('admin-valider-pro', {
      body: { userId, decision },
      headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
    });
    setTraitId(null);

    let errMsg = (data as { error?: string } | null)?.error;
    if (!errMsg && error) {
      errMsg = error.message;
      const ctx = (error as unknown as { context?: { json?: () => Promise<{ error?: string }> } })?.context;
      if (ctx?.json) {
        try { errMsg = (await ctx.json())?.error ?? errMsg; } catch { /* garde le message générique */ }
      }
    }
    if (errMsg) { onResult('error', errMsg); return; }

    setPros(prev => prev.filter(p => p.id !== userId));
    onResult('success', decision === 'valide' ? '✅ Compte pro validé, il peut maintenant publier des missions.' : '❌ Compte pro refusé.');
  }

  if (loading) return <div className="empty-state"><span className="big-emoji">⏳</span><h3>Chargement…</h3></div>;
  if (pros.length === 0) return <div className="empty-state"><span className="big-emoji">✅</span><h3>Aucun compte pro en attente</h3></div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {pros.map(p => (
        <div key={p.id} style={{ background: 'white', borderRadius: 16, padding: 24, border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--navy)', marginBottom: 2 }}>
            {p.nom_entreprise || p.nom || 'Entreprise'}
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-mid)', marginBottom: 2 }}>SIRET : {p.siret || '—'} · {p.forme_juridique || '—'}</p>
          <p style={{ fontSize: 13, color: 'var(--text-mid)', marginBottom: 2 }}>Siège : {p.adresse_siege || '—'}</p>
          <p style={{ fontSize: 13, color: 'var(--text-mid)', marginBottom: 2 }}>
            Représentant : {p.nom_representant || '—'} · {p.email_representant || '—'} · {p.tel_representant || '—'}
          </p>
          {p.tva && <p style={{ fontSize: 13, color: 'var(--text-mid)', marginBottom: 2 }}>TVA : {p.tva}</p>}
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
            Inscrit le {new Date(p.created_at).toLocaleDateString('fr-FR')}
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => traiter(p.id, 'refuse')}
              disabled={traitId === p.id}
              style={{ ...btnStyle, background: '#EF4444', color: 'white', opacity: traitId === p.id ? 0.5 : 1 }}
            >
              ❌ Refuser
            </button>
            <button
              onClick={() => traiter(p.id, 'valide')}
              disabled={traitId === p.id}
              style={{ ...btnStyle, background: '#10B981', color: 'white', opacity: traitId === p.id ? 0.5 : 1 }}
            >
              {traitId === p.id ? '⏳' : '✅ Valider'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  padding: '9px 16px', borderRadius: 8, border: 'none',
  fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
};
