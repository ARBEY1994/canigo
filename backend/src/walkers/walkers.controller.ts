import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles, SesionGuard } from '../auth/auth.guard';
import { WalkersService } from './walkers.service';
import type { WalkerPage } from './walker.schema';

// B-02: nada de walkers sin sesion; escribir es solo de admin.
@UseGuards(SesionGuard)
@Controller('walkers')
export class WalkersController {
  constructor(private readonly walkers: WalkersService) {}

  @Get()
  list(
    @Query('limite') limite?: string,
    @Query('cursor') cursor?: string,
  ): Promise<WalkerPage> {
    return this.walkers.list(Number(limite ?? 20), cursor ? Number(cursor) : undefined);
  }

  @Get(':id')
  one(@Param('id', ParseIntPipe) id: number) {
    return this.walkers.get(id);
  }

  @Post()
  @Roles('admin')
  @HttpCode(201)
  create(@Body() body: unknown) {
    return this.walkers.create(body);
  }

  @Put(':id')
  @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.walkers.update(id, body);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.walkers.remove(id);
  }
}
