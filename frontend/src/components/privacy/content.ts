export type PrivacyLocale = 'es' | 'en';

export function privacyLocaleFromQuery(lang: string | string[] | undefined): PrivacyLocale {
  return lang === 'en' ? 'en' : 'es';
}

type Section = { id: string; title: string; paragraphs: string[] };
type Content = { eyebrow: string; title: string; intro: string; updated: string; sections: Section[]; contact: string; providers: string };

export const privacyContent: Record<PrivacyLocale, Content> = {
  es: {
    eyebrow: '{brand} / Privacidad',
    title: 'Política de privacidad',
    intro: 'Esta página explica cómo {name} trata los datos que compartes al solicitar contacto o comentar en {domain}.',
    updated: 'Versión de revisión: diciembre de 2026',
    sections: [
      { id: 'data', title: 'Qué datos recibo', paragraphs: [
        'En las solicitudes de proyecto R4 recibo tu nombre, correo, categoría, respuestas del asistente, descripción y, si decides incluirlos, país, teléfono y presupuesto orientativo. En las solicitudes de llamada recibo nombre, correo, motivo, disponibilidad, zona horaria y mensaje opcional. Registro la fecha y versión del consentimiento y el estado necesario para procesar la solicitud.',
        'El formulario de contacto anterior recibe nombre, correo y mensaje. Si comentas en el blog, recibo nombre, correo y comentario; el correo no se muestra públicamente y los comentarios requieren moderación.',
      ] },
      { id: 'purpose', title: 'Para qué los uso', paragraphs: [
        'Uso estos datos para leer tu consulta, responderte, coordinar una conversación y proteger los formularios frente al abuso. El consentimiento R4 r4-v1 cubre únicamente esta comunicación: no supone una suscripción comercial.',
        'Una solicitud de llamada pide coordinación; no reserva automáticamente una hora. WhatsApp se ofrece solo como continuación opcional tras aceptar una solicitud y no envía mensajes por sí solo.',
        'Si aceptas analítica, se carga Google Tag Manager para medir interacciones con categorías y valores predefinidos, sin enviar nombres, correos, teléfonos ni respuestas de contacto. La elección se guarda en este navegador y puedes cambiarla desde «Privacidad y analítica»; si rechazas, el contenedor no se carga.',
      ] },
      { id: 'providers', title: 'Proveedores', paragraphs: [
        'Las solicitudes se registran en la base de datos del sitio. Uso Resend para enviar la notificación de contacto; recibe la información necesaria para dirigir y componer ese correo. Uso Google reCAPTCHA v3 para evaluar el riesgo de abuso: el navegador obtiene un token y el servidor verifica el resultado con Google. Estos proveedores tratan datos de acuerdo con sus propias condiciones y políticas.',
      ] },
      { id: 'retention', title: 'Conservación', paragraphs: [
        'Para consultas comerciales que no se concretan, propongo conservar los registros hasta 12 meses. El plazo definitivo, las excepciones aplicables y el procedimiento de eliminación siguen pendientes de validación legal. Hoy no existe un borrado automático basado en ese plazo; no se debe interpretar esta propuesta como una eliminación ya implementada.',
        'Las solicitudes que se conviertan en una relación profesional y los comentarios del blog pueden requerir criterios diferentes, aún pendientes de definición.',
      ] },
      { id: 'rights', title: 'Tus solicitudes', paragraphs: [
        'Puedes pedir acceso, corrección o eliminación de los datos que compartiste escribiendo a {email}. Indica la dirección de correo que usaste para que pueda localizar tu solicitud y verificar que te pertenece. No envíes contraseñas ni información sensible en el primer mensaje.',
      ] },
    ],
    contact: 'Escribir a {email}',
    providers: 'Políticas de los proveedores',
  },
  en: {
    eyebrow: '{brand} / Privacy',
    title: 'Privacy policy',
    intro: 'This page explains how {name} handles the information you share when requesting contact or commenting on {domain}.',
    updated: 'Review version: December 2026',
    sections: [
      { id: 'data', title: 'Information I receive', paragraphs: [
        'For R4 project requests, I receive your name, email address, category, assistant answers, project description and, if you choose to provide them, country, phone number and indicative budget. For call requests, I receive your name, email, reason, availability, time zone and optional message. I record the date and version of consent and the status needed to process the request.',
        'The existing contact form receives your name, email and message. If you comment on the blog, I receive your name, email and comment; the email is not shown publicly and comments are moderated.',
      ] },
      { id: 'purpose', title: 'How I use it', paragraphs: [
        'I use this information to review your enquiry, reply, coordinate a conversation and protect the forms from abuse. R4 consent r4-v1 covers this communication only; it does not subscribe you to marketing messages.',
        'A call request asks to coordinate a time; it does not automatically book an appointment. WhatsApp is offered only as an optional continuation after a request is accepted and does not send a message automatically.',
        'If you accept analytics, Google Tag Manager loads to measure interactions using predefined categories and values, without sending names, email addresses, phone numbers or contact answers. Your choice is stored in this browser and you can change it through “Privacy and analytics”; if you decline, the container is not loaded.',
      ] },
      { id: 'providers', title: 'Service providers', paragraphs: [
        'Requests are stored in the site database. I use Resend to send contact notifications; it receives the information needed to address and compose that email. I use Google reCAPTCHA v3 to assess abuse risk: the browser obtains a token and the server verifies the result with Google. These providers process data under their own terms and policies.',
      ] },
      { id: 'retention', title: 'Retention', paragraphs: [
        'For commercial enquiries that do not become projects, I propose retaining records for up to 12 months. The final period, applicable exceptions and deletion process still require legal review. There is currently no automatic deletion based on that period; this proposal should not be read as an implemented deletion schedule.',
        'Requests that become part of a professional relationship and blog comments may need different rules, which have yet to be defined.',
      ] },
      { id: 'rights', title: 'Your requests', paragraphs: [
        'You can ask to access, correct or delete information you shared by writing to {email}. Please identify the email address you used so I can locate your request and verify it belongs to you. Do not include passwords or sensitive information in your first message.',
      ] },
    ],
    contact: 'Email {email}',
    providers: 'Provider policies',
  },
};

import type { SiteConfig } from '@/data/config';

export function resolvedPrivacyContent(locale: PrivacyLocale, config: Partial<SiteConfig>): Content {
  const source = privacyContent[locale];
  const name = config.site_name?.trim() || (locale === 'en' ? 'the site owner' : 'el responsable del sitio');
  const brand = config.site_name?.trim() || (locale === 'en' ? 'Site' : 'Sitio');
  let domain = locale === 'en' ? 'this site' : 'este sitio';
  try { if (config.site_domain) domain = new URL(config.site_domain).hostname; } catch { /* Unconfigured origin. */ }
  const email = config.site_email?.trim() || (locale === 'en' ? 'the configured contact address' : 'la dirección de contacto configurada');
  const replace = (value: string) => value
    .replaceAll('{email}', email)
    .replaceAll('{name}', name)
    .replaceAll('{brand}', brand)
    .replaceAll('{domain}', domain);
  return {
    ...source,
    eyebrow: replace(source.eyebrow), intro: replace(source.intro),
    contact: config.site_email?.trim() ? replace(source.contact) : (locale === 'en' ? 'Contact address pending configuration' : 'Dirección de contacto pendiente de configuración'),
    sections: source.sections.map(section => ({ ...section, paragraphs: section.paragraphs.map(replace) })),
  };
}
