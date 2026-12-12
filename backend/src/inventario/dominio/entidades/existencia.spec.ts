import { CantidadInvalida } from '../errores/cantidad-invalida';
import { InventarioInconsistente } from '../errores/inventario-inconsistente';
import { InventarioInsuficiente } from '../errores/inventario-insuficiente';
import { Existencia } from './existencia';

// Pruebas del dominio sin base de datos: solo la aritmética del inventario.
const crear = (fisico: number, reservado: number) =>
  new Existencia('existencia-1', 'producto-1', fisico, reservado);

describe('Existencia', () => {
  it('calcula el disponible como físico menos reservado (DD-01)', () => {
    expect(crear(10, 3).getDisponible()).toBe(7);
  });

  describe('recibir', () => {
    it('sube el físico', () => {
      const existencia = crear(10, 3);
      existencia.recibir(5);
      expect(existencia.getFisico()).toBe(15);
      expect(existencia.getReservado()).toBe(3);
    });

    it.each([0, -1, 2.5])('rechaza la cantidad %s (D-07)', (cantidad) => {
      expect(() => crear(10, 0).recibir(cantidad)).toThrow(CantidadInvalida);
    });
  });

  describe('reservar', () => {
    it('sube el reservado y baja el disponible (RN-03)', () => {
      const existencia = crear(10, 0);
      existencia.reservar(7);
      expect(existencia.getReservado()).toBe(7);
      expect(existencia.getDisponible()).toBe(3);
    });

    it('permite reservar justo todo el disponible', () => {
      const existencia = crear(10, 3);
      existencia.reservar(7);
      expect(existencia.getDisponible()).toBe(0);
    });

    it('rechaza reservar más que el disponible y no cambia nada (RN-01)', () => {
      const existencia = crear(10, 3);
      expect(() => existencia.reservar(8)).toThrow(InventarioInsuficiente);
      expect(existencia.getReservado()).toBe(3);
    });

    it('informa qué producto no alcanza', () => {
      expect(() => crear(10, 3).reservar(8)).toThrow(
        expect.objectContaining({
          faltantes: [
            { productoId: 'producto-1', solicitado: 8, disponible: 7 },
          ],
        }),
      );
    });
  });

  describe('liberar', () => {
    it('baja el reservado y sube el disponible (RN-04)', () => {
      const existencia = crear(10, 7);
      existencia.liberar(7);
      expect(existencia.getReservado()).toBe(0);
      expect(existencia.getDisponible()).toBe(10);
    });

    it('rechaza liberar más de lo reservado', () => {
      expect(() => crear(10, 2).liberar(3)).toThrow(InventarioInconsistente);
    });
  });

  describe('despachar', () => {
    it('baja físico y reservado sin cambiar el disponible (RN-05)', () => {
      const existencia = crear(10, 7);
      existencia.despachar(7);
      expect(existencia.getFisico()).toBe(3);
      expect(existencia.getReservado()).toBe(0);
      expect(existencia.getDisponible()).toBe(3);
    });

    it('rechaza despachar más de lo reservado', () => {
      expect(() => crear(10, 2).despachar(3)).toThrow(InventarioInconsistente);
    });
  });
});
