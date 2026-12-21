export type Locale = 'es' | 'en';
export type Localized = Record<Locale, string>;
export type Answer = string | string[] | BudgetAnswer | ContactAnswer;
export type BudgetAnswer = { mode: 'skip' | 'discuss' | 'range'; currency?: 'CLP' | 'USD'; rangeId?: string };
export type ContactAnswer = { name: string; email: string; country: string; phone: string };
export type Question = { id: string; type: 'single' | 'multiple' | 'text' | 'budget' | 'contact' | 'decision'; label: Localized; options?: readonly Option[]; min?: number; max?: number; required?: boolean };
export type Option = { id: string; label: Localized };
export type CommercialRange = Option & { lower?: number; upper?: number; status: 'draft' | 'approved' };
export type Category = { id: string; label: Localized; intro: Localized; questions: readonly Question[] };
export type Status = 'idle' | 'submitting' | 'accepted' | 'error';
export type FlowState = { categoryId: string | null; answers: Record<string, Answer>; stepId: string; consent: boolean; urgencyMode: 'fast' | 'full' | null; status: Status; errors: string[] };
export type Action =
  | { type: 'chooseCategory'; id: string }
  | { type: 'setAnswer'; id: string; value: Answer }
  | { type: 'chooseUrgency'; mode: 'fast' | 'full' }
  | { type: 'setConsent'; value: boolean }
  | { type: 'next' } | { type: 'back' } | { type: 'edit'; id: string }
  | { type: 'submit' } | { type: 'accept' } | { type: 'fail' } | { type: 'reset' };

const l = (es: string, en: string): Localized => ({ es, en });
const o = (id: string, es: string, en: string): Option => ({ id, label: l(es, en) });
const q = (id: string, type: Question['type'], es: string, en: string, options?: Option[]): Question => ({ id, type, label: l(es, en), options, required: type !== 'budget' });

export const welcome = {
  title: l('Hablemos de tu proyecto', "Let's talk about your project"),
  message: l('¡Hola! 👋 Soy el asistente de contacto de ArturoDev. Te ayudaré a organizar la información de tu proyecto para que Arturo pueda revisarla', "Hi! 👋 I'm ArturoDev's contact assistant. I'll help you organize the details of your project so Arturo can review them"),
  prompt: l('¿Qué necesitas desarrollar?', 'What do you need to build?'),
};

