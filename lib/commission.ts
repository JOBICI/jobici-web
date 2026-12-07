// lib/commission.ts — Calcul de la commission Jobici
//
// Pro (employer/autoentrepreneur) : 20% le 1er mois puis 15% les mois suivants
// si Jobici rédige le contrat, sinon 15% chaque mois. Facturée manuellement, hors app.
// Particulier : commission de 15% payée intégralement par le particulier (modèle
// Vinted) — le travailleur reçoit 100% du tarif. Calculée et collectée via Stripe
// par la fonction serveur mission-paiement — voir calculerEscrowParticulier, qui
// ne sert ici qu'à l'aperçu affiché avant paiement (les montants définitifs
// viennent toujours de la réponse du serveur).
//
// Dupliqué du fichier du même nom dans le dépôt mobile (Jobici-playstore) — deux
// codebases séparées, formule tenue manuellement synchronisée entre les deux.

export function calculerCommission(params: {
  tarif: number;
  dureeMois: number;
  avecContrat: boolean;
  isParticulier: boolean;
}): number {
  const { tarif, dureeMois, avecContrat, isParticulier } = params;
  const mois = Math.max(1, dureeMois || 1);

  if (isParticulier) {
    return Math.round(tarif * 0.15);
  }

  const taux = avecContrat ? 0.20 + 0.15 * (mois - 1) : 0.15 * mois;
  return Math.round(tarif * taux);
}

// Aperçu des montants de l'escrow pour une mission particulier↔travailleur : le
// particulier paie tarif + 15%, le travailleur reçoit 100% du tarif. Même formule
// que la fonction serveur mission-paiement (source de vérité pour le paiement réel).
export function calculerEscrowParticulier(tarif: number): {
  montantParticulier: number;
  montantTravailleur: number;
  commissionTotale: number;
} {
  const commissionTotale = Math.round(tarif * 0.15);
  return {
    montantParticulier: tarif + commissionTotale,
    montantTravailleur: tarif,
    commissionTotale,
  };
}

// Libellés affichés pour missions.paiement_statut (missions particulier↔travailleur
// uniquement — toujours NULL pour une mission pro, qui ne passe pas par l'escrow).
export const PAIEMENT_STATUT_LABELS: Record<string, string> = {
  en_attente_paiement: 'Paiement en attente',
  bloque: 'Paiement sécurisé — le travailleur peut commencer',
  libere: 'Le travailleur a été payé',
  en_litige: 'Litige en cours',
  echec_paiement: 'Le paiement a échoué, réessayez',
};
