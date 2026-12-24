import { Module } from '@nestjs/common';
import { WalkersController } from './walkers.controller';
import { WalkersService } from './walkers.service';

@Module({
  controllers: [WalkersController],
  providers: [WalkersService],
})
export class WalkersModule {}
