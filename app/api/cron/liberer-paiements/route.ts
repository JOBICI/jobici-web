import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// Déblocage automatique de l'argent bloqué (escrow) sur les missions particulier
// quand le particulier n'a ni validé ("Terminée") ni signalé de problème 3 jours
// après le paiement — comme sur Vinted, pour ne pas bloquer indéfiniment l'argent
// du travailleur. Déclenché quotidiennement par Vercel Cron (voir vercel.json),
// protégé par CRON_SECRET.
export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2026-04-22.dahlia' });
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const seuil = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const { data: missions } = await supabaseAdmin
    .from('missions')
    .select('id, montant_travailleur')
    .eq('paiement_statut', 'bloque')
    .lt('paiement_bloque_at', seuil);

  const resultats: Record<string, string> = {};

  for (const mission of missions ?? []) {
    try {
      const { data: candidature } = await supabaseAdmin
        .from('candidatures')
        .select('travailleur_id')
        .eq('mission_id', mission.id)
        .in('statut', ['terminee', 'acceptee'])
        .maybeSingle();

      const { data: worker } = await supabaseAdmin
        .from('profiles')
        .select('stripe_connect_account_id')
        .eq('id', candidature?.travailleur_id ?? '')
        .maybeSingle();

      const destAccount = worker?.stripe_connect_account_id as string | null | undefined;
      const montant = Number(mission.montant_travailleur ?? 0);
      if (!destAccount || montant <= 0) {
        resultats[mission.id] = 'compte Stripe Connect ou montant manquant';
        continue;
      }

      const transfer = await stripe.transfers.create({
        amount: Math.round(montant * 100),
        currency: 'eur',
        destination: destAccount,
        metadata: { mission_id: mission.id, liberation: 'automatique' },
      });

      await supabaseAdmin
        .from('missions')
        .update({ paiement_statut: 'libere', stripe_transfer_id: transfer.id })
        .eq('id', mission.id);

      await supabaseAdmin
        .from('candidatures')
        .update({ statut: 'terminee' })
        .eq('mission_id', mission.id)
        .neq('statut', 'terminee');

      resultats[mission.id] = 'libere';
    } catch (err) {
      resultats[mission.id] = err instanceof Error ? err.message : 'erreur inconnue';
    }
  }

  return NextResponse.json({ traitees: Object.keys(resultats).length, resultats });
}
