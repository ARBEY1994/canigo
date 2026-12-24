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
} from '@nestjs/common';
import { WalkersService } from './walkers.service';
import type { WalkerPage } from './walker.schema';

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
  @HttpCode(201)
  create(@Body() body: unknown) {
    return this.walkers.create(body);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.walkers.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.walkers.remove(id);
  }
}
