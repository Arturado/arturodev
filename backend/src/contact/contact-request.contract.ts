import { UnprocessableEntityException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import { approvedBudgetRange } from './contact-budget';

type Question = { type: 'single' | 'multiple'; options: readonly string[] };
type Category = Record<string, Question>;

// IDs mirror the approved R4-C01 script. Labels never enter this contract.
export const R4_QUESTIONS: Readonly<Record<string, Category>> = {
  online_store: {
    store_goal: {
      type: 'single',
      options: ['create', 'improve', 'migrate', 'guidance'],
    },
    store_current_sales: {
      type: 'single',
      options: ['not_selling', 'social', 'online_store', 'multichannel'],
    },
    store_features: {
      type: 'multiple',
      options: [
        'payments',
        'inventory_erp',
        'shipping',
        'marketplaces',
        'multicurrency_languages',
        'advice',
      ],
    },
    store_platform: {
      type: 'single',
      options: [
        'shopify',
        'woocommerce',
        'magento',
        'jumpseller',
        'other',
        'none',
        'unsure',
      ],
    },
  },
  integration_automation: {
    integration_goal: {
      type: 'single',
      options: [
        'connect_systems',
        'automate_tasks',
        'sync_operations',
        'external_services',
        'other',
      ],
    },
    integration_systems: {
      type: 'multiple',
      options: [
        'erp_billing',
        'ecommerce',
        'crm',
        'marketplace',
        'external_api',
        'files_spreadsheets',
        'unsure',
      ],
    },
    integration_current: {
      type: 'single',
      options: ['manual', 'broken', 'partial', 'new'],
    },
    integration_outcomes: {
      type: 'multiple',
      options: [
        'save_time',
        'reduce_errors',
        'sync_information',
        'scale',
        'other',
      ],
    },
  },
  custom_software: {
    software_type: {
      type: 'single',
      options: [
        'web_saas',
        'internal',
        'admin',
        'client_portal',
        'mvp',
        'undefined',
      ],
    },
    software_stage: {
      type: 'single',
      options: ['idea', 'requirements', 'prototype', 'running'],
    },
    software_users: {
      type: 'single',
      options: ['team', 'customers', 'businesses', 'public', 'mixed'],
    },
    software_needs: {
      type: 'multiple',
      options: [
        'full_build',
        'features',
        'integrations',
        'architecture',
        'scope',
      ],
    },
  },
  audit_modernization: {
    audit_concerns: {
      type: 'multiple',
      options: [
        'errors',
        'performance',
        'security',
        'maintainability',
        'modernize',
        'unknown',
      ],
    },
    audit_technology: {
      type: 'single',
      options: [
        'wordpress',
        'magento',
        'react_next',
        'node_php',
        'other',
        'unknown',
      ],
    },
    audit_urgency: {
      type: 'single',
      options: ['down', 'daily', 'preventive', 'planned'],
    },
    audit_outcomes: {
      type: 'multiple',
      options: ['diagnosis', 'plan', 'fixes', 'modernization', 'guidance'],
    },
  },
  other_need: {
    other_topic: {
      type: 'single',
      options: ['consulting', 'support', 'team', 'web', 'none'],
    },
    other_help: {
      type: 'single',
      options: ['specific', 'project', 'period', 'explore'],
    },
    other_stage: {
      type: 'single',
      options: ['exploring', 'requirements', 'soon', 'ongoing'],
    },
  },
};

export type NormalizedRequest = {
  schemaVersion: 1;
  kind: 'project' | 'call';
  locale: 'es' | 'en';
  contact: { name: string; email: string; country?: string; phone?: string };
  consent: { accepted: true; version: 'r4-v1' };
  payload: Record<string, unknown>;
};

const invalid = (): never => {
  throw new UnprocessableEntityException('Invalid contact request');
};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
): void {
  if (Object.keys(value).some((key) => !allowed.includes(key))) invalid();
}

function text(value: unknown, min: number, max: number): string {
  if (typeof value !== 'string') return invalid();
  const normalized = value.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  if (
    normalized.length < min ||
    normalized.length > max ||
    [...normalized].some((character) => {
      const code = character.charCodeAt(0);
      return (code < 32 && code !== 9 && code !== 10) || code === 127;
    })
  )
    invalid();
  return normalized;
}

function optionalText(value: unknown, max: number): string | undefined {
  if (value === undefined || value === '') return undefined;
  return text(value, 1, max);
}

function answersFor(
  categoryId: string,
  raw: unknown,
  path: 'full' | 'fast',
): Record<string, string | string[]> {
  if (!record(raw)) return invalid();
  const questions = R4_QUESTIONS[categoryId];
  exactKeys(raw, Object.keys(questions));
  const visible = Object.keys(questions).filter((id) => {
    if (id === 'store_platform') {
      return (
        ['improve', 'migrate'].includes(String(raw.store_goal)) ||
        ['online_store', 'multichannel'].includes(
          String(raw.store_current_sales),
        )
      );
    }
    return !(id === 'audit_outcomes' && path === 'fast');
  });
  if (Object.keys(raw).some((id) => !visible.includes(id))) invalid();
  const result: Record<string, string | string[]> = {};
  for (const id of visible.sort()) {
    const question = questions[id];
    const value = raw[id];
    if (question.type === 'single') {
      if (typeof value !== 'string' || !question.options.includes(value))
        invalid();
      result[id] = value as string;
    } else {
      if (
        !Array.isArray(value) ||
        value.length === 0 ||
        value.length > question.options.length ||
        new Set(value).size !== value.length ||
        value.some(
          (option) =>
            typeof option !== 'string' || !question.options.includes(option),
        )
      )
        invalid();
      result[id] = (value as string[]).slice().sort();
    }
  }
  return result;
}

