import { validarEntorno } from './entorno';

const completo = {
  DB_HOST: 'localhost',
  DB_PORT: '5433',
  POSTGRES_USER: 'inventario',
  POSTGRES_PASSWORD: 'inventario',
  POSTGRES_DB: 'inventario',
};

describe('validarEntorno', () => {
  it('convierte los puertos a número y usa 3001 si falta PORT', () => {
    expect(validarEntorno(completo)).toEqual({
      ...completo,
      DB_PORT: 5433,
      PORT: 3001,
      FRONTEND_URL: 'http://localhost:3000',
    });
  });

  it('falla indicando qué variables faltan', () => {
    expect(() => validarEntorno({ ...completo, POSTGRES_DB: '' })).toThrow(
      /POSTGRES_DB/,
    );
  });

  it('falla si un puerto no es válido', () => {
    expect(() => validarEntorno({ ...completo, DB_PORT: 'abc' })).toThrow(
      /DB_PORT/,
    );
  });
});
