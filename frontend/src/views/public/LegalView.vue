<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps<{ page: 'confidentialite' | 'conditions' }>()
const MISE_A_JOUR = '29 novembre 2026'
const titre = computed(() =>
  props.page === 'confidentialite' ? 'Politique de confidentialité' : "Conditions d'utilisation",
)
</script>

<template>
  <div class="conteneur" style="max-width: 760px">
    <RouterLink to="/" class="btn lien petit" style="padding-left: 0">‹ Accueil</RouterLink>
    <article class="carte legal">
      <h1>{{ titre }}</h1>
      <p class="doux petit">Dernière mise à jour : {{ MISE_A_JOUR }}</p>

      <template v-if="page === 'confidentialite'">
        <p>
          Garderie 2027 aide les services de garde à tenir le journal quotidien des enfants et à le partager avec leurs
          parents. Nous traitons des renseignements personnels sensibles, notamment ceux d'enfants : leur protection est
          notre priorité. Cette politique s'inspire de la <em>Loi sur la protection des renseignements personnels dans le
          secteur privé</em> du Québec (Loi 25).
        </p>

        <h2>Rôles</h2>
        <p>
          Chaque garderie cliente est responsable des renseignements qu'elle saisit sur les enfants, les parents et son
          personnel. Garderie 2027 agit comme fournisseur de services : nous hébergeons et traitons ces renseignements
          uniquement pour le compte de la garderie et selon ses instructions.
        </p>

        <h2>Renseignements recueillis</h2>
        <ul>
          <li><strong>Comptes</strong> : nom, courriel, téléphone et mot de passe (stocké sous forme chiffrée irréversible).</li>
          <li><strong>Enfants</strong> : prénom, nom, date de naissance, groupe, allergies, restrictions alimentaires, contacts d'urgence et consentement photo.</li>
          <li><strong>Journal</strong> : arrivées, départs, repas, siestes, hygiène, humeur, activités, remarques et photos.</li>
          <li><strong>Facturation</strong> : gérée par Stripe ; nous ne voyons ni ne conservons jamais les numéros de carte.</li>
          <li><strong>Technique</strong> : journaux de sécurité (connexions, modifications importantes) pour prévenir les abus.</li>
        </ul>

        <h2>Utilisation</h2>
        <p>
          Les renseignements servent uniquement à fournir le service : tenue du journal, partage avec les parents
          autorisés, gestion des comptes, facturation et sécurité. Nous ne vendons aucun renseignement, n'affichons aucune
          publicité et n'utilisons pas les données des enfants à d'autres fins.
        </p>

        <h2>Accès et partage</h2>
        <ul>
          <li>Les données de chaque garderie sont strictement isolées des autres garderies.</li>
          <li>Un parent voit uniquement le journal et les photos de ses propres enfants.</li>
          <li>Une photo n'est associée à un enfant que si le consentement photo est accordé dans sa fiche.</li>
          <li>Sous-traitants : hébergement (Railway, Vercel), courriels (Brevo) et paiements (Stripe), liés par des obligations de confidentialité.</li>
        </ul>

        <h2>Sécurité</h2>
        <p>
          Connexions chiffrées (HTTPS), mots de passe hachés, liens de photos signés et temporaires, sessions expirables,
          confirmation du courriel à l'inscription et journalisation des actions sensibles.
        </p>

        <h2>Conservation</h2>
        <p>
          Les renseignements sont conservés tant que la garderie utilise le service. À la fermeture d'un compte, ils sont
          supprimés dans un délai raisonnable, sauf obligation légale de conservation.
        </p>

        <h2>Vos droits</h2>
        <p>
          Vous pouvez demander l'accès à vos renseignements, leur rectification ou leur suppression. Pour les
          renseignements d'un enfant, adressez-vous d'abord à votre garderie. Pour toute question ou plainte, écrivez au
          responsable de la protection des renseignements personnels : <a href="mailto:confidentialite@garderie2027.ca">confidentialite@garderie2027.ca</a>.
        </p>
      </template>

      <template v-else>
        <p>
          En créant un compte ou en utilisant Garderie 2027, vous acceptez les présentes conditions. Si vous les acceptez
          pour le compte d'une garderie, vous déclarez être autorisé à l'engager.
        </p>

        <h2>Le service</h2>
        <p>
          Garderie 2027 est un logiciel en ligne de journal de bord pour services de garde : suivi des enfants, partage
          avec les parents, photos et gestion du personnel. Les fonctionnalités et limites dépendent du forfait choisi.
        </p>

        <h2>Comptes</h2>
        <ul>
          <li>Vous fournissez des renseignements exacts et gardez votre mot de passe confidentiel.</li>
          <li>La garderie est responsable des accès qu'elle accorde à son personnel et aux parents.</li>
          <li>Vous nous avisez sans délai de toute utilisation non autorisée de votre compte.</li>
        </ul>

        <h2>Responsabilités de la garderie</h2>
        <ul>
          <li>Obtenir les consentements requis des parents, notamment pour les photos.</li>
          <li>Saisir des renseignements exacts et pertinents sur les enfants.</li>
          <li>Ne pas utiliser le service à des fins illégales ou contraires à l'intérêt des enfants.</li>
        </ul>

        <h2>Forfaits et paiement</h2>
        <p>
          Les forfaits payants sont facturés d'avance (mensuellement ou annuellement) par Stripe. L'abonnement se
          renouvelle automatiquement et peut être annulé à tout moment depuis « Paramètres » ; il reste actif jusqu'à la fin
          de la période payée. Les prix sont indiqués en dollars canadiens, avant taxes. Un essai gratuit peut être offert
          à l'inscription.
        </p>

        <h2>Disponibilité</h2>
        <p>
          Nous faisons tout notre possible pour que le service soit disponible en tout temps, sans pouvoir le garantir
          sans interruption (maintenance, incidents). Le journal ne remplace pas les registres officiels exigés par la
          réglementation ni la communication directe avec les parents en cas d'urgence.
        </p>

        <h2>Données</h2>
        <p>
          La garderie demeure propriétaire de ses données. Leur traitement est décrit dans la
          <RouterLink to="/confidentialite">politique de confidentialité</RouterLink>.
        </p>

        <h2>Résiliation</h2>
        <p>
          Vous pouvez cesser d'utiliser le service à tout moment. Nous pouvons suspendre un compte en cas de non-paiement
          ou de manquement grave aux présentes conditions.
        </p>

        <h2>Modifications et droit applicable</h2>
        <p>
          Nous pouvons modifier ces conditions ; les changements importants seront annoncés à l'avance. Les présentes
          conditions sont régies par les lois du Québec et du Canada. Questions :
          <a href="mailto:bonjour@garderie2027.ca">bonjour@garderie2027.ca</a>.
        </p>
      </template>
    </article>
  </div>
</template>

<style scoped>
.legal {
  padding: 2rem 2.2rem;
  line-height: 1.65;
}
.legal h1 {
  margin-bottom: 0.2rem;
}
.legal h2 {
  font-size: 1.05rem;
  margin: 1.6rem 0 0.4rem;
}
.legal ul {
  padding-left: 1.2rem;
}
.legal li {
  margin: 0.3rem 0;
}
@media (max-width: 500px) {
  .legal {
    padding: 1.4rem 1.1rem;
  }
}
</style>
