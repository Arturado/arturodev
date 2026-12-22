import { presentContact } from './contact-presentation';

describe('R4 contact presentation', () => {
  it('keeps S2 messages on the legacy path', () => {
    expect(
      presentContact({ kind: null, categoryId: null, requestData: null }),
    ).toBeNull();
  });

  it('renders approved Spanish labels and multiple selections for dashboard and email', () => {
    const result = presentContact({
      kind: 'project',
      categoryId: 'online_store',
      requestData: {
        description: 'Necesito una tienda conectada con inventario.',
        timeframeId: 'month',
        budget: { mode: 'discuss', currency: 'CLP' },
        contact: { phone: '+56912345678' },
        answers: {
          store_goal: 'create',
          store_features: ['payments', 'inventory_erp'],
        },
      },
    });
    expect(result?.categoryLabel).toBe('Una tienda online.');
    expect(result?.rows).toContainEqual({
      label: 'Plazo',
      value: 'Durante el próximo mes.',
    });
    expect(result?.rows).toContainEqual({
      label: 'Presupuesto',
      value: 'Prefiero conversarlo (CLP)',
    });
    expect(result?.rows).toContainEqual({
      label: 'Teléfono',
      value: '+56912345678',
    });
    expect(result?.rows).toContainEqual({
      label: '¿Qué necesitas que tenga tu tienda?',
      value: ['Pagos online.', 'Gestión de inventario o ERP.'],
    });
  });

  it('renders historical requests without optional contact data and labels a call', () => {
    const historical = presentContact({
      kind: 'project',
      categoryId: 'other_need',
      requestData: { description: 'Historical request' },
    });
    expect(historical?.rows).toEqual([
      { label: 'Descripción', value: 'Historical request' },
    ]);
    const call = presentContact({
      kind: 'call',
      categoryId: null,
      requestData: {
        reason: 'Plan a call',
        availability: 'Tuesday morning',
        timezone: 'America/Santiago',
      },
    });
    expect(call?.kindLabel).toBe('Solicitud de llamada');
    expect(call?.rows.map((row) => row.label)).toEqual([
      'Motivo',
      'Disponibilidad horaria',
      'Zona horaria',
    ]);
  });

  it('renders approved range labels instead of technical IDs', () => {
    const result = presentContact({
      kind: 'project',
      categoryId: 'custom_software',
      requestData: {
        description: 'A software project',
        budget: { mode: 'range', currency: 'USD', rangeId: 'tier_4' },
      },
    });
    expect(result?.rows).toContainEqual({
      label: 'Presupuesto',
      value: 'US$3.000–US$6.000 (USD)',
    });
    expect(JSON.stringify(result)).not.toContain('tier_4');
  });
});