export const categories: readonly Category[] = [
  { id: 'online_store', label: l('Una tienda online.', 'An online store.'), intro: l('¡Perfecto! Vamos a conocer un poco tu negocio para entender qué necesitas', "Great! Let's learn a little about your business so I can understand what you need."), questions: [
    q('store_goal','single','¿Qué quieres hacer con tu tienda?','What would you like to do with your store?',[
      o('create','Crear una tienda desde cero.','Build a store from scratch.'),o('improve','Mejorar una tienda existente.','Improve an existing store.'),o('migrate','Migrar a otra plataforma.','Move to another platform.'),o('guidance','Necesito orientación.','I need guidance.')]),
    q('store_current_sales','single','¿Cómo vendes actualmente?','How do you currently sell?',[
      o('not_selling','Todavía no vendo.',"I'm not selling yet."),o('social','Por redes sociales o WhatsApp.','Through social media or WhatsApp.'),o('online_store','Tengo una tienda online.','I have an online store.'),o('multichannel','Vendo por varios canales.','I sell through several channels.')]),
    q('store_features','multiple','¿Qué necesitas que tenga tu tienda?','What features does your store need?',[
      o('payments','Pagos online.','Online payments.'),o('inventory_erp','Gestión de inventario o ERP.','Inventory management or ERP.'),o('shipping','Despachos y logística.','Shipping and logistics.'),o('marketplaces','Integración con marketplaces.','Marketplace integration.'),o('multicurrency_languages','Multimoneda o varios idiomas.','Multiple currencies or languages.'),o('advice','Necesito asesoría.','I need advice.')]),
    q('store_platform','single','¿Ya utilizas alguna plataforma?','Do you currently use a platform?',[
      o('shopify','Shopify.','Shopify.'),o('woocommerce','WooCommerce.','WooCommerce.'),o('magento','Magento.','Magento.'),o('jumpseller','Jumpseller.','Jumpseller.'),o('other','Otra.','Another platform.'),o('none','No utilizo ninguna.',"I don't use one."),o('unsure','No estoy seguro.',"I'm not sure.")]),
  ] },
  { id: 'integration_automation', label: l('Una integración o automatización.', 'An integration or automation.'), intro: l('¡Entendido! Veamos qué sistemas o procesos quieres conectar o automatizar', "Understood! Let's look at the systems or processes you want to connect or automate."), questions: [
    q('integration_goal','single','¿Qué necesitas resolver?','What do you need to address?',[
      o('connect_systems','Conectar dos o más sistemas.','Connect two or more systems.'),o('automate_tasks','Automatizar tareas manuales.','Automate manual tasks.'),o('sync_operations','Sincronizar productos, stock o pedidos.','Sync products, stock, or orders.'),o('external_services','Integrar pagos o servicios externos.','Integrate payments or external services.'),o('other','Otra integración.','Another integration.')]),
    q('integration_systems','multiple','¿Qué sistemas intervienen?','Which systems are involved?',[
      o('erp_billing','ERP o facturación.','ERP or billing.'),o('ecommerce','E-commerce.','E-commerce.'),o('crm','CRM.','CRM.'),o('marketplace','Marketplace.','Marketplace.'),o('external_api','API externa.','External API.'),o('files_spreadsheets','Archivos o planillas.','Files or spreadsheets.'),o('unsure','No estoy seguro.',"I'm not sure.")]),
    q('integration_current','single','¿Cómo funciona actualmente?','How does it work today?',[
      o('manual','Todo se hace manualmente.','Everything is done manually.'),o('broken','Existe una integración con problemas.','An existing integration has issues.'),o('partial','Hay una solución parcial.','There is a partial solution.'),o('new','Es un proceso nuevo.','It is a new process.')]),
    q('integration_outcomes','multiple','¿Qué resultado buscas?','What outcome are you looking for?',[
      o('save_time','Ahorrar tiempo.','Save time.'),o('reduce_errors','Reducir errores.','Reduce errors.'),o('sync_information','Sincronizar información.','Keep information in sync.'),o('scale','Escalar operaciones.','Scale operations.'),o('other','Otro objetivo.','Another goal.')]),
  ] },
  { id: 'custom_software', label: l('Software a medida.', 'Custom software.'), intro: l('¡Buena idea! Conozcamos qué quieres construir y qué problema resolverá', "Great idea! Let's explore what you want to build and the problem it will solve."), questions: [
    q('software_type','single','¿Qué tipo de solución imaginas?','What kind of solution do you have in mind?',[
      o('web_saas','Aplicación web o SaaS.','Web application or SaaS.'),o('internal','Sistema interno de gestión.','Internal management system.'),o('admin','Panel administrativo.','Admin dashboard.'),o('client_portal','Portal para clientes.','Client portal.'),o('mvp','MVP para validar una idea.','MVP to validate an idea.'),o('undefined','Todavía no lo tengo definido.',"I haven't defined it yet.")]),
    q('software_stage','single','¿En qué etapa está el proyecto?','What stage is the project at?',[
      o('idea','Solo tengo la idea.','I only have the idea.'),o('requirements','Tengo requisitos o diseños.','I have requirements or designs.'),o('prototype','Existe un prototipo.','There is a prototype.'),o('running','Ya hay software funcionando.','Software is already running.')]),
    q('software_users','single','¿Quién utilizará el sistema?','Who will use the system?',[
      o('team','Mi equipo.','My team.'),o('customers','Mis clientes.','My customers.'),o('businesses','Otras empresas.','Other businesses.'),o('public','Público general.','The general public.'),o('mixed','Varios tipos de usuarios.','Several types of users.')]),
    q('software_needs','multiple','¿Qué necesitas principalmente?','What do you mainly need?',[
      o('full_build','Diseño y desarrollo completo.','Full design and development.'),o('features','Desarrollo de funcionalidades.','Feature development.'),o('integrations','Integraciones con otros sistemas.','Integrations with other systems.'),o('architecture','Arquitectura y asesoría técnica.','Architecture and technical advice.'),o('scope','Ayuda para definir el alcance.','Help defining the scope.')]),
  ] },
  { id: 'audit_modernization', label: l('Revisar un sistema existente.', 'A review of an existing system.'), intro: l('Claro. Revisemos qué está ocurriendo y qué tipo de ayuda necesitas', "Of course. Let's look at what's happening and the kind of help you need."), questions: [
    q('audit_concerns','multiple','¿Qué te preocupa de tu sistema?','What concerns you about your system?',[
      o('errors','Errores o inestabilidad.','Errors or instability.'),o('performance','Rendimiento lento.','Slow performance.'),o('security','Seguridad.','Security.'),o('maintainability','Código difícil de mantener.','Code that is hard to maintain.'),o('modernize','Necesito modernizarlo.','I need to modernize it.'),o('unknown','No sé cuál es el problema.',"I don't know what the problem is.")]),
    q('audit_technology','single','¿Qué tecnología utiliza?','What technology does it use?',[
      o('wordpress','WordPress / WooCommerce.','WordPress / WooCommerce.'),o('magento','Magento.','Magento.'),o('react_next','React / Next.js.','React / Next.js.'),o('node_php','Node.js / PHP.','Node.js / PHP.'),o('other','Otra tecnología.','Another technology.'),o('unknown','No lo sé.',"I don't know.")]),
    q('audit_urgency','single','¿Qué tan urgente es el problema?','How urgent is the problem?',[
      o('down','El sistema está caído.','The system is down.'),o('daily','Afecta la operación diaria.','It affects daily operations.'),o('preventive','Quiero prevenir problemas.','I want to prevent problems.'),o('planned','Estoy planificando mejoras.',"I'm planning improvements.")]),
    q('audit_outcomes','multiple','¿Qué esperas recibir?','What would you like to receive?',[
      o('diagnosis','Diagnóstico técnico.','Technical assessment.'),o('plan','Plan de mejoras.','Improvement plan.'),o('fixes','Corrección de problemas.','Fixes for the issues.'),o('modernization','Modernización o migración.','Modernization or migration.'),o('guidance','Orientación inicial.','Initial guidance.')]),
  ] },
  { id: 'other_need', label: l('Otra necesidad.', 'Something else.'), intro: l('No hay problema. Cuéntame qué tienes en mente y vemos cómo puedo ayudarte', "No problem. Tell me what you have in mind and let's see how I can help."), questions: [
    q('other_topic','single','¿Con qué se relaciona tu necesidad?','What is your need related to?',[
      o('consulting','Asesoría tecnológica.','Technology consulting.'),o('support','Soporte o mantenimiento.','Support or maintenance.'),o('team','Colaboración con mi equipo.','Collaboration with my team.'),o('web','Desarrollo web.','Web development.'),o('none','No encaja en estas categorías.','It does not fit these categories.')]),
    q('other_help','single','¿Qué tipo de ayuda buscas?','What kind of help are you looking for?',[
      o('specific','Resolver un problema puntual.','Solve a specific problem.'),o('project','Trabajar juntos en un proyecto.','Work together on a project.'),o('period','Colaboración por un período.','Collaborate for an agreed period.'),o('explore','Explorar alternativas.','Explore options.')]),
    q('other_stage','single','¿En qué etapa estás?','What stage are you at?',[
      o('exploring','Estoy explorando opciones.',"I'm exploring options."),o('requirements','Ya tengo requisitos.','I already have requirements.'),o('soon','Necesito comenzar pronto.','I need to start soon.'),o('ongoing','Tengo un problema en curso.','I have an ongoing issue.')]),
  ] },
];