function normalizeProject(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  exactKeys(payload, [
    'categoryId',
    'path',
    'answers',
    'description',
    'timeframeId',
    'budget',
  ]);
  const categoryId = payload.categoryId;
  if (
    typeof categoryId !== 'string' ||
    !Object.hasOwn(R4_QUESTIONS, categoryId)
  )
    invalid();
  const path = payload.path;
  if (path !== 'full' && path !== 'fast') invalid();
  const answers = answersFor(
    categoryId as string,
    payload.answers,
    path as 'full' | 'fast',
  );
  if (
    path === 'fast' &&
    (categoryId !== 'audit_modernization' || answers.audit_urgency !== 'down')
  )
    invalid();
  if (
    path === 'fast' &&
    (payload.timeframeId !== undefined || payload.budget !== undefined)
  )
    invalid();
  const description = text(payload.description, 15, 1500);
  const timeframeId = path === 'full' ? payload.timeframeId : undefined;
  if (
    path === 'full' &&
    !['asap', 'month', 'three_months', 'unspecified'].includes(
      String(timeframeId),
    )
  )
    invalid();
  let budget:
    | { mode: 'discuss'; currency?: 'CLP' | 'USD' }
    | { mode: 'skip' }
    | { mode: 'range'; currency: 'CLP' | 'USD'; rangeId: string }
    | undefined;
  if (payload.budget !== undefined && payload.budget !== null) {
    if (!record(payload.budget)) invalid();
    const choice = payload.budget as Record<string, unknown>;
    exactKeys(choice, ['mode', 'currency', 'rangeId']);
    if (
      choice.mode !== 'skip' &&
      choice.mode !== 'discuss' &&
      choice.mode !== 'range'
    )
      invalid();
    if (
      choice.mode === 'skip' &&
      (choice.currency !== undefined || choice.rangeId !== undefined)
    )
      invalid();
    if (choice.mode === 'discuss' && choice.rangeId !== undefined) invalid();
    if (
      choice.currency !== undefined &&
      choice.currency !== 'CLP' &&
      choice.currency !== 'USD'
    )
      invalid();
    if (choice.mode === 'discuss')
      budget = {
        mode: 'discuss',
        ...(choice.currency
          ? { currency: choice.currency as 'CLP' | 'USD' }
          : {}),
      };
    if (choice.mode === 'skip') budget = { mode: 'skip' };
    if (choice.mode === 'range') {
      if (
        typeof choice.currency !== 'string' ||
        typeof choice.rangeId !== 'string' ||
        !approvedBudgetRange(
          categoryId as string,
          choice.currency,
          choice.rangeId,
        )
      )
        invalid();
      budget = {
        mode: 'range',
        currency: choice.currency as 'CLP' | 'USD',
        rangeId: choice.rangeId as string,
      };
    }
  }
  return {
    categoryId,
    path,
    answers,
    description,
    ...(timeframeId ? { timeframeId } : {}),
    ...(budget ? { budget } : {}),
  };
}

function normalizeCall(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  exactKeys(payload, ['reason', 'availability', 'timezone', 'message']);
  const reason = text(payload.reason, 10, 200);
  const availability = text(payload.availability, 10, 500);
  const timezone = text(payload.timezone, 1, 64);
  try {
    new Intl.DateTimeFormat('en', { timeZone: timezone });
  } catch {
    invalid();
  }
  const message = optionalText(payload.message, 1000);
  return { reason, availability, timezone, ...(message ? { message } : {}) };
}

export function normalizeRequest(
  input: CreateContactRequestDto,
): NormalizedRequest {
  if (
    !record(input.contact) ||
    !record(input.consent) ||
    !record(input.payload)
  )
    invalid();
  exactKeys(input.contact as unknown as Record<string, unknown>, [
    'name',
    'email',
    'country',
    'phone',
  ]);
  exactKeys(input.consent as unknown as Record<string, unknown>, [
    'accepted',
    'version',
  ]);
  if (input.consent.accepted !== true || input.consent.version !== 'r4-v1')
    invalid();
  const name = text(input.contact.name, 1, 120);
  const email = text(input.contact.email, 3, 254).toLowerCase();
  const country = optionalText(input.contact.country, 100);
  const phone = optionalText(input.contact.phone, 40);
  return {
    schemaVersion: 1,
    kind: input.kind,
    locale: input.locale,
    contact: {
      name,
      email,
      ...(country ? { country } : {}),
      ...(phone ? { phone } : {}),
    },
    consent: { accepted: true, version: 'r4-v1' },
    payload:
      input.kind === 'project'
        ? normalizeProject(input.payload)
        : normalizeCall(input.payload),
  };
}

export function requestHash(normalized: NormalizedRequest): string {
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}
