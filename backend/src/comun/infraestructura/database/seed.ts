import { ExistenciaEntity } from '../../../inventario/infraestructura/typeorm/existencia.entity';
import { MovimientoInventarioEntity } from '../../../inventario/infraestructura/typeorm/movimiento-inventario.entity';
import { ProductoEntity } from '../../../inventario/infraestructura/typeorm/producto.entity';
import dataSource from './data-source';

/**
 * Productos de prueba con existencias variadas (ADR-0002, consecuencias):
 * con disponible amplio, con poco disponible y con disponible cero,
 * para probar el dashboard, el rechazo por falta de disponible y la concurrencia.
 */
const PRODUCTOS: Array<{
  codigo: string;
  nombre: string;
  descripcion: string | null;
  fisico: number;
}> = [
  {
    codigo: 'ARR-001',
    nombre: 'Arroz blanco 1 kg',
    descripcion: 'Bolsa de 1 kg',
    fisico: 500,
  },
  {
    codigo: 'ACE-001',
    nombre: 'Aceite de girasol 1 L',
    descripcion: 'Botella PET',
    fisico: 240,
  },
  {
    codigo: 'HAR-001',
    nombre: 'Harina de maíz 1 kg',
    descripcion: null,
    fisico: 320,
  },
  {
    codigo: 'AZU-001',
    nombre: 'Azúcar refinada 1 kg',
    descripcion: null,
    fisico: 150,
  },
  {
    codigo: 'CAF-001',
    nombre: 'Café molido 500 g',
    descripcion: 'Tostado medio',
    fisico: 60,
  },
  {
    codigo: 'PAS-001',
    nombre: 'Pasta corta 500 g',
    descripcion: null,
    fisico: 35,
  },
  // Poco disponible: sirve para la prueba de concurrencia (dos pedidos de 7 sobre 10).
  {
    codigo: 'LEC-001',
    nombre: 'Leche en polvo 400 g',
    descripcion: null,
    fisico: 10,
  },
  {
    codigo: 'ATU-001',
    nombre: 'Atún en lata 170 g',
    descripcion: null,
    fisico: 4,
  },
  // Sin disponible: aparece en «productos sin disponibilidad» del dashboard.
  {
    codigo: 'DET-001',
    nombre: 'Detergente en polvo 1 kg',
    descripcion: null,
    fisico: 0,
  },
  {
    codigo: 'JAB-001',
    nombre: 'Jabón de tocador 3 unidades',
    descripcion: null,
    fisico: 0,
  },
];

async function sembrar(): Promise<void> {
  await dataSource.initialize();
  try {
    const productos = dataSource.getRepository(ProductoEntity);
    if ((await productos.count()) > 0) {
      console.log('La base ya tiene productos; el seed no hace nada.');
      return;
    }

    // Todo o nada: si algo falla, no queda un inventario a medias.
    await dataSource.transaction(async (manager) => {
      for (const datos of PRODUCTOS) {
        const producto = await manager.save(
          manager.create(ProductoEntity, {
            codigo: datos.codigo,
            nombre: datos.nombre,
            descripcion: datos.descripcion,
          }),
        );

        await manager.save(
          manager.create(ExistenciaEntity, {
            productoId: producto.id,
            fisico: datos.fisico,
            reservado: 0,
          }),
        );

        // RN-09: el físico inicial también queda explicado por un movimiento ENTRADA.
        if (datos.fisico > 0) {
          await manager.save(
            manager.create(MovimientoInventarioEntity, {
              productoId: producto.id,
              tipo: 'ENTRADA',
              cantidad: datos.fisico,
              claveIdempotencia: `seed-${datos.codigo}`,
              nota: 'Carga inicial (seed)',
            }),
          );
        }
      }
    });

    console.log(`Seed aplicado: ${PRODUCTOS.length} productos.`);
  } finally {
    await dataSource.destroy();
  }
}

sembrar().catch((error: unknown) => {
  console.error('El seed falló:', error);
  process.exit(1);
});
