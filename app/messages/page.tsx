'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabase';
import { signalerUtilisateur, bloquerUtilisateur, debloquerUtilisateur, getRelationsBlocage, MOTIFS_SIGNALEMENT } from '@/lib/moderation';
import { notifyMissionTerminee, notifyReponseCandidat } from '@/lib/notifications';
import { calculerCommission, calculerEscrowParticulier, PAIEMENT_STATUT_LABELS } from '@/lib/commission';
import MissionPaymentModal from '@/components/MissionPaymentModal';

const ADMIN_EMAIL = 'contact@job-ici.com';

type Conversation = {
  id: string;
  mission_id: string;
  travailleur_id: string;
  employeur_id: string;
  statut: string;
  created_at: string;
  montant?: number;
  missions?: { titre: string; tarif: number; emoji: string; type: string };
  travailleur?: { nom: string; avatar_lettre: string; statut?: string };
  employeur?: { nom: string; avatar_lettre: string; statut?: string };
  derniere_message?: string;
  derniere_message_date?: string;
  non_lu?: boolean;
  lu_employeur_at?: string | null;
  lu_travailleur_at?: string | null;
};

type CandidatureRecue = {
  id: string;
  statut: string;
  prix_propose: number | null;
  mission_id: string;
  travailleur_id: string;
  missions?: { titre: string; emoji: string; tarif: number; est_devis: boolean; type: string; duree_mois: number | null };
  travailleur?: { nom: string; avatar_lettre: string };
};

type Message = {
  id: string;
  conversation_id: string;
  auteur_id: string;
  texte: string;
  type: string;
  offre_prix: number | null;
  offre_statut: string | null;
  offre_titre?: string | null;
  offre_avec_contrat?: boolean | null;
  created_at: string;
};

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffH = (now.getTime() - d.getTime()) / 3600000;
  if (diffH < 24) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (diffH < 48) return 'Hier';
  if (diffH < 168) return d.toLocaleDateString('fr-FR', { weekday: 'short' });
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesPageInner />
    </Suspense>
  );
}

function MessagesPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const convParam = searchParams.get('conv');
  const { user, userProfile, loading: authLoading } = useAuth();
  const isAdmin = user?.email === ADMIN_EMAIL;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConv, setLoadingConv] = useState(true);
  const [sending, setSending] = useState(false);
  const [deletingMsgId, setDeletingMsgId] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [blocages, setBlocages] = useState<{ bloquesParMoi: string[]; mOntBloque: string[] }>({ bloquesParMoi: [], mOntBloque: [] });
  const [showMenu, setShowMenu] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [motifChoisi, setMotifChoisi] = useState<string | null>(null);
  const [detailReport, setDetailReport] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [blocageEnCours, setBlocageEnCours] = useState(false);
  const [candId, setCandId] = useState<string | null>(null);
  const [candStatut, setCandStatut] = useState<string | null>(null);
  const [dejaNote, setDejaNote] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [ratingNote, setRatingNote] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [showEtablirMission, setShowEtablirMission] = useState(false);
  const [offreTitreTemp, setOffreTitreTemp] = useState('');
  const [offreTarifTemp, setOffreTarifTemp] = useState('');
  const [offreDescTemp, setOffreDescTemp] = useState('');
  const [offreAvecContratTemp, setOffreAvecContratTemp] = useState(false);
  const [sendingOffre, setSendingOffre] = useState(false);
  const [repondantOffreId, setRepondantOffreId] = useState<string | null>(null);
  const [candidatures, setCandidatures] = useState<CandidatureRecue[]>([]);
  const [traitId, setTraitId] = useState<string | null>(null);
  const [missionPaiement, setMissionPaiement] = useState<{
    paiement_statut: string | null;
    montant_particulier: number | null;
    montant_travailleur: number | null;
  } | null>(null);
  const [monStripeStatut, setMonStripeStatut] = useState<string | null>(null);
  const [connectLoading, setConnectLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [payingLoading, setPayingLoading] = useState(false);
  const [paiementEnConfirmation, setPaiementEnConfirmation] = useState(false);
  const [showSignaler, setShowSignaler] = useState(false);
  const [motifLitige, setMotifLitige] = useState('');
  const [signalerLoading, setSignalerLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBlocages = useCallback(async () => {
    if (!user) { setBlocages({ bloquesParMoi: [], mOntBloque: [] }); return; }
    const rel = await getRelationsBlocage(user.id);
    setBlocages(rel);
  }, [user]);

  useEffect(() => { loadBlocages(); }, [loadBlocages]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/connexion');
  }, [user, authLoading, router]);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    setLoadingConv(true);

    let query = supabase
      .from('conversations')
      .select(`
        *,
        missions(titre, tarif, emoji, type),
        travailleur:profiles!travailleur_id(nom, avatar_lettre, statut),
        employeur:profiles!employeur_id(nom, avatar_lettre, statut)
      `)
      .order('created_at', { ascending: false });
    // L'admin voit toutes les conversations (support, suivi des mises en relation)
    if (!isAdmin) query = query.or(`travailleur_id.eq.${user.id},employeur_id.eq.${user.id}`);
    const { data, error } = await query;

    if (!error && data) {
      const enriched = await Promise.all(
        data.map(async (conv: any) => {
          const { data: msg } = await supabase
            .from('messages')
            .select('texte, created_at, type, auteur_id')
            .eq('conversation_id', conv.id)
            .order('created_at', { ascending: false })
            .limit(1);
          const dernierMsg = msg?.[0];
          const monLuAt = user.id === conv.employeur_id ? conv.lu_employeur_at : conv.lu_travailleur_at;
          const nonLu = !isAdmin && !!dernierMsg && dernierMsg.auteur_id !== user.id
            && (!monLuAt || new Date(dernierMsg.created_at) > new Date(monLuAt));
          return {
            ...conv,
            derniere_message: dernierMsg
              ? (dernierMsg.type === 'document' ? '📄 Document' : dernierMsg.texte)
              : 'Nouvelle conversation',
            derniere_message_date: dernierMsg?.created_at || conv.created_at,
            non_lu: nonLu,
          };
        })
      );
      setConversations(enriched as Conversation[]);
    }
    setLoadingConv(false);
  }, [user, isAdmin]);

  useEffect(() => {
    if (user) loadConversations();
  }, [user, loadConversations]);

  // ── Candidatures reçues (côté employeur/particulier) ──
  const loadCandidatures = useCallback(async () => {
    if (!user) { setCandidatures([]); return; }
    const { data } = await supabase
      .from('candidatures')
      .select('id, statut, prix_propose, travailleur_id, mission_id, missions(titre, emoji, tarif, est_devis, type, duree_mois)')
      .eq('employeur_id', user.id)
      .eq('statut', 'en_attente')
      .order('created_at', { ascending: false });

    if (!data) { setCandidatures([]); return; }

    const ids = [...new Set(data.map((c) => c.travailleur_id).filter(Boolean))];
    const noms: Record<string, { nom: string; avatar_lettre: string }> = {};
    if (ids.length) {
      const { data: profs } = await supabase.from('profiles').select('id, nom, avatar_lettre').in('id', ids);
      (profs ?? []).forEach((p) => { noms[p.id] = p; });
    }
    setCandidatures((data as unknown as CandidatureRecue[]).map((c) => ({ ...c, travailleur: noms[c.travailleur_id] })));
  }, [user]);

  useEffect(() => { if (user) loadCandidatures(); }, [user, loadCandidatures]);

  // Calcule + enregistre la commission Jobici sur la mission, notifie, puis
  // affiche la confirmation finale. Particulier : acceptation immédiate, le
  // paiement se fait séparément via le bouton « Payer et sécuriser la mission »
  // dans la conversation (mission-paiement n'exige que statut='acceptee').
  async function finaliserAcceptation(c: CandidatureRecue, titre: string, avecContrat: boolean, isParticulier: boolean) {
    const estDevis = !!c.missions?.est_devis;
    const tarif = estDevis ? (c.prix_propose ?? 0) : (c.missions?.tarif ?? c.prix_propose ?? 0);
    const dureeMois = c.missions?.duree_mois ?? 1;
    const commission = calculerCommission({ tarif, dureeMois, avecContrat, isParticulier });

    await supabase.from('missions').update({
      avec_contrat: isParticulier ? false : avecContrat,
      // Particulier : la commission réelle (15% côté particulier) n'est calculée
      // et écrite que par la fonction serveur mission-paiement, au moment du
      // paiement — on n'écrit rien ici pour ne pas afficher un chiffre provisoire.
      ...(isParticulier ? {} : { commission_totale: commission }),
      statut: 'pourvue',
      ...(estDevis && { tarif }),
    }).eq('id', c.mission_id);

    notifyReponseCandidat(c.travailleur_id, true, titre).catch(() => {});
    supabase.functions.invoke('swift-endpoint', { body: { candidature_id: c.id, event: 'acceptation' } }).catch(() => {});

    if (isParticulier) {
      alert(`✅ Vous avez accepté ${c.travailleur?.nom || 'ce candidat'} pour « ${titre} ».\n\nOuvrez la conversation pour payer et sécuriser la mission : l'argent sera bloqué par Jobici jusqu'à ce que vous validiez la mission comme terminée.`);
      return;
    }

    alert(`✅ Vous avez accepté ${c.travailleur?.nom || 'ce candidat'} pour « ${titre} ».\n\nCommission Jobici estimée : ${commission} €. Vous recevrez une facture prochainement.`);
  }

  async function accepterCandidature(c: CandidatureRecue) {
    setTraitId(c.id);
    const { error } = await supabase.from('candidatures').update({ statut: 'acceptee' }).eq('id', c.id);
    setTraitId(null);
    if (error) { alert(error.message); return; }

    setCandidatures(prev => prev.filter(x => x.id !== c.id));
    const titre = c.missions?.titre || 'la mission';

    if (userProfile?.statut === 'employer') {
      const avecContrat = confirm(
        `Souhaitez-vous que Jobici rédige le contrat de travail pour cette mission ?\n\nOK = Avec contrat (20% puis 15%)\nAnnuler = Sans contrat (15% chaque mois)`
      );
      await finaliserAcceptation(c, titre, avecContrat, false);
      return;
    }

    if (userProfile?.statut === 'particulier') {
      await finaliserAcceptation(c, titre, false, true);
      return;
    }

    notifyReponseCandidat(c.travailleur_id, true, titre).catch(() => {});
    supabase.functions.invoke('swift-endpoint', { body: { candidature_id: c.id, event: 'acceptation' } }).catch(() => {});
    alert(`✅ Vous avez accepté ${c.travailleur?.nom || 'ce candidat'} pour « ${titre} ».`);
  }

  async function refuserCandidature(c: CandidatureRecue) {
    const titre = c.missions?.titre || 'la mission';
    if (!confirm(`Refuser ${c.travailleur?.nom || 'ce candidat'} pour « ${titre} » ?`)) return;
    setTraitId(c.id);
    await supabase.from('candidatures').update({ statut: 'refusee' }).eq('id', c.id);
    setTraitId(null);
    setCandidatures(prev => prev.filter(x => x.id !== c.id));
    notifyReponseCandidat(c.travailleur_id, false, titre).catch(() => {});
  }

  // Ouvre directement la conversation ciblée par ?conv=<id> (lien depuis l'admin)
  useEffect(() => {
    if (!convParam || conversations.length === 0) return;
    const match = conversations.find(c => c.id === convParam);
    if (match) setActiveConv(match);
  }, [convParam, conversations]);

  useEffect(() => {
    if (!activeConv || !user) { setCandId(null); setCandStatut(null); setDejaNote(false); return; }

    async function loadCandidature() {
      const { data } = await supabase
        .from('candidatures')
        .select('id, statut')
        .eq('mission_id', activeConv!.mission_id)
        .eq('travailleur_id', activeConv!.travailleur_id)
        .eq('employeur_id', activeConv!.employeur_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!data) { setCandId(null); setCandStatut(null); setDejaNote(false); }
      else {
        setCandId(data.id);
        setCandStatut(data.statut);
        const { data: avisExistant } = await supabase
          .from('avis')
          .select('id')
          .eq('mission_id', activeConv!.mission_id)
          .eq('auteur_id', user!.id)
          .maybeSingle();
        setDejaNote(!!avisExistant);
      }

      // Statut de l'escrow (missions particulier) : où est l'argent.
      const { data: m } = await supabase
        .from('missions')
        .select('paiement_statut, montant_particulier, montant_travailleur')
        .eq('id', activeConv!.mission_id)
        .maybeSingle();
      setMissionPaiement(m ?? null);

      const { data: p } = await supabase
        .from('profiles')
        .select('stripe_connect_statut')
        .eq('id', user!.id)
        .maybeSingle();
      setMonStripeStatut(p?.stripe_connect_statut ?? null);
    }
    loadCandidature();
  }, [activeConv, user]);

  // Le travailleur active son compte Stripe Connect pour pouvoir recevoir l'argent
  // bloqué sur une mission particulier.
  async function activerPaiementStripe() {
    setConnectLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const { data, error } = await supabase.functions.invoke('stripe-connect-onboarding', {
        body: {},
        headers: sessionData.session ? { Authorization: `Bearer ${sessionData.session.access_token}` } : undefined,
      });
      setConnectLoading(false);
      const url = (data as { url?: string } | null)?.url;
      if (error || !url) {
        alert((data as { error?: string } | null)?.error || "Impossible d'ouvrir l'activation du compte de paiement.");
        return;
      }
      window.open(url, '_blank');
    } catch {
      setConnectLoading(false);
      alert("Impossible d'ouvrir l'activation du compte de paiement.");
    }
  }

  // Après le paiement, le passage à 'bloque' arrive via le webhook Stripe
  // (quelques secondes) — on relit la mission pendant une quinzaine de secondes
  // en attendant, plutôt que de supposer nous-mêmes le résultat.
  async function attendreConfirmationPaiement() {
    if (!activeConv) return;
    setPaiementEnConfirmation(true);
    for (let i = 0; i < 8; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const { data: m } = await supabase
        .from('missions')
        .select('paiement_statut, montant_particulier, montant_travailleur')
        .eq('id', activeConv.mission_id)
        .maybeSingle();
      if (m) {
        setMissionPaiement(m);
        if (m.paiement_statut && m.paiement_statut !== 'en_attente_paiement') break;
      }
    }
    setPaiementEnConfirmation(false);
  }

  // Le particulier paie et sécurise la mission : récupère un PaymentIntent auprès
  // de la fonction serveur mission-paiement, puis l'encaisse via Stripe Elements.
  // L'argent reste sur le solde Jobici jusqu'à la validation finale.
  async function payerMission() {
    if (!candId) return;
    setPayingLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('mission-paiement', {
        body: { candidature_id: candId },
      });
      const result = data as { client_secret?: string; error?: string } | null;
      setPayingLoading(false);
      if (error || !result?.client_secret) {
        // error.message d'une FunctionsHttpError est générique ("non-2xx status code") ;
        // le vrai message renvoyé par la fonction est dans le corps de la réponse (error.context).
        let errMsg = result?.error;
        if (!errMsg && error) {
          errMsg = error.message;
          const ctx = (error as any)?.context;
          if (ctx && typeof ctx.json === 'function') {
            try { errMsg = (await ctx.json())?.error ?? errMsg; } catch { /* garde le message générique */ }
          }
        }
        alert(errMsg || 'Réessayez plus tard.');
        return;
      }
      setClientSecret(result.client_secret);
    } catch {
      setPayingLoading(false);
      alert('Impossible de lancer le paiement. Réessayez.');
    }
  }

  // Le particulier signale un problème au lieu de valider la mission : bloque le
  // déblocage, un admin Jobici tranche.
  async function signalerProbleme() {
    if (!candId || !motifLitige.trim()) { alert('Décrivez le problème rencontré.'); return; }
    setSignalerLoading(true);
    const { data, error } = await supabase.functions.invoke('swift-endpoint', {
      body: { candidature_id: candId, event: 'signaler_litige', motif: motifLitige.trim() },
    });
    setSignalerLoading(false);
    let signalerErrMsg = (data as { error?: string } | null)?.error;
    if (!signalerErrMsg && error) {
      signalerErrMsg = error.message;
      const ctx = (error as any)?.context;
      if (ctx && typeof ctx.json === 'function') {
        try { signalerErrMsg = (await ctx.json())?.error ?? signalerErrMsg; } catch { /* garde le message générique */ }
      }
    }
    if (signalerErrMsg) {
      alert(signalerErrMsg || "Le signalement n'a pas pu être envoyé.");
      return;
    }
    setShowSignaler(false);
    setMotifLitige('');
    setMissionPaiement(prev => prev ? { ...prev, paiement_statut: 'en_litige' } : prev);
    alert('⚠️ Signalé. Un administrateur Jobici va examiner la situation.');
  }

  async function submitRating() {
    if (!candId) return;
    if (ratingNote < 1) { alert('Choisissez une note de 1 à 5 étoiles.'); return; }
    setFinishing(true);
    const { data, error } = await supabase.functions.invoke('swift-endpoint', {
      body: { candidature_id: candId, event: 'mission_terminee', note: ratingNote, commentaire: ratingComment.trim() },
    });
    setFinishing(false);
    let finishErrMsg = (data as { error?: string } | null)?.error;
    if (!finishErrMsg && error) {
      finishErrMsg = error.message;
      const ctx = (error as any)?.context;
      if (ctx && typeof ctx.json === 'function') {
        try { finishErrMsg = (await ctx.json())?.error ?? finishErrMsg; } catch { /* garde le message générique */ }
      }
    }
    if (finishErrMsg) {
      alert(finishErrMsg || "La mission n'a pas pu être finalisée. Réessayez.");
      return;
    }
    setCandStatut('terminee');
    setDejaNote(true);
    setShowRating(false);
    setRatingNote(0);
    setRatingComment('');
    // C'est l'employeur qui clôt la mission : le travailleur est notifié pour
    // qu'il puisse noter le professionnel/particulier à son tour.
    if (activeConv && activeConv.employeur_id === user?.id) {
      notifyMissionTerminee(activeConv.travailleur_id, activeConv.missions?.titre || 'la mission').catch(() => {});
    }
    alert(`🏁 Note de ${ratingNote}/5 enregistrée. Merci !`);
  }

  useEffect(() => {
    if (!activeConv) return;

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeConv!.id)
        .order('created_at', { ascending: true });
      if (data) setMessages(data as Message[]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 100);
    }
    loadMessages();

    // Marque la conversation comme lue (seulement pour un vrai participant, pas l'admin).
    if (user?.id === activeConv.employeur_id || user?.id === activeConv.travailleur_id) {
      const col = user.id === activeConv.employeur_id ? 'lu_employeur_at' : 'lu_travailleur_at';
      supabase.from('conversations').update({ [col]: new Date().toISOString() }).eq('id', activeConv.id).then(() => {});
    }

    const channel = supabase
      .channel(`messages:${activeConv.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${activeConv.id}`,
      }, (payload) => {
        setMessages(prev => {
          if (prev.some(m => m.id === (payload.new as Message).id)) return prev;
          return [...prev, payload.new as Message];
        });
        setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 100);
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, [activeConv]);

  async function deleteMessage(msgId: string) {
    if (!confirm('Supprimer ce message ?')) return;
    setDeletingMsgId(msgId);
    await supabase.from('messages').delete().eq('id', msgId);
    setMessages(prev => prev.filter(m => m.id !== msgId));
    setDeletingMsgId(null);
  }

  async function sendMessage() {
    if (!newMessage.trim() || !user || sending || !activeConv) return;
    setSending(true);
    const texte = newMessage.trim();
    setNewMessage('');

    const { error } = await supabase.from('messages').insert({
      conversation_id: activeConv.id,
      auteur_id: user.id,
      texte,
      type: 'normal',
    });

    setSending(false);
    if (error) {
      alert("Impossible d'envoyer le message.");
      setNewMessage(texte);
    }
  }

  async function ouvrirDocument(texte: string) {
    let path = '';
    try { path = JSON.parse(texte)?.path ?? ''; } catch { /* ignore */ }
    if (!path) return;
    const { data, error } = await supabase.storage.from('Document').createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) { alert("Impossible d'ouvrir le document."); return; }
    window.open(data.signedUrl, '_blank');
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !activeConv) return;
    setUploadingDoc(true);
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `messages/${activeConv.id}/${Date.now()}-${safe}`;
    const { error: upErr } = await supabase.storage.from('Document').upload(path, file, {
      contentType: file.type || 'application/octet-stream', upsert: true,
    });
    if (upErr) { setUploadingDoc(false); alert('Envoi du document impossible : ' + upErr.message); return; }
    await supabase.from('messages').insert({
      conversation_id: activeConv.id,
      auteur_id: user.id,
      texte: JSON.stringify({ path, name: file.name }),
      type: 'document',
    });
    setUploadingDoc(false);
  }

  function getOther(conv: Conversation) {
    const isEmployeur = conv.employeur_id === user?.id;
    return isEmployeur ? conv.travailleur : conv.employeur;
  }

  function getOtherId(conv: Conversation) {
    return conv.employeur_id === user?.id ? conv.travailleur_id : conv.employeur_id;
  }

  async function envoyerSignalement() {
    if (!activeConv || !motifChoisi) { alert('Choisissez un motif.'); return; }
    setReportSending(true);
    const motifFinal = detailReport.trim() ? `${motifChoisi} — ${detailReport.trim()}` : motifChoisi;
    const { error } = await signalerUtilisateur(getOtherId(activeConv), motifFinal, { conversationId: activeConv.id });
    setReportSending(false);
    if (error) { alert('Erreur : ' + error); return; }
    setShowReport(false);
    setMotifChoisi(null);
    setDetailReport('');
    alert('✅ Signalement envoyé. Notre équipe modération va examiner ce signalement sous 24h.');
  }

  async function handleBloquer() {
    if (!activeConv) return;
    const other = getOther(activeConv);
    if (!confirm(`Bloquer ${other?.nom || 'cette personne'} ? Elle ne pourra plus vous envoyer de messages.`)) return;
    setBlocageEnCours(true);
    const { error } = await bloquerUtilisateur(getOtherId(activeConv));
    setBlocageEnCours(false);
    setShowMenu(false);
    if (error) { alert('Erreur : ' + error); return; }
    await loadBlocages();
    alert('🚫 Utilisateur bloqué.');
  }

  async function handleDebloquer() {
    if (!activeConv) return;
    setBlocageEnCours(true);
    const { error } = await debloquerUtilisateur(getOtherId(activeConv));
    setBlocageEnCours(false);
    setShowMenu(false);
    if (error) { alert('Erreur : ' + error); return; }
    await loadBlocages();
    alert('✅ Utilisateur débloqué.');
  }

  // Envoie une offre ("Établir une mission") dans une conversation directe.
  // L'autre partie devra l'accepter pour que la mission soit réellement créée.
  async function envoyerOffre() {
    if (!user || !activeConv) return;
    const titre = offreTitreTemp.trim();
    const tarifNum = Number(offreTarifTemp.replace(',', '.'));
    if (!titre) { alert('Donnez un titre à la mission.'); return; }
    if (!tarifNum || tarifNum <= 0) { alert('Indiquez un tarif supérieur à 0.'); return; }

    const estClient = (s?: string | null) => s === 'particulier' || s === 'employer';
    const clientEstPro = estClient(userProfile?.statut) ? userProfile?.statut === 'employer' : getOther(activeConv)?.statut === 'employer';

    setSendingOffre(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: activeConv.id,
      auteur_id: user.id,
      texte: offreDescTemp.trim(),
      type: 'offre',
      offre_prix: tarifNum,
      offre_titre: titre,
      offre_avec_contrat: clientEstPro ? offreAvecContratTemp : null,
      offre_statut: 'en_attente',
    });
    setSendingOffre(false);

    if (error) { alert("Impossible d'envoyer l'offre : " + error.message); return; }

    setShowEtablirMission(false);
    setOffreTitreTemp(''); setOffreTarifTemp(''); setOffreDescTemp(''); setOffreAvecContratTemp(false);
    const { data } = await supabase.from('messages').select('*').eq('conversation_id', activeConv.id).order('created_at', { ascending: true });
    if (data) setMessages(data as Message[]);
  }

  // Accepter/refuser une offre doit passer par le serveur (service_role) : la
  // création de la mission exige auth.uid() = employeur_id, ce que le
  // destinataire de l'offre n'est pas forcément.
  async function repondreOffre(messageId: string, accepte: boolean) {
    setRepondantOffreId(messageId);
    const { data, error } = await supabase.functions.invoke('swift-endpoint', {
      body: { event: 'repondre_offre', message_id: messageId, reponse: accepte ? 'acceptee' : 'refusee' },
    });
    setRepondantOffreId(null);

    if (error || (data as { error?: string } | null)?.error) {
      alert((data as { error?: string } | null)?.error || "L'offre n'a pas pu être traitée. Réessayez.");
      return;
    }

    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, offre_statut: accepte ? 'acceptee' : 'refusee' } : m));
    if (accepte && activeConv) {
      const { data: cand } = await supabase
        .from('candidatures')
        .select('id, statut')
        .eq('mission_id', (data as { mission_id?: string })?.mission_id)
        .maybeSingle();
      if (cand) { setCandId(cand.id); setCandStatut(cand.statut); }
    }
    alert(accepte ? '✅ Offre acceptée. La mission est établie.' : "❌ Offre refusée.");
  }

  if (authLoading || loadingConv) {
    return (
      <>
        <Header />
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Chargement des messages...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!user) return null;
  // ═══════════ VUE CONVERSATION OUVERTE ═══════════
  if (activeConv) {
    const other = getOther(activeConv);
    const otherId = getOtherId(activeConv);
    const isEmployeur = activeConv.employeur_id === user.id;
    const blockedByMe = blocages.bloquesParMoi.includes(otherId);
    const blockedMe = blocages.mOntBloque.includes(otherId);
    const conversationBloquee = blockedByMe || blockedMe;

    // "Établir une mission" : possible entre un côté "client" (particulier/
    // professionnel) et un côté "prestataire" (travailleur/auto-entrepreneur),
    // dans un sens ou dans l'autre — soit le client propose une mission, soit
    // le prestataire envoie directement son devis depuis la conversation.
    const isDirect = !activeConv.mission_id;
    const monStatut = userProfile?.statut as string | undefined;
    const autreStatut = other?.statut;
    const offreExistante = messages.some(m => m.type === 'offre' && m.offre_statut !== 'refusee');
    const estClient = (s?: string | null) => s === 'particulier' || s === 'employer';
    const estPrestataire = (s?: string | null) => s === 'worker' || s === 'autoentrepreneur';
    const paireValide =
      (estClient(monStatut) && estPrestataire(autreStatut)) ||
      (estPrestataire(monStatut) && estClient(autreStatut));
    const peutEtablirMission = !isAdmin && isDirect && paireValide && !offreExistante;
    const clientEstPro = estClient(monStatut) ? monStatut === 'employer' : autreStatut === 'employer';
    // Mission particulier↔travailleur (escrow) vs mission pro (fiche de paie, pas
    // concernée par paiement_statut) — même logique que clientEstPro ci-dessus.
    const missionEstParticulier = estClient(monStatut) ? monStatut === 'particulier' : autreStatut === 'particulier';
    const paiementEnAttente = missionEstParticulier
      && (!missionPaiement?.paiement_statut || ['en_attente_paiement', 'echec_paiement'].includes(missionPaiement.paiement_statut));
    // Aperçu du détail avant paiement (tarif, frais Jobici 15%, total) — les
    // montants définitifs viennent toujours de la réponse de mission-paiement.
    const tarifPreview = activeConv.montant || activeConv.missions?.tarif || 0;
    const previewEscrow = calculerEscrowParticulier(tarifPreview);

    return (
      <>
        <Header />
        <main style={{ maxWidth: 720, margin: '0 auto', padding: '20px 16px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 160px)' }}>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <button onClick={() => { setActiveConv(null); setMessages([]); setShowMenu(false); loadConversations(); }}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--navy)' }}>
              ←
            </button>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--teal)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800 }}>
              {other?.avatar_lettre || (other?.nom || '?').charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: 'var(--navy)' }}>
                {isAdmin
                  ? `${activeConv.travailleur?.nom || '?'} ↔ ${activeConv.employeur?.nom || '?'}`
                  : (other?.nom || 'Utilisateur')}
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeConv.missions?.emoji} {activeConv.missions?.titre} · {activeConv.missions?.tarif}€
              </p>
            </div>
            {/* Seul l'employeur peut déclarer la mission terminée. Le travailleur ne
                peut noter en retour qu'une fois que c'est fait. Pour une mission
                particulier à l'argent bloqué, il peut aussi signaler un problème. */}
            {!isAdmin && isEmployeur && missionPaiement?.paiement_statut === 'bloque' && candStatut === 'acceptee' && !dejaNote && (
              <button onClick={() => setShowSignaler(true)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--urgent)', fontSize: 12, fontWeight: 800, fontFamily: 'inherit', flexShrink: 0 }}>
                ⚠️ Signaler
              </button>
            )}
            {!isAdmin && isEmployeur && candStatut === 'acceptee' && !dejaNote && missionPaiement?.paiement_statut !== 'en_litige'
              && (!missionEstParticulier || missionPaiement?.paiement_statut === 'bloque') ? (
              <button onClick={() => setShowRating(true)} disabled={finishing}
                style={{ background: 'transparent', border: 'none', cursor: finishing ? 'not-allowed' : 'pointer', color: 'var(--teal-dark, #088B78)', fontSize: 12, fontWeight: 800, fontFamily: 'inherit', flexShrink: 0 }}>
                {finishing ? '…' : '🏁 Terminée'}
              </button>
            ) : !isAdmin && candStatut === 'terminee' && !dejaNote ? (
              <button onClick={() => setShowRating(true)} disabled={finishing}
                style={{ background: 'transparent', border: 'none', cursor: finishing ? 'not-allowed' : 'pointer', color: 'var(--teal-dark, #088B78)', fontSize: 12, fontWeight: 800, fontFamily: 'inherit', flexShrink: 0 }}>
                {finishing ? '…' : '⭐ Noter'}
              </button>
            ) : candStatut === 'terminee' ? (
              <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>✅ Réalisée</span>
            ) : null}
            {!isAdmin && (
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowMenu(v => !v)} title="Options"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-muted)', fontWeight: 800, padding: '4px 8px' }}>
                  ⋯
                </button>
                {showMenu && (
                  <div style={{
                    position: 'absolute', top: '120%', right: 0, background: 'white',
                    border: '1px solid var(--border)', borderRadius: 12, padding: 8, minWidth: 190,
                    boxShadow: '0 8px 24px rgba(13,31,45,0.12)', zIndex: 200,
                  }}>
                    <button
                      onClick={() => { setShowMenu(false); setShowReport(true); }}
                      style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', fontSize: 13, fontWeight: 600, color: 'var(--text-dark)', background: 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      🚩 Signaler
                    </button>
                    <button
                      onClick={blockedByMe ? handleDebloquer : handleBloquer}
                      disabled={blocageEnCours}
                      style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', fontSize: 13, fontWeight: 600, color: blockedByMe ? 'var(--teal-dark, #0d7)' : 'var(--urgent)', background: 'transparent', border: 'none', borderRadius: 8, cursor: blocageEnCours ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: blocageEnCours ? 0.5 : 1 }}
                    >
                      {blockedByMe ? '✅ Débloquer' : '🚫 Bloquer'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {conversationBloquee && (
            <div style={{ background: '#fdecea', border: '1px solid #f5b5ae', borderRadius: 10, padding: '10px 14px', margin: '10px 0' }}>
              <p style={{ fontSize: 13, color: '#b3261e', fontWeight: 600 }}>
                {blockedByMe
                  ? '🚫 Vous avez bloqué cet utilisateur. Vous ne pouvez plus échanger de messages.'
                  : '🚫 Vous ne pouvez plus échanger de messages avec cette personne.'}
              </p>
            </div>
          )}

          {/* Travailleur sans compte de paiement actif sur une mission particulier
              acceptée : il doit l'activer avant que le particulier puisse payer. */}
          {missionEstParticulier && !isEmployeur && candStatut === 'acceptee' && monStripeStatut !== 'actif' && (
            <div style={{ background: 'rgba(10,191,163,0.1)', borderRadius: 10, padding: '10px 14px', margin: '10px 0', textAlign: 'center' }}>
              <p style={{ fontSize: 12, color: 'var(--teal-dark, #088B78)', fontWeight: 700 }}>
                💳 Configurez vos paiements pour être payé sur cette mission.
              </p>
              <button
                onClick={activerPaiementStripe}
                disabled={connectLoading}
                style={{ marginTop: 8, padding: '8px 18px', borderRadius: 999, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', opacity: connectLoading ? 0.6 : 1 }}
              >
                {connectLoading ? '…' : 'Activer mon compte de paiement'}
              </button>
            </div>
          )}

          {/* Statut de l'escrow sur une mission particulier : où est l'argent. */}
          {missionPaiement?.paiement_statut === 'en_litige' ? (
            <div style={{ background: 'rgba(232,68,90,0.1)', borderRadius: 10, padding: '10px 14px', margin: '10px 0', textAlign: 'center' }}>
              <p style={{ fontSize: 12, color: 'var(--urgent)', fontWeight: 700 }}>
                ⚠️ {PAIEMENT_STATUT_LABELS.en_litige} — un administrateur Jobici va trancher.
              </p>
            </div>
          ) : missionPaiement?.paiement_statut === 'bloque' ? (
            <div style={{ background: 'rgba(10,191,163,0.1)', borderRadius: 10, padding: '10px 14px', margin: '10px 0', textAlign: 'center' }}>
              <p style={{ fontSize: 12, color: 'var(--teal-dark, #088B78)', fontWeight: 700 }}>
                🔒 {isEmployeur
                  ? `${missionPaiement.montant_particulier?.toFixed(2)} € payés — débloqués au travailleur une fois la mission validée.`
                  : `${missionPaiement.montant_travailleur?.toFixed(2)} € vous attendent — débloqués une fois la mission validée par le particulier.`}
              </p>
            </div>
          ) : missionPaiement?.paiement_statut === 'libere' ? (
            <div style={{ background: 'rgba(10,191,163,0.1)', borderRadius: 10, padding: '10px 14px', margin: '10px 0', textAlign: 'center' }}>
              <p style={{ fontSize: 12, color: 'var(--teal-dark, #088B78)', fontWeight: 700 }}>
                ✅ {PAIEMENT_STATUT_LABELS.libere}{!isEmployeur ? ' — vers votre compte' : ''}.
              </p>
            </div>
          ) : paiementEnAttente && candStatut === 'acceptee' ? (
            <div style={{
              background: missionPaiement?.paiement_statut === 'echec_paiement' ? 'rgba(232,68,90,0.1)' : 'rgba(10,191,163,0.1)',
              borderRadius: 10, padding: '12px 14px', margin: '10px 0', textAlign: 'center',
            }}>
              {missionPaiement?.paiement_statut === 'echec_paiement' && (
                <p style={{ fontSize: 12, color: 'var(--urgent)', fontWeight: 700, marginBottom: 6 }}>
                  ❌ {PAIEMENT_STATUT_LABELS.echec_paiement}
                </p>
              )}
              {isEmployeur ? (
                <>
                  <p style={{ fontSize: 12, color: 'var(--text-mid)', marginBottom: 2 }}>
                    Tarif : {tarifPreview.toFixed(2)} €  ·  Frais Jobici (15%) : {previewEscrow.commissionTotale.toFixed(2)} €
                  </p>
                  <p style={{ fontSize: 14, color: 'var(--navy)', fontWeight: 800, marginBottom: 10 }}>
                    Total à payer : {previewEscrow.montantParticulier.toFixed(2)} €
                  </p>
                  <button
                    onClick={payerMission}
                    disabled={payingLoading || paiementEnConfirmation}
                    style={{ padding: '10px 22px', borderRadius: 999, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: (payingLoading || paiementEnConfirmation) ? 0.6 : 1 }}
                  >
                    {payingLoading ? '…' : paiementEnConfirmation ? 'Paiement en cours de confirmation…' : '💳 Payer et sécuriser la mission'}
                  </button>
                </>
              ) : (
                <p style={{ fontSize: 12, color: 'var(--teal-dark, #088B78)', fontWeight: 700 }}>
                  ⏳ {PAIEMENT_STATUT_LABELS.en_attente_paiement} — en attente du particulier.
                </p>
              )}
            </div>
          ) : null}

          {clientSecret && (
            <MissionPaymentModal
              clientSecret={clientSecret}
              missionId={activeConv.mission_id}
              onClose={() => setClientSecret(null)}
              onSuccess={() => { setClientSecret(null); attendreConfirmationPaiement(); }}
            />
          )}

          <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 4px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: 40, fontSize: 14 }}>
                Aucun message. Démarrez la conversation !
              </p>
            ) : messages.map(m => {
              const isMine = m.auteur_id === user.id;
              const isDoc = m.type === 'document';
              // Couleur par rôle réel (employeur/travailleur), visible de tous — pas
              // seulement de l'admin — pour repérer qui a envoyé quoi d'un coup d'œil.
              // L'alignement reste basé sur "mien/autre" pour les participants ; pour
              // l'admin (qui n'est ni l'un ni l'autre), il suit le rôle.
              const estMsgEmployeur = m.auteur_id === activeConv.employeur_id;
              const rightAlign = isAdmin ? estMsgEmployeur : isMine;
              const roleColor = estMsgEmployeur ? 'var(--gold)' : 'var(--blue)';
              const roleBg = estMsgEmployeur ? 'rgba(201,168,76,0.14)' : 'rgba(59,130,246,0.10)';
              const senderLabel = isAdmin && (
                <p style={{ fontSize: 10, fontWeight: 800, color: roleColor, margin: '0 2px 3px', textAlign: rightAlign ? 'right' : 'left' }}>
                  {estMsgEmployeur ? `💼 ${activeConv.employeur?.nom || 'Employeur'}` : `👷 ${activeConv.travailleur?.nom || 'Travailleur'}`}
                </p>
              );

              if (m.type === 'offre') {
                return (
                  <div key={m.id} style={{ alignSelf: rightAlign ? 'flex-end' : 'flex-start', maxWidth: '75%' }}>
                    {senderLabel}
                    <div style={{ background: roleBg, border: `1.5px solid ${roleColor}`, borderRadius: 16, padding: '12px 16px' }}>
                      <p style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: 'var(--teal-dark, #0a8a7a)' }}>
                        📋 {m.offre_titre ? m.offre_titre.toUpperCase() : 'OFFRE DE NÉGOCIATION'}
                      </p>
                      <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--navy)', margin: '6px 0' }}>
                        {m.offre_prix} €
                      </p>
                      {m.offre_statut === 'en_attente' && !isMine && !isAdmin && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                          <button onClick={() => repondreOffre(m.id, true)} disabled={repondantOffreId === m.id}
                            style={{ background: 'var(--teal)', color: 'var(--navy)', border: 'none', borderRadius: 8, padding: '7px 14px', fontWeight: 800, fontSize: 12, cursor: repondantOffreId === m.id ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: repondantOffreId === m.id ? 0.5 : 1 }}>
                            {repondantOffreId === m.id ? '…' : 'Accepter'}
                          </button>
                          <button onClick={() => repondreOffre(m.id, false)} disabled={repondantOffreId === m.id}
                            style={{ background: 'transparent', color: 'var(--urgent)', border: '1px solid var(--urgent)', borderRadius: 8, padding: '7px 14px', fontWeight: 800, fontSize: 12, cursor: repondantOffreId === m.id ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: repondantOffreId === m.id ? 0.5 : 1 }}>
                            Refuser
                          </button>
                        </div>
                      )}
                      {m.offre_statut === 'acceptee' && (
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--teal-dark, #0a8a7a)', marginTop: 6 }}>✅ Offre acceptée</p>
                      )}
                      {m.offre_statut === 'refusee' && (
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--urgent)', marginTop: 6 }}>❌ Offre refusée</p>
                      )}
                      <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6 }}>{formatTime(m.created_at)}</p>
                    </div>
                  </div>
                );
              }

              let docName = 'Document';
              if (isDoc) { try { docName = JSON.parse(m.texte)?.name || 'Document'; } catch { /* ignore */ } }
              return (
                <div key={m.id} style={{ alignSelf: rightAlign ? 'flex-end' : 'flex-start', maxWidth: '75%' }}>
                  {senderLabel}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', flexDirection: rightAlign ? 'row-reverse' : 'row' }}>
                    <div
                      onClick={isDoc ? () => ouvrirDocument(m.texte) : undefined}
                      style={{
                        background: roleBg,
                        color: 'var(--text-dark)',
                        padding: '10px 14px', borderRadius: 16,
                        border: `1.5px solid ${roleColor}`,
                        fontSize: 14, lineHeight: 1.4,
                        whiteSpace: 'pre-wrap',
                        cursor: isDoc ? 'pointer' : 'default',
                        fontWeight: isDoc ? 700 : 400,
                      }}>
                      {isDoc ? `📄 ${docName} · Télécharger` : m.texte}
                    </div>
                    {isMine && (
                      <button
                        onClick={() => deleteMessage(m.id)}
                        disabled={deletingMsgId === m.id}
                        title="Supprimer"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-muted)', padding: 2, opacity: deletingMsgId === m.id ? 0.3 : 0.6, flexShrink: 0 }}
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, textAlign: rightAlign ? 'right' : 'left' }}>
                    {formatTime(m.created_at)}
                  </p>
                </div>
              );
            })}
          </div>

          {peutEtablirMission && !conversationBloquee && (
            <button
              onClick={() => setShowEtablirMission(true)}
              style={{
                background: 'var(--teal-light)', border: '1.5px solid var(--teal-border)', borderRadius: 12,
                padding: '10px 16px', fontWeight: 800, fontSize: 13, color: 'var(--teal-dark)',
                cursor: 'pointer', fontFamily: 'inherit', marginBottom: 8, textAlign: 'left',
              }}
            >
              📋 Établir une mission avec {other?.nom || 'cette personne'}
            </button>
          )}

          {!conversationBloquee && (
            <div style={{ display: 'flex', gap: 8, padding: '12px 0', borderTop: '1px solid var(--border)' }}>
              <input ref={fileInputRef} type="file" accept="application/pdf,image/*" onChange={onPickFile} style={{ display: 'none' }} />
              <button onClick={() => fileInputRef.current?.click()} disabled={uploadingDoc} title="Joindre un document (PDF)"
                style={{ background: 'var(--cream)', border: '1.5px solid var(--border)', borderRadius: 999, padding: '0 14px', fontSize: 18, cursor: uploadingDoc ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                {uploadingDoc ? '⏳' : '📎'}
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
                placeholder="Écrivez votre message..."
                style={{ flex: 1, padding: '12px 16px', border: '1.5px solid var(--border)', borderRadius: 999, fontSize: 14, outline: 'none', background: 'var(--cream)', fontFamily: 'inherit' }}
              />
              <button onClick={sendMessage} disabled={sending || !newMessage.trim()}
                style={{ background: 'var(--teal)', color: 'var(--navy)', border: 'none', borderRadius: 999, padding: '0 20px', fontWeight: 800, fontSize: 14, cursor: sending ? 'not-allowed' : 'pointer', opacity: (sending || !newMessage.trim()) ? 0.5 : 1, fontFamily: 'inherit' }}>
                Envoyer
              </button>
            </div>
          )}
        </main>
        <Footer />

        {showReport && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,31,45,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 16 }}>
            <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 400, width: '100%' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>
                Signaler {other?.nom || 'cet utilisateur'}
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                Choisissez le motif qui correspond le mieux.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {MOTIFS_SIGNALEMENT.map(mo => (
                  <button
                    key={mo}
                    onClick={() => setMotifChoisi(mo)}
                    style={{
                      textAlign: 'left', padding: '10px 14px', borderRadius: 10, fontFamily: 'inherit',
                      border: motifChoisi === mo ? '1.5px solid var(--teal)' : '1.5px solid var(--border)',
                      background: motifChoisi === mo ? 'rgba(20,184,166,0.08)' : 'transparent',
                      color: motifChoisi === mo ? 'var(--navy)' : 'var(--text-mid)',
                      fontWeight: motifChoisi === mo ? 700 : 500, fontSize: 13, cursor: 'pointer',
                    }}
                  >
                    {mo}
                  </button>
                ))}
              </div>
              <textarea
                value={detailReport}
                onChange={e => setDetailReport(e.target.value)}
                placeholder="Détails supplémentaires (optionnel)"
                rows={3}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', resize: 'vertical', marginBottom: 16 }}
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => { setShowReport(false); setMotifChoisi(null); setDetailReport(''); }}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: '1.5px solid var(--border)', background: 'transparent', color: 'var(--text-dark)', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Annuler
                </button>
                <button
                  onClick={envoyerSignalement}
                  disabled={reportSending}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: 'none', background: 'var(--urgent)', color: 'white', fontWeight: 800, fontSize: 14, cursor: reportSending ? 'not-allowed' : 'pointer', opacity: reportSending ? 0.6 : 1, fontFamily: 'inherit' }}
                >
                  {reportSending ? '…' : 'Signaler'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showSignaler && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,31,45,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 16 }}>
            <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 400, width: '100%' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>
                Signaler un problème
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                L'argent reste bloqué, un administrateur Jobici va examiner la situation avant de décider.
              </p>
              <textarea
                value={motifLitige}
                onChange={e => setMotifLitige(e.target.value)}
                placeholder="Décrivez le problème rencontré"
                rows={4}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', resize: 'vertical', marginBottom: 16 }}
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => { setShowSignaler(false); setMotifLitige(''); }}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: '1.5px solid var(--border)', background: 'transparent', color: 'var(--text-dark)', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Annuler
                </button>
                <button
                  onClick={signalerProbleme}
                  disabled={signalerLoading}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: 'none', background: 'var(--urgent)', color: 'white', fontWeight: 800, fontSize: 14, cursor: signalerLoading ? 'not-allowed' : 'pointer', opacity: signalerLoading ? 0.6 : 1, fontFamily: 'inherit' }}
                >
                  {signalerLoading ? '…' : 'Signaler'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showEtablirMission && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,31,45,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 16 }}>
            <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 420, width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>
                Établir une mission
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                Avec {other?.nom || 'cette personne'} · elle devra accepter pour que la mission soit créée.
              </p>

              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>Titre de la mission</label>
              <input
                type="text" value={offreTitreTemp} onChange={e => setOffreTitreTemp(e.target.value)}
                placeholder="Ex : Ménage hebdomadaire" maxLength={80}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', marginBottom: 14 }}
              />

              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>Tarif (€)</label>
              <input
                type="number" value={offreTarifTemp} onChange={e => setOffreTarifTemp(e.target.value)}
                placeholder="Ex : 80"
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', marginBottom: 14 }}
              />

              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>Description (facultatif)</label>
              <textarea
                value={offreDescTemp} onChange={e => setOffreDescTemp(e.target.value)}
                placeholder="Détails de la mission…" rows={3} maxLength={800}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', resize: 'vertical', marginBottom: 14 }}
              />

              {clientEstPro && (
                <>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>Contrat</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                    <button type="button" onClick={() => setOffreAvecContratTemp(false)}
                      style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 10, fontFamily: 'inherit', border: !offreAvecContratTemp ? '1.5px solid var(--teal)' : '1.5px solid var(--border)', background: !offreAvecContratTemp ? 'var(--teal-light)' : 'transparent', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: 'var(--navy)' }}>
                      Sans contrat (15 % chaque mois)
                    </button>
                    <button type="button" onClick={() => setOffreAvecContratTemp(true)}
                      style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 10, fontFamily: 'inherit', border: offreAvecContratTemp ? '1.5px solid var(--teal)' : '1.5px solid var(--border)', background: offreAvecContratTemp ? 'var(--teal-light)' : 'transparent', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: 'var(--navy)' }}>
                      Avec contrat Jobici (20 % puis 15 %)
                    </button>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => setShowEtablirMission(false)}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: '1.5px solid var(--border)', background: 'transparent', color: 'var(--text-dark)', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Annuler
                </button>
                <button
                  onClick={envoyerOffre}
                  disabled={sendingOffre}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 14, cursor: sendingOffre ? 'not-allowed' : 'pointer', opacity: sendingOffre ? 0.6 : 1, fontFamily: 'inherit' }}
                >
                  {sendingOffre ? '…' : 'Envoyer'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showRating && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,31,45,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 16 }}>
            <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 400, width: '100%' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>
                Noter {other?.nom || 'cette personne'}
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                {isEmployeur ? 'Votre note influe sur ses points au classement.' : "Comment s'est passée la mission avec ce professionnel/particulier ?"}
              </p>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 16 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setRatingNote(n)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 32, padding: 0, lineHeight: 1, color: n <= ratingNote ? '#F59E0B' : 'var(--border)' }}>
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={ratingComment}
                onChange={e => setRatingComment(e.target.value)}
                placeholder="Un commentaire (optionnel)"
                rows={3}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit', resize: 'vertical', marginBottom: 16 }}
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => { setShowRating(false); setRatingNote(0); setRatingComment(''); }}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: '1.5px solid var(--border)', background: 'transparent', color: 'var(--text-dark)', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Annuler
                </button>
                <button
                  onClick={submitRating}
                  disabled={finishing}
                  style={{ flex: 1, padding: '12px 0', borderRadius: 999, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 14, cursor: finishing ? 'not-allowed' : 'pointer', opacity: finishing ? 0.6 : 1, fontFamily: 'inherit' }}
                >
                  {finishing ? '…' : 'Valider'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // ═══════════ VUE LISTE DES CONVERSATIONS ═══════════
  // On masque de la liste les conversations avec quelqu'un que j'ai bloqué.
  const conversationsVisibles = conversations.filter(conv => !blocages.bloquesParMoi.includes(getOtherId(conv)));

  return (
    <>
      <Header />
      <main style={{ maxWidth: 720, margin: '0 auto', padding: '40px 20px' }}>
        <h1 style={{ fontSize: 30, fontWeight: 900, color: 'var(--navy)', marginBottom: 8, letterSpacing: -0.5 }}>
          💬 Messages
        </h1>
        <p style={{ color: 'var(--text-mid)', fontSize: 14, marginBottom: 24 }}>
          Vos conversations avec les employeurs et travailleurs.
        </p>

        {candidatures.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, color: 'var(--navy)', marginBottom: 10 }}>📥 Candidatures reçues</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {candidatures.map(c => (
                <div key={c.id} style={{ background: 'white', borderRadius: 14, border: '1px solid var(--border)', padding: '14px 18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, flexShrink: 0 }}>
                      {c.travailleur?.avatar_lettre || (c.travailleur?.nom || '?').charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--navy)' }}>{c.travailleur?.nom || 'Candidat'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {c.missions?.emoji || '🎯'} {c.missions?.titre || 'Mission'} · {c.prix_propose ?? c.missions?.tarif ?? '—'} €
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                    <button
                      onClick={() => refuserCandidature(c)}
                      disabled={traitId === c.id}
                      style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: '1.5px solid var(--border)', background: 'white', color: 'var(--text-dark)', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: traitId === c.id ? 0.5 : 1 }}
                    >
                      Refuser
                    </button>
                    <button
                      onClick={() => accepterCandidature(c)}
                      disabled={traitId === c.id}
                      style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', opacity: traitId === c.id ? 0.5 : 1 }}
                    >
                      {traitId === c.id ? '…' : '✓ Accepter'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {conversationsVisibles.length === 0 ? (
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--border)', padding: 50, textAlign: 'center' }}>
            <span style={{ fontSize: 50, display: 'block', marginBottom: 16 }}>💬</span>
            <h3 style={{ color: 'var(--navy)', fontSize: 18, fontWeight: 800, marginBottom: 8 }}>
              Aucune conversation
            </h3>
            <p style={{ color: 'var(--text-mid)', fontSize: 14, marginBottom: 20 }}>
              Postulez à une mission pour démarrer une conversation, ou attendez qu'un travailleur réponde à vos annonces.
            </p>
            <Link href="/missions" style={{ color: 'var(--teal)', fontWeight: 700 }}>
              Voir les missions →
            </Link>
          </div>
        ) : (
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--border)', overflow: 'hidden' }}>
            {conversationsVisibles.map((conv, i) => {
              const other = getOther(conv);
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, width: '100%',
                    padding: '16px 20px', cursor: 'pointer', textAlign: 'left',
                    background: 'transparent', border: 'none',
                    borderBottom: i === conversationsVisibles.length - 1 ? 'none' : '1px solid var(--border)',
                    fontFamily: 'inherit',
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--border)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800 }}>
                      {other?.avatar_lettre || (other?.nom || '?').charAt(0).toUpperCase()}
                    </div>
                    {conv.non_lu && (
                      <span style={{ position: 'absolute', top: -2, right: -2, width: 13, height: 13, borderRadius: '50%', background: 'var(--urgent)', border: '2px solid white' }} />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15, fontWeight: conv.non_lu ? 900 : 800, color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {isAdmin ? `${conv.travailleur?.nom || '?'} ↔ ${conv.employeur?.nom || '?'}` : (other?.nom || 'Utilisateur')}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                        {conv.derniere_message_date ? formatTime(conv.derniere_message_date) : ''}
                      </span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                      {conv.missions?.emoji} {conv.missions?.titre}
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--text-mid)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {conv.derniere_message}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}