import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: "Pour les Travailleurs — trouvez des missions",
  description: "Étudiants et travailleurs : trouvez des missions flexibles et rémunérées près de chez vous, chez des particuliers et des professionnels.",
  alternates: { canonical: "/travailleurs" },
};

export default function TravailleursPage() {
  return (
    <>
      <Header />

      <section className="page-hero">
        <div className="container">
          <h1>Trouvez des missions <span className="teal-text">près de chez vous</span> 👥</h1>
          <p>Étudiant, jeune actif, en recherche d'emploi ? Jobici vous connecte aux missions ponctuelles près de chez vous.</p>
        </div>
      </section>

      <section className="page-content">
        <div className="content-grid">
          <div className="content-text">
            <h2>Combien gardez-vous sur une mission ? 💸</h2>
            <p>Vous gardez toujours <strong>100% du tarif négocié</strong>, que la mission soit chez un professionnel ou un particulier. C'est le client qui règle la commission Jobici (15%), en plus du tarif — jamais prélevée sur ce que vous recevez.</p>
            <ul>
              <li>100% du tarif sur les missions pros</li>
              <li>100% du tarif sur les missions particuliers</li>
              <li>Pas de frais cachés</li>
              <li>Tarification transparente</li>
            </ul>
          </div>
          <div className="content-visual">
            <span className="big-emoji">💰</span>
            <h3>Toujours 100% pour vous</h3>
            <p>Le client paie la commission, vous recevez l'intégralité du tarif.</p>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-visual dark">
            <span className="big-emoji">💶</span>
            <h3>Réglé directement</h3>
            <p>Simple, sans intermédiaire de paiement.</p>
          </div>
          <div className="content-text">
            <h2>Payé directement, en toute simplicité 💶</h2>
            <p>Vous êtes réglé directement par la personne ou l&apos;entreprise pour qui vous réalisez la mission, selon les modalités que vous convenez ensemble.</p>
            <ul>
              <li>Aucune carte bancaire stockée par Jobici</li>
              <li>Pas de frais cachés ni d&apos;abonnement obligatoire</li>
              <li>Commission facturée séparément pour les missions particuliers</li>
              <li>Missions chez des particuliers et des professionnels ouvertes à tous</li>
            </ul>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-text">
            <h2>Système d'XP et badges 🏆</h2>
            <p>Plus vous travaillez, plus vous gagnez d'XP et déverrouillez des badges qui vous font passer dans les premières positions des recherches.</p>
            <ul>
              <li>Niveaux de Bronze à Diamant</li>
              <li>20 badges à débloquer</li>
              <li>Classement local et national</li>
              <li>Récompenses pour votre fidélité</li>
            </ul>
          </div>
          <div className="content-visual">
            <span className="big-emoji">🏅</span>
            <h3>Montez les niveaux</h3>
            <p>Plus vous travaillez, plus vous êtes visible.</p>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-visual dark">
            <span className="big-emoji">🎒</span>
            <h3>Spécial étudiants</h3>
            <p>Trouvez des jobs flexibles pour votre planning.</p>
          </div>
          <div className="content-text">
            <h2>Accessible dès 16 ans 🎓</h2>
            <p>Vous êtes lycéen et cherchez un petit boulot ? Jobici vous permet de travailler dès <strong>16 ans avec autorisation parentale</strong>, dans le respect strict du Code du travail.</p>
            <ul>
              <li>Missions adaptées à votre âge</li>
              <li>Heures de travail limitées légalement</li>
              <li>SMIC minimum garanti</li>
              <li>Autorisation parentale numérique</li>
            </ul>
          </div>
        </div>
      </section>

      <section style={{ background: 'white', padding: '80px 0' }}>
        <div className="container">
          <h2 className="section-title">Quelles missions pouvez-vous trouver ?</h2>
          <p className="section-subtitle">Une grande variété de missions, du ponctuel au long terme.</p>

          <div className="features-grid" style={{ marginTop: 40 }}>
            {[
              { emoji: '🧹', titre: 'Ménage',           desc: 'Particuliers, locations courte durée, bureaux' },
              { emoji: '🌿', titre: 'Jardinage',        desc: 'Tonte, entretien, plantations' },
              { emoji: '👶', titre: 'Garde d\'enfants', desc: 'Baby-sitting, accompagnement, sortie école' },
              { emoji: '📦', titre: 'Déménagement',     desc: 'Aide au chargement/déchargement, transport' },
              { emoji: '🛵', titre: 'Livraison',        desc: 'Courses, repas, colis' },
              { emoji: '📚', titre: 'Cours particuliers', desc: 'Soutien scolaire, langues, musique' },
              { emoji: '🛍️', titre: 'Vente / Boutique',  desc: 'Renfort en boutique, conseils clients' },
              { emoji: '🍽️', titre: 'Restauration',      desc: 'Service, cuisine, plonge' },
            ].map(c => (
              <div key={c.titre} className="feature-card">
                <span className="feature-emoji">{c.emoji}</span>
                <h3>{c.titre}</h3>
                <p>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="missions-section" style={{ paddingTop: 60 }}>
        <div className="cta-box">
          <span className="cta-emoji">🚀</span>
          <div className="cta-text">
            <h3>Prêt à trouver votre première mission ?</h3>
            <p>Inscrivez-vous gratuitement et accédez immédiatement aux missions disponibles près de chez vous.</p>
          </div>
          <Link href="/inscription?type=worker" className="btn-primary">S'inscrire gratuitement →</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
