/**
 * Política de Privacidad de PPT HR Solutions SpA.
 * El texto es legal: mantener sincronizado con el documento vigente.
 *
 * VERSION_POLITICA se envía junto al consentimiento para dejar registrado
 * QUÉ versión aceptó cada persona (respaldo ante la Ley 21.719). Súbela cada
 * vez que cambie el texto.
 */

export const VERSION_POLITICA = "2026-07";
export const FECHA_POLITICA = "julio 2026";

export const legalFooter =
  "PPT HR Solutions SpA · RUT 78.435.752-K · Av. Consistorial 5110, Peñalolén, Santiago · contacto@ppthr.cl";

export interface SeccionPolitica {
  n: number;
  titulo: string;
  parrafos?: string[];
  items?: string[];
  cierre?: string;
}

export const seccionesPolitica: SeccionPolitica[] = [
  {
    n: 1,
    titulo: "Responsable de tus datos",
    parrafos: [
      "El responsable del tratamiento de tus datos personales es PPT HR Solutions SpA, RUT 78.435.752-K, con domicilio en Av. Consistorial 5110, Peñalolén, Santiago, Chile. Para cualquier consulta sobre tus datos, escríbenos a contacto@ppthr.cl.",
    ],
  },
  {
    n: 2,
    titulo: "Qué datos recogemos",
    items: [
      "Datos de identificación y contacto: nombre, cargo, empresa o razón social, RUT, correo electrónico, teléfono, sector o rubro y tamaño de la empresa.",
      "Datos del diagnóstico: las respuestas que entregas sobre la gestión de tu empresa, y el resultado asociado.",
      "Mensajes que nos envías: el contenido de las consultas que escribes en nuestro formulario de contacto.",
    ],
    cierre: "Solo pedimos los datos necesarios para prestarte el servicio.",
  },
  {
    n: 3,
    titulo: "Para qué los usamos",
    items: [
      "Realizar el diagnóstico contratado.",
      "Generar y enviarte tu Informe de Diagnóstico.",
      "Contactarte para entregarte el informe y, si corresponde, presentarte nuestros servicios.",
    ],
    cierre:
      "No usamos tus datos para una finalidad distinta a las aquí informadas sin tu autorización.",
  },
  {
    n: 4,
    titulo: "Base del tratamiento",
    parrafos: [
      "Tratamos tus datos sobre la base de tu consentimiento, que entregas al marcar la casilla y enviar el formulario. Puedes retirarlo en cualquier momento (ver punto 7).",
    ],
  },
  {
    n: 5,
    titulo: "Con quién los compartimos",
    parrafos: [
      "No vendemos ni cedemos tus datos con fines comerciales. Todos tus datos, tanto los del diagnóstico como los del formulario de contacto, se almacenan y procesan en servidores contratados por nosotros en Chile. Los correos de notificación se envían desde nuestro propio servidor de correo, sin pasar por intermediarios externos.",
      "No utilizamos servicios de terceros que traten tus datos fuera de Chile. Nuestro proveedor de alojamiento en Chile actúa por encargo nuestro, bajo contrato y obligación de confidencialidad. Solo entregaríamos tus datos a una autoridad competente cuando la ley lo exija.",
      "Si en el futuro incorporáramos algún proveedor que trate datos fuera de Chile, te lo informaríamos y nos aseguraríamos de que ese tratamiento cuente con garantías de protección adecuadas, conforme a la legislación vigente.",
    ],
  },
  {
    n: 6,
    titulo: "Por cuánto tiempo los guardamos",
    parrafos: [
      "Conservamos tus datos mientras dure la relación y hasta 24 meses después de nuestro último contacto, salvo que la ley exija conservarlos por más tiempo o que solicites su eliminación antes.",
    ],
  },
  {
    n: 7,
    titulo: "Tus derechos",
    parrafos: [
      "Como titular de los datos, puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión (eliminación), oposición y portabilidad. Para hacerlo, escríbenos a contacto@ppthr.cl indicando tu solicitud. Responderemos en los plazos que establece la ley. Si no quedas conforme, puedes recurrir ante la Agencia de Protección de Datos Personales.",
    ],
  },
  {
    n: 8,
    titulo: "Seguridad y notificación de incidentes",
    parrafos: [
      "Aplicamos medidas técnicas y organizativas razonables para proteger tus datos frente a accesos no autorizados, pérdida o uso indebido.",
      "Si ocurriera una vulneración de seguridad que afecte tus datos personales, te lo informaremos a ti y a la autoridad competente sin dilación indebida, en los términos que exige la ley.",
    ],
  },
  {
    n: 9,
    titulo: "Decisiones automatizadas",
    parrafos: [
      "El resultado del diagnóstico es orientativo. Tu Informe es revisado y enviado por una persona de nuestro equipo; no tomamos decisiones que te afecten significativamente de forma exclusivamente automática.",
    ],
  },
  {
    n: 10,
    titulo: "Menores de edad",
    parrafos: [
      "Este servicio está dirigido a empresas y a personas adultas en el ejercicio de funciones laborales. No está destinado a menores de 16 años y no recogemos de forma consciente sus datos. Si tomamos conocimiento de que recibimos datos de un menor sin la autorización correspondiente, los eliminaremos.",
    ],
  },
  {
    n: 11,
    titulo: "Cambios",
    parrafos: [
      "Podemos actualizar esta política. Publicaremos la versión vigente en esta misma página con su fecha de actualización.",
    ],
  },
];
