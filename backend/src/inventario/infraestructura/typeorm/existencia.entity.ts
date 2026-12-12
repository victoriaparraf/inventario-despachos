import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { ProductoEntity } from './producto.entity';

/**
 * Tabla `existencia`: cuánto hay de un producto (DD-01).
 * Guarda físico y reservado; el disponible (fisico - reservado) se calcula.
 */
@Entity('existencia')
// Hoy, una existencia por producto. Con varios almacenes pasaría a (producto_id, almacen_id).
@Unique('existencia_producto_uq', ['productoId'])
@Check('existencia_fisico_chk', '"fisico" >= 0')
@Check('existencia_reservado_chk', '"reservado" >= 0')
// RN-01 escrita en SQL: reservado <= fisico equivale a disponible >= 0.
@Check('existencia_disponible_chk', '"reservado" <= "fisico"')
export class ExistenciaEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'existencia_pk' })
  id: string;

  @Column({ name: 'producto_id', type: 'uuid' })
  productoId: string;

  @ManyToOne(() => ProductoEntity, { nullable: false })
  @JoinColumn({
    name: 'producto_id',
    foreignKeyConstraintName: 'existencia_producto_fk',
  })
  producto?: ProductoEntity;

  @Column({ type: 'integer', default: 0 })
  fisico: number;

  @Column({ type: 'integer', default: 0 })
  reservado: number;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
