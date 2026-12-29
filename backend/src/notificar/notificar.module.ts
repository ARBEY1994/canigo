import { Module } from '@nestjs/common';
import { NotificarService } from './notificar.service';

@Module({
  providers: [NotificarService],
  exports: [NotificarService],
})
export class NotificarModule {}
