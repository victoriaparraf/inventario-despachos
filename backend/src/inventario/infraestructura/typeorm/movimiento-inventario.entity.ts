import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { SolicitudDespachoEntity } from '../../../solicitudes/infraestructura/typeorm/solicitud-despacho.entity';
import {
  TIPOS_MOVIMIENTO,
  type TipoMovimiento,
} from '../../dominio/enums/tipo-movimiento';
import { ProductoEntity } from './producto.entity';

/**
 * Tabla `movimiento_inventario`: registro inmutable de cada cambio de existencias
 * (RN-09, DD-03). Solo se inserta; nunca se actualiza ni se borra.
 */
@Entity('movimiento_inventario')
@Check('movimiento_cantidad_chk', '"cantidad" > 0')
// Cada movimiento tiene exactamente un origen: una ENTRADA viene de una clave de
// idempotencia; RESERVA, LIBERACION y SALIDA vienen de una solicitud.
@Check(
  'movimiento_origen_chk',
  `("tipo" = 'ENTRADA' AND "solicitud_id" IS NULL AND "clave_idempotencia" IS NOT NULL)` +
    ` OR ("tipo" <> 'ENTRADA' AND "solicitud_id" IS NOT NULL)`,
)
// RN-10 para entradas: la misma clave no se registra dos veces.
@Unique('movimiento_clave_idempotencia_uq', ['claveIdempotencia'])
// RN-10 para solicitudes: no puede haber dos SALIDA (ni dos RESERVA, ni dos LIBERACION)
// de la misma solicitud y el mismo producto. Última red contra un despacho duplicado.
@Index(
  'movimiento_solicitud_producto_tipo_uq',
  ['solicitudId', 'productoId', 'tipo'],
  { unique: true, where: '"solicitud_id" IS NOT NULL' },
)
// Historial por producto (RF-04). PostgreSQL recorre el índice al revés para ORDER BY DESC.
@Index('movimiento_producto_fecha_idx', ['productoId', 'creadoEn'])
// Últimos movimientos del dashboard (RF-12).
@Index('movimiento_fecha_idx', ['creadoEn'])
export class MovimientoInventarioEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'movimiento_pk' })
  id: string;

  @Column({ name: 'producto_id', type: 'uuid' })
  productoId: string;

  @ManyToOne(() => ProductoEntity, { nullable: false })
  @JoinColumn({
    name: 'producto_id',
    foreignKeyConstraintName: 'movimiento_producto_fk',
  })
  producto?: ProductoEntity;

  @Column({ type: 'enum', enum: TIPOS_MOVIMIENTO, enumName: 'tipo_movimiento' })
  tipo: TipoMovimiento;

  @Column({ type: 'integer' })
  cantidad: number;

  @Column({ name: 'solicitud_id', type: 'uuid', nullable: true })
  solicitudId: string | null;

  @ManyToOne(() => SolicitudDespachoEntity, { nullable: true })
  @JoinColumn({
    name: 'solicitud_id',
    foreignKeyConstraintName: 'movimiento_solicitud_fk',
  })
  solicitud?: SolicitudDespachoEntity | null;

  @Column({
    name: 'clave_idempotencia',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  claveIdempotencia: string | null;

  @Column({ type: 'text', nullable: true })
  nota: string | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
