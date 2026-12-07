import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: "Pour les Auto-entrepreneurs — développez votre activité",
  description: "Auto-entrepreneur : trouvez de nouveaux clients, soyez contacté directement et développez votre réputation, pour vos missions chez les particuliers comme chez les professionnels.",
  alternates: { canonical: "/auto-entrepreneurs/avantages" },
};

export default function AutoEntrepreneursAvantagesPage() {
  return (
    <>
      <Header />

      <section className="page-hero">
        <div className="container">
          <h1>Développez votre activité <span className="teal-text">d&apos;auto-entrepreneur</span> 🧾</h1>
          <p>Trouvez de nouveaux clients et développez votre réputation, pour vos missions chez les particuliers comme chez les professionnels.</p>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' }}>
            <Link href="/inscription?type=autoentrepreneur" className="btn-primary" style={{ padding: '16px 28px', fontSize: 14 }}>
              Créer mon compte
            </Link>
            <Link href="/auto-entrepreneurs" style={{ padding: '16px 28px', borderRadius: 12, background: 'white', color: 'var(--navy)', border: '1.5px solid var(--border)', fontWeight: 800, fontSize: 14 }}>
              Voir les profils en ligne
            </Link>
          </div>
        </div>
      </section>

      <section className="page-content">
        <div className="content-grid">
          <div className="content-text">
            <h2>Particuliers ET professionnels 🤝</h2>
            <p>Contrairement à un compte travailleur classique, votre statut d&apos;auto-entrepreneur vous permet de répondre aussi bien aux missions publiées par des particuliers qu&apos;à celles des professionnels.</p>
            <ul>
              <li>Accès à toutes les missions, particuliers compris</li>
              <li>Aucune limite de statut sur les annonces</li>
              <li>Développez une clientèle variée</li>
              <li>0% de commission sur vos gains</li>
            </ul>
          </div>
          <div className="content-visual dark">
            <span className="big-emoji">🤝</span>
            <h3>Double audience</h3>
            <p>Plus de missions accessibles pour vous.</p>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-visual">
            <span className="big-emoji">👤</span>
            <h3>Profil public</h3>
            <p>Bio, compétences, tarif, avis : tout est visible.</p>
          </div>
          <div className="content-text">
            <h2>Soyez contacté directement 📞</h2>
            <p>Votre profil public met en avant votre métier, vos compétences, votre tarif horaire et les avis de vos clients. Pas besoin d&apos;attendre qu&apos;une mission soit publiée : les clients vous contactent directement.</p>
            <ul>
              <li>Fiche profil complète et personnalisable</li>
              <li>Avis et notes affichés publiquement</li>
              <li>Messagerie intégrée pour échanger avec vos prospects</li>
              <li>Mission établie directement depuis la conversation</li>
            </ul>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-text">
            <h2>Boostez votre visibilité ⚡</h2>
            <p>Un pack de visibilité optionnel vous donne un accès prioritaire aux nouvelles missions publiées, pour ne jamais manquer une opportunité.</p>
            <ul>
              <li>Accès prioritaire aux nouvelles annonces</li>
              <li>9,99 €/mois sans engagement</li>
              <li>Résiliable à tout moment</li>
              <li>100% optionnel</li>
            </ul>
          </div>
          <div className="content-visual dark">
            <span className="big-emoji">⚡</span>
            <h3>Pack Visibilité</h3>
            <p>Pour ne rater aucune opportunité.</p>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-visual">
            <span className="big-emoji">🏅</span>
            <h3>Montez les niveaux</h3>
            <p>Plus vous travaillez, plus vous êtes visible.</p>
          </div>
          <div className="content-text">
            <h2>Système d&apos;XP et badges 🏆</h2>
            <p>Plus vous réalisez de missions, plus vous gagnez d&apos;XP et déverrouillez des badges qui vous font remonter dans les recherches.</p>
            <ul>
              <li>Niveaux de Bronze à Diamant</li>
              <li>Classement local et national</li>
              <li>Badges liés à votre sérieux et votre fiabilité</li>
              <li>Plus de visibilité au fil de vos missions</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="missions-section" style={{ paddingTop: 60 }}>
        <div className="cta-box">
          <span className="cta-emoji">🚀</span>
          <div className="cta-text">
            <h3>Prêt à développer votre activité ?</h3>
            <p>Créez votre profil gratuitement et soyez visible dès aujourd&apos;hui.</p>
          </div>
          <Link href="/inscription?type=autoentrepreneur" className="btn-primary">Créer mon compte →</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