export const commonQuestions: readonly Question[] = [
  { ...q('description','text','Para terminar de entenderlo, ¿puedes contarme un poco más sobre lo que necesitas?','To help me understand, could you tell me a little more about what you need?'), min: 15, max: 1500 },
  q('timeframe','single','¿Cuándo te gustaría comenzar o tener una solución?','When would you like to start or have a solution in place?',[
    o('asap','Lo antes posible.','As soon as possible.'),o('month','Durante el próximo mes.','Within the next month.'),o('three_months','En los próximos tres meses.','Within the next three months.'),o('unspecified','No tengo una fecha definida.',"I don't have a set date.")]),
  q('budget','budget','¿Tienes un presupuesto estimado para este proyecto? Es opcional y solo nos ayuda a evaluar alternativas.',"Do you have an estimated budget for this project? It's optional and only helps us consider suitable options."),
  q('contact','contact','¿Cómo puedo contactarte para conversar sobre tu proyecto?','How can I reach you to discuss your project?'),
];
export const urgentQuestion: Question = q('urgent_choice','decision','¿Cómo prefieres continuar?','How would you like to continue?',[
  o('fast','Describir la incidencia y compartir mis datos.','Describe the issue and share my contact details.'),
  o('full','Continuar el cuestionario completo.','Continue the full questionnaire.'),
]);
// Approved commercial scales. Each category owns its CLP/USD lists; no currency conversion occurs.
const clpRanges: readonly CommercialRange[] = [
  { id: 'tier_1', label: l('Menos de $500.000', 'Under CLP 500,000'), upper: 500_000, status: 'approved' },
  { id: 'tier_2', label: l('$500.000–$1.500.000', 'CLP 500,000–1,500,000'), lower: 500_000, upper: 1_500_000, status: 'approved' },
  { id: 'tier_3', label: l('$1.500.000–$3.000.000', 'CLP 1,500,000–3,000,000'), lower: 1_500_000, upper: 3_000_000, status: 'approved' },
  { id: 'tier_4', label: l('$3.000.000–$6.000.000', 'CLP 3,000,000–6,000,000'), lower: 3_000_000, upper: 6_000_000, status: 'approved' },
  { id: 'tier_5', label: l('Más de $6.000.000', 'Over CLP 6,000,000'), lower: 6_000_000, status: 'approved' },
];
const usdRanges: readonly CommercialRange[] = [
  { id: 'tier_1', label: l('Menos de US$500', 'Under US$500'), upper: 500, status: 'approved' },
  { id: 'tier_2', label: l('US$500–US$1.500', 'US$500–US$1,500'), lower: 500, upper: 1_500, status: 'approved' },
  { id: 'tier_3', label: l('US$1.500–US$3.000', 'US$1,500–US$3,000'), lower: 1_500, upper: 3_000, status: 'approved' },
  { id: 'tier_4', label: l('US$3.000–US$6.000', 'US$3,000–US$6,000'), lower: 3_000, upper: 6_000, status: 'approved' },
  { id: 'tier_5', label: l('Más de US$6.000', 'Over US$6,000'), lower: 6_000, status: 'approved' },
];
export const budgetCatalog: Record<string, { CLP: readonly CommercialRange[]; USD: readonly CommercialRange[] }> = {
  online_store: { CLP: [...clpRanges], USD: [...usdRanges] },
  integration_automation: { CLP: [...clpRanges], USD: [...usdRanges] },
  custom_software: { CLP: [...clpRanges], USD: [...usdRanges] },
  audit_modernization: { CLP: [...clpRanges], USD: [...usdRanges] },
  other_need: { CLP: [...clpRanges], USD: [...usdRanges] },
};
export const budgetRanges: Record<string, { CLP: readonly Option[]; USD: readonly Option[] }> = Object.fromEntries(
  Object.entries(budgetCatalog).map(([categoryId, currencies]) => [categoryId, {
    CLP: currencies.CLP.filter(range => range.status === 'approved'),
    USD: currencies.USD.filter(range => range.status === 'approved'),
  }]),
);

