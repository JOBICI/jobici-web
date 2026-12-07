import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-04-22.dahlia',
  });

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) return NextResponse.json({ error: 'No signature' }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error('[webhook] Invalid signature', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const { offerId, missionId, candidatureId, montantTravailleur, userId } = session.metadata || {};

    // Paiement à l'acceptation d'un candidat par un particulier (escrow) : finalise
    // réellement l'acceptation (jusque-là en attente de paiement) et bloque l'argent
    // chez Jobici jusqu'à la validation de la mission. Pas de ligne user_purchases ici.
    if (offerId === 'mission_escrow' && missionId && candidatureId) {
      const montantParticulier = (session.amount_total ?? 0) / 100;
      const montantTravailleurNum = Number(montantTravailleur ?? 0);

      const { data: cand } = await supabaseAdmin
        .from('candidatures')
        .select('travailleur_id')
        .eq('id', candidatureId)
        .single();

      await supabaseAdmin.from('candidatures').update({ statut: 'acceptee' }).eq('id', candidatureId);
      await supabaseAdmin.from('missions').update({
        statut: 'pourvue',
        paiement_statut: 'bloque',
        montant_particulier: montantParticulier,
        montant_travailleur: montantTravailleurNum,
        commission_totale: Math.round((montantParticulier - montantTravailleurNum) * 100) / 100,
        paiement_bloque_at: new Date().toISOString(),
        stripe_payment_intent_id: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null,
      }).eq('id', missionId);

      if (cand?.travailleur_id) {
        const { data: travailleurProfile } = await supabaseAdmin
          .from('profiles')
          .select('push_token')
          .eq('id', cand.travailleur_id)
          .single();
        if (travailleurProfile?.push_token) {
          await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: travailleurProfile.push_token,
              sound: 'default',
              title: '✅ Candidature acceptée !',
              body: 'Le particulier a payé — la mission est confirmée.',
              data: { type: 'reponse', travailleurId: cand.travailleur_id, accepte: true },
            }),
          });
        }
      }

      return NextResponse.json({ received: true });
    }

    if (userId && offerId) {
      await supabaseAdmin.from('user_purchases').insert({
        user_id: userId,
        offer_id: offerId,
        mission_id: missionId || null,
        stripe_session_id: session.id,
        amount: (session.amount_total ?? 0) / 100,
        status: 'active',
        created_at: new Date().toISOString(),
      });

      // XP bonus pour les travailleurs qui s'abonnent au pack visibilité
      if (offerId === 'pack_visibilite_travailleur') {
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('xp_total')
          .eq('id', userId)
          .single();

        const newXp = (profile?.xp_total ?? 0) + 200;
        const niveau = newXp >= 2000 ? 5 : newXp >= 1000 ? 4 : newXp >= 500 ? 3 : newXp >= 200 ? 2 : 1;

        await supabaseAdmin
          .from('profiles')
          .update({ xp_total: newXp, niveau })
          .eq('id', userId);
      }
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object as Stripe.Subscription;
    const userId = sub.metadata?.userId;
    if (userId) {
      await supabaseAdmin
        .from('user_purchases')
        .update({ status: 'cancelled' })
        .eq('user_id', userId)
        .eq('stripe_session_id', sub.id);
    }
  }

  return NextResponse.json({ received: true });
}
