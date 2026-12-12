import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMORA_COPIA_EXTRA_MS, programarCopiasExtra } from './printerCopias'

describe('programarCopiasExtra', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('con 1 copia no programa ninguna copia extra', async () => {
    const imprimir = vi.fn().mockResolvedValue('ok')

    programarCopiasExtra(1, imprimir, 'test')

    expect(vi.getTimerCount()).toBe(0)
    await vi.runAllTimersAsync()
    expect(imprimir).not.toHaveBeenCalled()
  })

  it('con 2 copias la 2.ª no sale antes de DEMORA_COPIA_EXTRA_MS', async () => {
    const imprimir = vi.fn().mockResolvedValue('ok')

    programarCopiasExtra(2, imprimir, 'test')

    expect(imprimir).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(DEMORA_COPIA_EXTRA_MS - 1)
    expect(imprimir).not.toHaveBeenCalled()
  })

  it('con 2 copias la 2.ª sale justo al cumplirse DEMORA_COPIA_EXTRA_MS', async () => {
    const imprimir = vi.fn().mockResolvedValue('ok')

    programarCopiasExtra(2, imprimir, 'test')

    await vi.advanceTimersByTimeAsync(DEMORA_COPIA_EXTRA_MS)
    expect(imprimir).toHaveBeenCalledTimes(1)
    await vi.runAllTimersAsync()
    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('si la copia falla no rompe: solo hace console.warn', async () => {
    const error = new Error('agente caído')
    const imprimir = vi.fn().mockRejectedValue(error)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    programarCopiasExtra(2, imprimir, 'cerrarCuentaMesa')

    await vi.advanceTimersByTimeAsync(DEMORA_COPIA_EXTRA_MS)
    expect(imprimir).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith('[cerrarCuentaMesa] copia 2 (reprint_solicitud):', error)
  })
})