export const initialState: FlowState = { categoryId: null, answers: {}, stepId: 'category', consent: false, urgencyMode: null, status: 'idle', errors: [] };
export const categoryById = (id: string | null) => categories.find(c => c.id === id);
export const questionById = (id: string) => [...categories.flatMap(c => c.questions), ...commonQuestions, urgentQuestion].find(qn => qn.id === id);

export function visibleSteps(state: FlowState): string[] {
  const category = categoryById(state.categoryId);
  if (!category) return ['category'];
  const questions = category.questions.filter(question => {
    if (question.id === 'store_platform') {
      return ['improve','migrate'].includes(String(state.answers.store_goal ?? '')) || ['online_store','multichannel'].includes(String(state.answers.store_current_sales ?? ''));
    }
    if (question.id === 'audit_outcomes' && state.answers.audit_urgency === 'down' && state.urgencyMode === 'fast') return false;
    return true;
  }).map(question => question.id);
  if (category.id === 'audit_modernization' && state.answers.audit_urgency === 'down') {
    const position = questions.indexOf('audit_urgency');
    questions.splice(position + 1, 0, 'urgent_choice');
  }
  const fast = category.id === 'audit_modernization' && state.answers.audit_urgency === 'down' && state.urgencyMode === 'fast';
  return ['category', ...questions, 'description', ...(fast ? [] : ['timeframe','budget']), 'contact', 'review'];
}

