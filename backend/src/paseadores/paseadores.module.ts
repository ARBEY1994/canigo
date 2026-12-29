import { Module } from '@nestjs/common';
import { PaseadoresController } from './paseadores.controller';
import { PaseadoresService } from './paseadores.service';

@Module({
  controllers: [PaseadoresController],
  providers: [PaseadoresService],
})
export class PaseadoresModule {}
