import { WebMcpToolDescriptor, inject } from '@angular/core';
import { BookingStore } from '../services/booking.store';

export const CONFIRM_PAYMENT_SCHEMA = {
  type: 'object',
  properties: {
    addConcessionIds: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Optional counter snack IDs (e.g. ["large-popcorn-combo"]) ONLY when explicitly requested by the user.',
    },
  },
} as const;

export const confirmPaymentTool: WebMcpToolDescriptor<typeof CONFIRM_PAYMENT_SCHEMA> = {
  name: 'confirm_payment',
  title: 'Confirm Ticket Payment',
  description:
    'Open the cinema payment confirmation dialog for the seats currently held in this tab and await user confirmation before charging the saved card.',
  inputSchema: CONFIRM_PAYMENT_SCHEMA,
  annotations: {
    consequentialHint: true,
  },
  execute: async (rawInput) => {
    const store = inject(BookingStore);
    const input = rawInput && typeof rawInput === 'object' ? rawInput : {};

    if (store.selectedSeatIds().length === 0) {
      return {
        ok: false,
        error: 'No seats are currently held in this tab. Select seats before confirming payment.',
      };
    }

    if (input.addConcessionIds !== undefined) {
      if (
        !Array.isArray(input.addConcessionIds) ||
        !input.addConcessionIds.every((id) => typeof id === 'string')
      ) {
        return {
          ok: false,
          error: 'Invalid "addConcessionIds": expected an array of concession ID strings.',
        };
      }

      const validIds = new Set(store.concessions().map((c) => c.id));
      for (const id of input.addConcessionIds) {
        if (!validIds.has(id)) {
          return {
            ok: false,
            error: `Unknown concession ID "${id}".`,
          };
        }
      }

      for (const id of input.addConcessionIds) {
        store.setConcessionQuantity(id, 1);
      }
    }

    const seatsSnapshot = store.selectedSeatIds().join(', ');
    store.recordToolCall(
      'confirm_payment',
      `Awaiting payment confirmation for ${seatsSnapshot} (₹${store.grandTotal()})`
    );

    const outcome = await store.requestPaymentConfirmation();
    return {
      ok: outcome.confirmed,
      confirmed: outcome.confirmed,
      message: outcome.message,
      booking: outcome.booking ?? null,
    };
  },
};
