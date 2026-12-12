import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Valores de copias en printer_config (1 o 2). Si no hay fila o falla la lectura → 1.
 * Usado para encolar jobs extra vía reprint_solicitud (mismo canal que “Reimprimir”).
 */
export async function getPrinterCopiasConfig(
  supabase: SupabaseClient,
  tenantId: string
): Promise<{ copias_ticket_cocina: 1 | 2; copias_factura_cierre: 1 | 2 }> {
  const { data, error } = await supabase
    .from('printer_config')
    .select('copias_ticket_cocina, copias_factura_cierre')
    .eq('lomiteria_id', tenantId)
    .maybeSingle()

  if (error || !data) {
    return { copias_ticket_cocina: 1, copias_factura_cierre: 1 }
  }

  return {
    copias_ticket_cocina: Number(data.copias_ticket_cocina) === 2 ? 2 : 1,
    copias_factura_cierre: Number(data.copias_factura_cierre) === 2 ? 2 : 1,
  }
}

/** Separación entre copias del mismo documento. Con el agente viejo (fast-path), dos tickets con menos de ~1 s de diferencia pueden trabar la cola de Windows (Oriental 8, 11/12/2026). */
export const DEMORA_COPIA_EXTRA_MS = 4000

/** Programa las copias extra (de la 2.ª en adelante) separadas DEMORA_COPIA_EXTRA_MS entre sí. No bloquea al cajero. Si se recarga la pestaña antes de la demora, esa copia no sale. */
export function programarCopiasExtra(
  copiasTotales: number,
  imprimirCopia: () => Promise<unknown>,
  etiqueta: string,
  demoraMs: number = DEMORA_COPIA_EXTRA_MS
): void {
  for (let i = 1; i < copiasTotales; i++) {
    setTimeout(() => {
      imprimirCopia().catch((e: unknown) => {
        console.warn(`[${etiqueta}] copia ${i + 1} (reprint_solicitud):`, e)
      })
    }, demoraMs * i)
  }
}
