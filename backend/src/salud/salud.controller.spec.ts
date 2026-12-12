import { DataSource } from 'typeorm';
import { SaludController } from './salud.controller';

describe('SaludController', () => {
  it('responde ok cuando la base contesta', async () => {
    const query = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const controller = new SaludController({ query } as unknown as DataSource);

    await expect(controller.comprobar()).resolves.toEqual({
      estado: 'ok',
      baseDeDatos: 'ok',
    });
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('propaga el error cuando la base no contesta', async () => {
    const query = jest.fn().mockRejectedValue(new Error('sin conexión'));
    const controller = new SaludController({ query } as unknown as DataSource);

    await expect(controller.comprobar()).rejects.toThrow('sin conexión');
  });
});
