import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

const echapper = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );

/** Gabarit HTML (tableaux + styles en ligne : compatible Gmail, Outlook, mobile). */
function gabaritHtml(
  titre: string,
  texte: string,
  lien: string | undefined,
  libelleBouton: string,
) {
  const paragraphes = echapper(texte)
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155">${p.replace(/\n/g, '<br>')}</p>`,
    )
    .join('');
  const bouton = lien
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0"><tr><td style="border-radius:10px;background:#5b4bdb">
<a href="${echapper(lien)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${echapper(libelleBouton)}</a>
</td></tr></table>
<p style="margin:0 0 8px;font-size:12px;color:#94a3b8">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :</p>
<p style="margin:0;font-size:12px;word-break:break-all"><a href="${echapper(lien)}" style="color:#5b4bdb">${echapper(lien)}</a></p>`
    : '';
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${echapper(titre)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0">
<tr><td style="padding:24px 32px;border-bottom:1px solid #e2e8f0">
<span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;background:#5b4bdb;border-radius:9px;color:#fff;font-weight:700;font-size:15px;vertical-align:middle">G</span>
<span style="font-size:17px;font-weight:700;color:#0f172a;vertical-align:middle;margin-left:8px">Garderie 2027</span>
</td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 20px;font-size:20px;line-height:1.3;color:#0f172a">${echapper(titre)}</h1>
${paragraphes}${bouton}
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8">
— L'équipe Garderie 2027<br>Vous recevez ce courriel parce qu'un compte Garderie 2027 est associé à votre adresse.
</td></tr>
</table></td></tr></table></body></html>`;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger('Courriel');
  private readonly transport: Transporter | null;
  private readonly expediteur: string;
  private readonly cleApiBrevo?: string;
  readonly frontendUrl: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    this.expediteur =
      config.get<string>('MAIL_FROM') ??
      'Garderie 2027 <no-reply@garderie2027.ca>';
    this.frontendUrl =
      config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173';
    // API HTTPS Brevo : contourne les ports SMTP bloqués par l'hébergeur
    this.cleApiBrevo = config.get<string>('BREVO_API_KEY') || undefined;
    const port = Number(config.get('SMTP_PORT') ?? 587);
    this.transport = host
      ? createTransport({
          host,
          port,
          // SSL direct sur 465, STARTTLS sur 587
          secure: port === 465,
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 30000,
          auth: {
            user: config.get('SMTP_USER'),
            // Les mots de passe d'application Google s'affichent avec des espaces
            pass: config.get('SMTP_PASSWORD')?.replace(/\s/g, ''),
          },
        })
      : null;
  }

  /** Vrai si aucun envoi n'est configuré : les courriels sont seulement affichés dans la console. */
  get modeConsole() {
    return !this.transport && !this.cleApiBrevo;
  }

  async envoyer(
    destinataire: string,
    sujet: string,
    texte: string,
    lien?: string,
    libelleBouton = 'Ouvrir Garderie 2027',
  ) {
    const corps = lien
      ? `${texte}\n\n${lien}\n\n— L'équipe Garderie 2027`
      : `${texte}\n\n— L'équipe Garderie 2027`;
    const html = gabaritHtml(sujet, texte, lien, libelleBouton);
    if (this.cleApiBrevo) {
      await this.envoyerBrevo(destinataire, sujet, corps, html);
      return;
    }
    if (!this.transport) {
      this.logger.log(`\nÀ : ${destinataire}\nSujet : ${sujet}\n${corps}`);
      return;
    }
    try {
      await this.transport.sendMail({
        from: this.expediteur,
        to: destinataire,
        subject: sujet,
        text: corps,
        html,
      });
    } catch (e) {
      this.logger.error(
        `Échec de l'envoi à ${destinataire} : ${(e as Error).message}`,
      );
    }
  }

  /** Envoi via l'API HTTPS de Brevo (port 443, jamais bloqué par les hébergeurs). */
  private async envoyerBrevo(
    destinataire: string,
    sujet: string,
    texte: string,
    html: string,
  ) {
    // MAIL_FROM au format « Nom <courriel> » ou « courriel » seul
    const m = /^(?:"?([^"<]*)"?\s*)?<?([^<>\s]+@[^<>\s]+)>?$/.exec(
      this.expediteur.trim(),
    );
    const sender = {
      name: (m?.[1] ?? 'Garderie 2027').trim() || 'Garderie 2027',
      email: m?.[2] ?? this.expediteur,
    };
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': this.cleApiBrevo!,
          'Content-Type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender,
          to: [{ email: destinataire }],
          subject: sujet,
          textContent: texte,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        this.logger.error(
          `Échec de l'envoi à ${destinataire} : Brevo ${res.status} ${await res.text()}`,
        );
      }
    } catch (e) {
      this.logger.error(
        `Échec de l'envoi à ${destinataire} : ${(e as Error).message}`,
      );
    }
  }
}