export function progressState(state: FlowState): { current: number; total: number } | null {
  if (!state.categoryId) return null;
  const steps = visibleSteps(state).filter(id => id !== 'category');
  return { current: Math.max(1, steps.indexOf(state.stepId) + 1), total: steps.length };
}

export function applicableAnswers(state: FlowState): Record<string, Answer> {
  const visible = new Set(visibleSteps(state));
  return Object.fromEntries(Object.entries(state.answers).filter(([id]) => visible.has(id) && id !== 'urgent_choice'));
}

export function validateStep(state: FlowState, id: string): string[] {
  if (id === 'category') return categoryById(state.categoryId) ? [] : ['required'];
  if (id === 'review') return state.consent ? [] : ['consent'];
  if (id === 'urgent_choice') return state.urgencyMode ? [] : ['required'];
  const question = questionById(id);
  if (!question) return ['unknown'];
  const value = state.answers[id];
  if (question.type === 'budget') {
    if (value === undefined) return [];
    if (!value || typeof value !== 'object' || Array.isArray(value) || !('mode' in value)) return ['invalid'];
    const budget = value as BudgetAnswer;
    if (budget.mode === 'skip' || budget.mode === 'discuss') return [];
    if (budget.mode === 'range' && budget.currency && budget.rangeId && budgetRanges[state.categoryId ?? '']?.[budget.currency]?.some(option => option.id === budget.rangeId)) return [];
    return ['invalid'];
  }
  if (question.type === 'contact') {
    if (!value || typeof value !== 'object' || Array.isArray(value) || !('name' in value)) return ['required'];
    const contact = value as ContactAnswer;
    const errors: string[] = [];
    if (!contact.name?.trim() || contact.name.trim().length > 120) errors.push('name');
    if (!contact.email || contact.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.push('email');
    if (contact.country?.length > 100) errors.push('country');
    if (contact.phone?.length > 40) errors.push('phone');
    return errors;
  }
  if (question.type === 'text') {
    if (typeof value !== 'string' || value.trim().length < (question.min ?? 1)) return ['too_short'];
    if (value.length > (question.max ?? 1500)) return ['too_long'];
    return [];
  }
  if (question.type === 'single') return typeof value === 'string' && question.options?.some(option => option.id === value) ? [] : ['required'];
  if (question.type === 'multiple') return Array.isArray(value) && value.length > 0 && new Set(value).size === value.length && value.every(v => typeof v === 'string' && question.options?.some(option => option.id === v)) ? [] : ['required'];
  return ['invalid'];
}

export function validateAll(state: FlowState): Record<string, string[]> {
  return Object.fromEntries(visibleSteps(state).filter(id => id !== 'category').map(id => [id, validateStep(state,id)]).filter(([, errors]) => errors.length));
}

export function summary(state: FlowState, locale: Locale): { id: string; question: string; answer: string }[] {
  return Object.entries(applicableAnswers(state)).map(([id, value]) => {
    const question = questionById(id)!;
    let answer: string;
    if (Array.isArray(value)) answer = value.map(v => question.options?.find(o => o.id === v)?.label[locale] ?? v).join(', ');
    else if (typeof value === 'string') answer = question.options?.find(o => o.id === value)?.label[locale] ?? value;
    else if ('mode' in value) answer = value.mode === 'discuss' ? (locale === 'es' ? 'Prefiero conversarlo.' : "I'd rather discuss it.") : value.mode === 'skip' ? (locale === 'es' ? 'No tengo un presupuesto definido' : 'I do not have a defined budget') : `${budgetRanges[state.categoryId ?? '']?.[value.currency ?? 'CLP']?.find(range => range.id === value.rangeId)?.label[locale] ?? value.rangeId} (${value.currency})`;
    else answer = [value.name, value.email, value.country, value.phone].filter(Boolean).join(' · ');
    return { id, question: question.label[locale], answer };
  });
}

export function reduceFlow(state: FlowState, action: Action): FlowState {
  if (action.type === 'reset') return { ...initialState, answers: {} };
  if (state.status === 'submitting' && action.type !== 'accept' && action.type !== 'fail') return state;
  if (action.type === 'chooseCategory') return categoryById(action.id) ? { ...initialState, categoryId: action.id, stepId: categoryById(action.id)!.questions[0].id, answers: {} } : state;
  if (action.type === 'setAnswer') return { ...state, answers: { ...state.answers, [action.id]: action.value }, urgencyMode: action.id === 'audit_urgency' ? null : state.urgencyMode, errors: [], status: state.status === 'error' ? 'idle' : state.status };
  if (action.type === 'chooseUrgency') return state.answers.audit_urgency === 'down' ? { ...state, urgencyMode: action.mode, errors: [] } : state;
  if (action.type === 'setConsent') return { ...state, consent: action.value, errors: [] };
  if (action.type === 'edit') return visibleSteps(state).includes(action.id) && action.id !== 'review' ? { ...state, stepId: action.id, errors: [] } : state;
  if (action.type === 'back') {
    const steps = visibleSteps(state); const index = steps.indexOf(state.stepId);
    return { ...state, stepId: steps[Math.max(0, index - 1)] ?? 'category', errors: [] };
  }
  if (action.type === 'next') {
    const errors = validateStep(state, state.stepId);
    if (errors.length) return { ...state, errors };
    const steps = visibleSteps(state); const index = steps.indexOf(state.stepId);
    return { ...state, stepId: steps[Math.min(index + 1, steps.length - 1)] ?? 'review', errors: [] };
  }
  if (action.type === 'submit') {
    const errors = validateAll(state);
    const first = Object.keys(errors)[0];
    return first ? { ...state, stepId: first, errors: errors[first] } : { ...state, status: 'submitting', errors: [] };
  }
  if (action.type === 'accept') return state.status === 'submitting' ? { ...state, status: 'accepted' } : state;
  if (action.type === 'fail') return state.status === 'submitting' ? { ...state, status: 'error' } : state;
  return state;
}
