import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { WalkersController } from './walkers.controller';
import { WalkersService } from './walkers.service';

@Module({
  controllers: [WalkersController],
  providers: [WalkersService, PrismaService],
})
export class WalkersModule {}
