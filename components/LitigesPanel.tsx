'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

type LitigeRow = {
  id: string;
  titre: string | null;
  litige_motif: string | null;
  litige_signale_at: string | null;
  montant_particulier: number | null;
  montant_travailleur: number | null;
  employeur_id: string | null;
  employeur: { nom: string | null } | null;
};

export default function LitigesPanel({
  onResult,
}: {
  onResult: (type: 'success' | 'error', msg: string) => void;
}) {
  const [litiges, setLitiges] = useState<LitigeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [traitId, setTraitId] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('missions')
      .select('id, titre, employeur_id, litige_motif, litige_signale_at, montant_particulier, montant_travailleur')
      .eq('paiement_statut', 'en_litige')
      .order('litige_signale_at', { ascending: true });
    if (error) { onResult('error', 'Impossible de charger les litiges : ' + error.message); setLoading(false); return; }

    const ids = [...new Set((data ?? []).map(m => m.employeur_id).filter(Boolean) as string[])];
    const noms: Record<string, { nom: string | null }> = {};
    if (ids.length) {
      const { data: profs } = await supabase.from('profiles').select('id, nom').in('id', ids);
      (profs ?? []).forEach(p => { noms[p.id] = p; });
    }
    setLitiges((data ?? []).map(m => ({ ...m, employeur: m.employeur_id ? noms[m.employeur_id] : null })));
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { charger(); }, [charger]);

  async function trancher(missionId: string, decision: 'liberer' | 'rembourser') {
    if (!confirm(decision === 'liberer' ? "Libérer l'argent au travailleur ?" : 'Rembourser le particulier ?')) return;
    setTraitId(missionId);

    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session) {
      setTraitId(null);
      onResult('error', 'Session expirée ou introuvable — reconnecte-toi puis réessaie.');
      return;
    }

    const { data, error } = await supabase.functions.invoke('admin-resoudre-litige', {
      body: { missionId, decision },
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

    setLitiges(prev => prev.filter(l => l.id !== missionId));
    onResult('success', decision === 'liberer' ? "Argent libéré au travailleur." : 'Particulier remboursé.');
  }

  if (loading) return <div className="empty-state"><span className="big-emoji">⏳</span><h3>Chargement…</h3></div>;

  return (
    <div>
      <div style={{ marginBottom: 16, fontSize: 13, color: 'var(--text-muted)' }}>{litiges.length} litige(s) en attente</div>

      {litiges.length === 0 ? (
        <div className="empty-state"><span className="big-emoji">✅</span><h3>Aucun litige</h3></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {litiges.map(l => (
            <div key={l.id} style={{ background: 'white', borderRadius: 12, padding: '16px 18px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{l.titre || 'Mission'}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Signalé par {l.employeur?.nom || 'le particulier'}
                {l.litige_signale_at && <> · {new Date(l.litige_signale_at).toLocaleDateString('fr-FR')}</>}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-mid)', marginTop: 8, background: 'var(--cream)', borderRadius: 8, padding: '10px 12px' }}>
                {l.litige_motif || '—'}
              </p>
              <div style={{ fontSize: 12, color: 'var(--text-mid)', marginTop: 8, display: 'flex', gap: 16 }}>
                <span>Particulier a payé : <strong>{l.montant_particulier?.toFixed(2) ?? '—'} €</strong></span>
                <span>Travailleur recevrait : <strong>{l.montant_travailleur?.toFixed(2) ?? '—'} €</strong></span>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                <button
                  onClick={() => trancher(l.id, 'rembourser')}
                  disabled={traitId === l.id}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 8, border: '1.5px solid #EF4444', background: 'white', color: '#EF4444', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: traitId === l.id ? 0.5 : 1 }}
                >
                  Rembourser le particulier
                </button>
                <button
                  onClick={() => trancher(l.id, 'liberer')}
                  disabled={traitId === l.id}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 8, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: traitId === l.id ? 0.5 : 1 }}
                >
                  {traitId === l.id ? '⏳' : 'Libérer au travailleur'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
