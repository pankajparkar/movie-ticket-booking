import {
  EnvironmentProviders,
  makeEnvironmentProviders,
  provideExperimentalWebMcpTools,
} from '@angular/core';
import { bookSeatsTool } from './book-seats.tool';
import { confirmPaymentTool } from './confirm-payment.tool';
import { searchShowsTool } from './search-shows.tool';

/**
 * Registers the cinema page's WebMCP tools with Angular's EnvironmentInjector.
 * Tools automatically unregister via AbortSignal when the injector is destroyed.
 */
export function provideCinemaWebMcpTools(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideExperimentalWebMcpTools([searchShowsTool]),
    provideExperimentalWebMcpTools([bookSeatsTool]),
    provideExperimentalWebMcpTools([confirmPaymentTool]),
  ]);
}
