import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { ProductoEntity } from '../../../inventario/infraestructura/typeorm/producto.entity';
import { SolicitudDespachoEntity } from './solicitud-despacho.entity';

/** Tabla `detalle_solicitud`: un renglón (producto y cantidad) de una solicitud. */
@Entity('detalle_solicitud')
// Un producto una sola vez por solicitud, para no sumar mal al reservar (D-12).
@Unique('detalle_solicitud_producto_uq', ['solicitudId', 'productoId'])
@Check('detalle_cantidad_chk', '"cantidad" > 0')
export class DetalleSolicitudEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'detalle_pk' })
  id: string;

  @Column({ name: 'solicitud_id', type: 'uuid' })
  solicitudId: string;

  @ManyToOne(() => SolicitudDespachoEntity, (solicitud) => solicitud.detalles, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'solicitud_id',
    foreignKeyConstraintName: 'detalle_solicitud_fk',
  })
  solicitud?: SolicitudDespachoEntity;

  @Column({ name: 'producto_id', type: 'uuid' })
  productoId: string;

  @ManyToOne(() => ProductoEntity, { nullable: false })
  @JoinColumn({
    name: 'producto_id',
    foreignKeyConstraintName: 'detalle_producto_fk',
  })
  producto?: ProductoEntity;

  @Column({ type: 'integer' })
  cantidad: number;
}
