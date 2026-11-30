import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

const MESSAGES: Record<string, string> = {
  isNotEmpty: 'est requis',
  isDefined: 'est requis',
  isEmail: 'doit être un courriel valide',
  minLength: 'est trop court',
  maxLength: 'est trop long',
  isString: 'doit être un texte',
  isInt: 'doit être un nombre entier',
  isNumber: 'doit être un nombre',
  isBoolean: 'doit être vrai ou faux',
  isEnum: "n'est pas une valeur permise",
  isIn: "n'est pas une valeur permise",
  isDateString: 'doit être une date valide',
  matches: "n'est pas au bon format",
  isArray: 'doit être une liste',
  min: 'est trop petit',
  max: 'est trop grand',
  arrayNotEmpty: 'ne doit pas être vide',
  arrayUnique: 'contient des doublons',
  arrayMaxSize: 'contient trop d’éléments',
  isObject: 'doit être un objet',
  whitelistValidation: "n'est pas un champ permis",
};

/** Noms lisibles des champs dans les messages d'erreur. */
const LIBELLES: Record<string, string> = {
  nomGarderie: 'nom de la garderie',
  motDePasse: 'mot de passe',
  prenom: 'prénom',
  dateNaissance: 'date de naissance',
  telephone: 'téléphone',
  heuresOuverture: "heures d'ouverture",
  fuseauHoraire: 'fuseau horaire',
  enfantIds: 'enfants',
  groupeId: 'groupe',
  nouveau: 'nouveau mot de passe',
  actuel: 'mot de passe actuel',
};

const PRIORITE = [
  'isNotEmpty',
  'isDefined',
  'isString',
  'isInt',
  'isNumber',
  'isBoolean',
  'isEmail',
  'isDateString',
];

function aplatir(erreurs: ValidationError[], parent = ''): string[] {
  return erreurs.flatMap((e) => {
    const champ = parent
      ? `${parent}.${e.property}`
      : (LIBELLES[e.property] ?? e.property);
    const contraintes = Object.keys(e.constraints ?? {});
    // Champ absent : « requis » ; sinon le type avant la longueur.
    const principale =
      e.value === undefined || e.value === null || e.value === ''
        ? (contraintes.find(
            (c) => !['minLength', 'maxLength', 'min', 'max'].includes(c),
          ) ?? contraintes[0])
        : (PRIORITE.find((c) => contraintes.includes(c)) ?? contraintes[0]);
    const requis = e.value === undefined || e.value === null || e.value === '';
    // Contrainte non traduite : on garde son message (messages personnalisés des DTO).
    const propres = !principale
      ? []
      : MESSAGES[principale]
        ? [
            `Le champ « ${champ} » ${requis && MESSAGES[principale] !== MESSAGES.isEmail ? 'est requis' : MESSAGES[principale]}.`,
          ]
        : [e.constraints![principale]!];
    return [...propres, ...aplatir(e.children ?? [], champ)];
  });
}

export const validationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (erreurs) =>
    new BadRequestException({
      statusCode: 400,
      message: aplatir(erreurs),
      error: 'Requête invalide',
    }),
});
